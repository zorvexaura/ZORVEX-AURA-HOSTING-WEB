# ZORVEX HOST

**YOUR FILES. YOUR SERVERS. YOUR CONTROL.**

Free cloud hosting dashboard for Python and Node.js apps: upload a ZIP, manage files and
logs, and deploy from one dark dashboard.

## Stack

- **Frontend:** React 18 + TypeScript + Vite + Tailwind + Framer Motion + Recharts
- **Backend:** Firebase — Authentication (email/password), Firestore, Storage, and one
  Cloud Function (`functions/index.js`) for trusted actions (create/delete project with
  quota check, Render deploy/start/stop/restart, admin ban/unban)
- **Security:** `firestore.rules` and `storage.rules`. Clients cannot change `role`,
  `banned`, quotas or provider IDs. Bans also disable the Firebase Auth account.

## Pages

| Area | Routes |
| --- | --- |
| Public | `/`, `/features`, `/pricing`, `/docs`, `/contact`, `/config-status` |
| Auth | `/login`, `/register`, `/forgot-password`, `/banned` |
| User | `/dashboard`, `/projects`, `/projects/:id`, `/upload`, `/deployments`, `/console`, `/analytics`, `/settings` |
| Admin | `/admin`, `/admin/users`, `/admin/projects`, `/admin/storage`, `/admin/bans`, `/admin/analytics`, `/admin/logs`, `/admin/settings` |

## Setup (Firebase)

1. **Create a project** at <https://console.firebase.google.com>, then add a **Web app**
   and copy its config into `.env` (copy `.env.example` first).
2. **Authentication** → Sign-in method → enable **Email/Password**.
3. **Firestore Database** → Create database (production mode).
4. **Storage** → Get started. Firebase requires the **Blaze** (pay-as-you-go) plan for
   Storage and Cloud Functions. Usage inside the free quota costs nothing, and you can set a
   budget alert. Without Blaze, login and the dashboard work but ZIP upload and the API do not.
5. Install the CLI and deploy the rules:
   ```bash
   npm install -g firebase-tools
   firebase login
   firebase use --add            # pick your project
   npm run deploy:rules
   ```
6. **Functions** (needs Blaze):
   ```bash
   cd functions && npm install && cd ..
   cp functions/.env.example functions/.env   # RENDER_API_KEY optional
   npm run deploy:functions
   ```
7. **Run locally:** `npm install && npm run dev`. Set `VITE_API_URL` in `.env` to your
   function URL (`https://us-central1-<project>.cloudfunctions.net/api`).
8. **Host the site:** `npm run deploy:hosting` (serves `/api/**` from the function).

### First admin

Register normally, then open Firestore → `users/<your uid>` and set `role` to `admin`.
This can only be done in the console; the app can never promote an account.

### Platform settings (optional)

Create document `platform_settings/1` in Firestore (field `id` = `1`) or save once from
`/admin/settings`, which creates it.

## Honest development mode

`/config-status` reports every integration. Without `RENDER_API_KEY`, deploy/start/stop/restart
return an explicit "not configured" error, never a fake success. Landing-page numbers show "—"
until real data exists.

## Free plan limits

Defaults for new accounts: 3 projects, 512 MB storage, 100 MB per upload. Change them in
`src/lib/db.ts` and `firestore.rules` (they must match).

## Notes

- Sorting and limits are done in the browser, so no Firestore composite indexes are needed.
- Uploaded archives are validated (ZIP signature, 100 MB cap) and never executed in the
  browser or the API.
- Log lines are masked for keys, passwords and tokens before display.

## Scripts

```bash
npm run dev        # dev server
npm run build      # production build
npm run typecheck  # TypeScript checks
```
