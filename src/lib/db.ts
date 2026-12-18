/**
 * Thin data layer over Firebase (Auth + Firestore + Storage).
 *
 * It exposes a small `from(table).select().eq().order().limit()` style API so
 * the pages stay simple, but everything below is plain Firebase SDK calls.
 * Collection name == table name. Sorting/limiting is done in the browser so no
 * composite Firestore indexes are needed (fine at this scale).
 */
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as fbSignOut,
  updatePassword,
  type User as FbUser,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { deleteObject, getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { auth, firestore, isBackendConfigured, storage } from '@/lib/firebase';

export { isBackendConfigured };

/* ───────────── types ───────────── */

export interface AuthUser {
  id: string;
  email: string | null;
}

export interface Session {
  /** Firebase ID token, sent to the Cloud Function as a Bearer token. */
  access_token: string;
  user: AuthUser;
}

export type User = AuthUser;

export interface DbError {
  message: string;
}

interface Result<T> {
  data: T;
  error: DbError | null;
  count?: number | null;
}

type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

/* ───────────── constants ───────────── */

// Defaults handed to every new account (also enforced in firestore.rules).
export const DEFAULT_STORAGE_QUOTA_BYTES = 536_870_912; // 512 MB
export const DEFAULT_MAX_PROJECTS = 3;

// Collections whose documents carry a `user_id` owner field.
const USER_OWNED = new Set([
  'projects',
  'deployments',
  'project_files',
  'project_logs',
  'upload_history',
  'activity_logs',
]);

/* ───────────── helpers ───────────── */

function friendlyError(e: unknown): DbError {
  const code = (e as { code?: string })?.code ?? '';
  const map: Record<string, string> = {
    'auth/invalid-credential': 'Invalid email or password.',
    'auth/invalid-email': 'Enter a valid email address.',
    'auth/user-not-found': 'Invalid email or password.',
    'auth/wrong-password': 'Invalid email or password.',
    'auth/user-disabled': 'This account has been disabled.',
    'auth/email-already-in-use': 'An account with this email already exists.',
    'auth/weak-password': 'Password is too weak. Use at least 8 characters.',
    'auth/too-many-requests': 'Too many attempts. Please wait a moment and try again.',
    'auth/network-request-failed': 'Network error. Check your connection.',
    'auth/requires-recent-login': 'For security, sign out and sign in again, then retry.',
    'permission-denied': 'Permission denied.',
    'storage/unauthorized': 'Upload not allowed (check your project and file type).',
    'storage/quota-exceeded': 'Storage quota exceeded.',
  };
  if (map[code]) return { message: map[code] };
  return { message: e instanceof Error ? e.message : 'Something went wrong.' };
}

function currentUid(): string | null {
  return auth.currentUser?.uid ?? null;
}

async function sessionFor(u: FbUser | null): Promise<Session | null> {
  if (!u) return null;
  return { access_token: await u.getIdToken(), user: { id: u.uid, email: u.email } };
}

function compare(a: unknown, b: unknown): number {
  if (a === b) return 0;
  if (a === undefined || a === null) return 1;
  if (b === undefined || b === null) return -1;
  return (a as number | string) < (b as number | string) ? -1 : 1;
}

/** Creates the profile document if it is missing (e.g. accounts made in the console). */
async function ensureProfile(u: FbUser, fullName = ''): Promise<void> {
  const profileRef = doc(firestore, 'users', u.uid);
  const snap = await getDoc(profileRef);
  if (snap.exists()) return;
  const now = new Date().toISOString();
  await setDoc(profileRef, {
    id: u.uid,
    email: u.email ?? '',
    full_name: fullName,
    role: 'user',
    banned: false,
    storage_used_bytes: 0,
    storage_quota_bytes: DEFAULT_STORAGE_QUOTA_BYTES,
    max_projects: DEFAULT_MAX_PROJECTS,
    created_at: now,
    updated_at: now,
  });
}

/* ───────────── query builder ───────────── */

type Op = 'select' | 'insert' | 'update' | 'delete';

class QueryBuilder implements PromiseLike<Result<any>> { // eslint-disable-line @typescript-eslint/no-explicit-any
  private op: Op = 'select';
  private filters: [string, unknown][] = [];
  private sort: { field: string; asc: boolean } | null = null;
  private max: number | null = null;
  private cols = '*';
  private head = false;
  private mode: 'many' | 'maybe' | 'single' = 'many';
  private payload: Row | Row[] | null = null;
  private returning = false;
  private scoped = true;

  constructor(private readonly table: string) {}

  select(cols = '*', opts?: { count?: 'exact'; head?: boolean }) {
    if (this.op === 'select') {
      this.cols = cols;
      this.head = Boolean(opts?.head);
    } else {
      this.returning = true;
    }
    return this;
  }

  insert(values: Row | Row[]) {
    this.op = 'insert';
    this.payload = values;
    return this;
  }

  update(values: Row) {
    this.op = 'update';
    this.payload = values;
    return this;
  }

  delete() {
    this.op = 'delete';
    return this;
  }

  eq(field: string, value: unknown) {
    this.filters.push([field, value]);
    return this;
  }

  order(field: string, opts?: { ascending?: boolean }) {
    this.sort = { field, asc: opts?.ascending !== false };
    return this;
  }

  limit(n: number) {
    this.max = n;
    return this;
  }

  maybeSingle() {
    this.mode = 'maybe';
    return this;
  }

  single() {
    this.mode = 'single';
    return this;
  }

  /** Admin views: read every user's documents instead of only your own. */
  all() {
    this.scoped = false;
    return this;
  }

  then<A = Result<any>, B = never>( // eslint-disable-line @typescript-eslint/no-explicit-any
    onfulfilled?: ((value: Result<any>) => A | PromiseLike<A>) | null, // eslint-disable-line @typescript-eslint/no-explicit-any
    onrejected?: ((reason: unknown) => B | PromiseLike<B>) | null
  ): PromiseLike<A | B> {
    return this.run().then(onfulfilled, onrejected);
  }

  private constraints() {
    const list = this.filters.map(([f, v]) => where(f, '==', v));
    const uid = currentUid();
    if (this.scoped && uid && USER_OWNED.has(this.table) && !this.filters.some(([f]) => f === 'user_id')) {
      list.push(where('user_id', '==', uid));
    }
    return list;
  }

  private async fetchRows(): Promise<{ docId: string; row: Row }[]> {
    const snap = await getDocs(query(collection(firestore, this.table), ...this.constraints()));
    const out = snap.docs.map((d) => ({ docId: d.id, row: { id: d.id, ...d.data() } as Row }));
    if (this.sort) {
      const { field, asc } = this.sort;
      out.sort((a, b) => compare(a.row[field], b.row[field]) * (asc ? 1 : -1));
    }
    return this.max !== null ? out.slice(0, this.max) : out;
  }

  private project(row: Row): Row {
    if (this.cols === '*') return row;
    const names = this.cols.split(',').map((c) => c.trim()).filter((c) => c && !c.includes('('));
    if (names.length === 0) return row;
    const picked: Row = {};
    for (const n of names) picked[n] = row[n];
    return picked;
  }

  private shape(rows: Row[]): Result<any> { // eslint-disable-line @typescript-eslint/no-explicit-any
    if (this.mode === 'many') return { data: rows, error: null };
    if (rows.length === 0) {
      return this.mode === 'maybe'
        ? { data: null, error: null }
        : { data: null, error: { message: 'No rows found' } };
    }
    return { data: rows[0], error: null };
  }

  private async run(): Promise<Result<any>> { // eslint-disable-line @typescript-eslint/no-explicit-any
    if (!isBackendConfigured) {
      return { data: this.mode === 'many' ? [] : null, error: { message: 'Backend is not configured (missing Firebase keys).' }, count: null };
    }
    try {
      const col = collection(firestore, this.table);

      if (this.op === 'select') {
        if (this.head) {
          const c = await getCountFromServer(query(col, ...this.constraints()));
          return { data: null, error: null, count: c.data().count };
        }
        const rows = (await this.fetchRows()).map((r) => this.project(r.row));
        const res = this.shape(rows);
        res.count = rows.length;
        return res;
      }

      const now = new Date().toISOString();

      if (this.op === 'insert') {
        const items = Array.isArray(this.payload) ? this.payload : [this.payload ?? {}];
        const uid = currentUid();
        const created: Row[] = [];
        for (const item of items) {
          const ref0 = item.id ? doc(col, String(item.id)) : doc(col);
          const data: Row = {
            ...(uid && USER_OWNED.has(this.table) ? { user_id: uid } : {}),
            created_at: now,
            updated_at: now,
            ...item,
            id: ref0.id,
          };
          await setDoc(ref0, data);
          created.push(data);
        }
        return this.returning ? this.shape(created) : { data: null, error: null };
      }

      if (this.op === 'update') {
        const rows = await this.fetchRows();
        const values = { ...(this.payload as Row), updated_at: now };
        if (rows.length === 0) {
          // Upsert for singleton docs such as platform_settings/1
          const idFilter = this.filters.find(([f]) => f === 'id');
          if (idFilter) {
            await setDoc(doc(col, String(idFilter[1])), { id: idFilter[1], created_at: now, ...values }, { merge: true });
          }
        } else {
          for (const r of rows) await updateDoc(doc(col, r.docId), values);
        }
        return { data: null, error: null };
      }

      // delete
      const rows = await this.fetchRows();
      for (const r of rows) await deleteDoc(doc(col, r.docId));
      return { data: null, error: null };
    } catch (e) {
      return { data: this.mode === 'many' ? [] : null, error: friendlyError(e), count: null };
    }
  }
}

/* ───────────── public API ───────────── */

export const db = {
  from(table: string) {
    return new QueryBuilder(table);
  },

  auth: {
    async getSession(): Promise<{ data: { session: Session | null } }> {
      if (!isBackendConfigured) return { data: { session: null } };
      await auth.authStateReady();
      return { data: { session: await sessionFor(auth.currentUser) } };
    },

    async getUser(): Promise<{ data: { user: AuthUser | null } }> {
      if (!isBackendConfigured) return { data: { user: null } };
      await auth.authStateReady();
      const u = auth.currentUser;
      return { data: { user: u ? { id: u.uid, email: u.email } : null } };
    },

    onAuthStateChange(cb: (event: string, session: Session | null) => void) {
      if (!isBackendConfigured) {
        return { data: { subscription: { unsubscribe: () => undefined } } };
      }
      const unsubscribe = onAuthStateChanged(auth, (u) => {
        sessionFor(u).then((s) => cb(u ? 'SIGNED_IN' : 'SIGNED_OUT', s));
      });
      return { data: { subscription: { unsubscribe } } };
    },

    async signInWithPassword(args: { email: string; password: string }): Promise<{ error: DbError | null }> {
      if (!isBackendConfigured) return { error: { message: 'Backend is not configured (missing Firebase keys).' } };
      try {
        const cred = await signInWithEmailAndPassword(auth, args.email, args.password);
        await ensureProfile(cred.user).catch(() => undefined);
        return { error: null };
      } catch (e) {
        return { error: friendlyError(e) };
      }
    },

    async signUp(args: {
      email: string;
      password: string;
      options?: { data?: { full_name?: string } };
    }): Promise<{ data: { session: Session | null }; error: DbError | null }> {
      if (!isBackendConfigured) {
        return { data: { session: null }, error: { message: 'Backend is not configured (missing Firebase keys).' } };
      }
      try {
        const cred = await createUserWithEmailAndPassword(auth, args.email, args.password);
        await ensureProfile(cred.user, args.options?.data?.full_name ?? '');
        return { data: { session: await sessionFor(cred.user) }, error: null };
      } catch (e) {
        return { data: { session: null }, error: friendlyError(e) };
      }
    },

    async signOut(): Promise<void> {
      await fbSignOut(auth);
    },

    async resetPasswordForEmail(email: string): Promise<{ error: DbError | null }> {
      try {
        await sendPasswordResetEmail(auth, email);
        return { error: null };
      } catch (e) {
        return { error: friendlyError(e) };
      }
    },

    async updateUser(args: { password: string }): Promise<{ error: DbError | null }> {
      const u = auth.currentUser;
      if (!u) return { error: { message: 'Not signed in.' } };
      try {
        await updatePassword(u, args.password);
        return { error: null };
      } catch (e) {
        return { error: friendlyError(e) };
      }
    },
  },

  storage: {
    from(bucket: string) {
      const objectRef = (path: string) => ref(storage, `${bucket}/${path}`);
      return {
        async upload(path: string, file: Blob, opts?: { contentType?: string }) {
          try {
            await uploadBytes(objectRef(path), file, { contentType: opts?.contentType });
            return { data: { path }, error: null as DbError | null };
          } catch (e) {
            return { data: null, error: friendlyError(e) };
          }
        },
        async createSignedUrl(path: string, _expiresInSeconds?: number) {
          try {
            const signedUrl = await getDownloadURL(objectRef(path));
            return { data: { signedUrl }, error: null as DbError | null };
          } catch (e) {
            return { data: null, error: friendlyError(e) };
          }
        },
        async remove(paths: string[]) {
          try {
            await Promise.all(paths.map((p) => deleteObject(objectRef(p))));
            return { error: null as DbError | null };
          } catch (e) {
            return { error: friendlyError(e) };
          }
        },
      };
    },
  },
};
