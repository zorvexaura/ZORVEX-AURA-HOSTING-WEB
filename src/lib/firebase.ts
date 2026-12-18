import { getApps, initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { initializeFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY as string | undefined,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET as string | undefined,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID as string | undefined,
  appId: import.meta.env.VITE_FIREBASE_APP_ID as string | undefined,
};

/** True only when the Firebase web-app keys are present in the environment. */
export const isBackendConfigured = Boolean(config.apiKey && config.projectId && config.appId);

// When keys are missing we still create an inert app so the UI can render and
// show honest "not configured" states instead of crashing.
const app =
  getApps()[0] ??
  initializeApp(
    isBackendConfigured
      ? config
      : { apiKey: 'not-configured', projectId: 'not-configured', appId: 'not-configured' }
  );

export const auth = getAuth(app);
export const firestore = initializeFirestore(app, { ignoreUndefinedProperties: true });
export const storage = getStorage(app);

/** Base URL of the Cloud Function API. Defaults to the Hosting rewrite `/api`. */
export const API_BASE: string = (import.meta.env.VITE_API_URL as string | undefined) ?? '/api';
