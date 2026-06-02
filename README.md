# TaskMaster Pro (Next.js)

Smart Task Assignment System migrated from React + Express to **Next.js** with API routes — deployable on **Vercel** with frontend and backend in one project.

## Features

- Admin: create employees, create tasks, smart suggestions, manual assignment
- Employee: view own tasks and update status
- Firebase Auth (client) + Firebase Admin / Firestore (API routes)
- In-memory fallback when Firebase credentials are missing (dev mode)

## Authentication

There is **no public sign-up**. All accounts are created by an administrator:

1. **Default admin** — On first server start, the app creates one admin from `.env`:
   ```env
   DEFAULT_ADMIN_EMAIL=admin@taskmaster.com
   DEFAULT_ADMIN_PASSWORD=Admin@123456
   DEFAULT_ADMIN_NAME=Super Admin
   ```
   Sign in at `/login` with that email and password.

2. **Employees** — In **Admin → Employees**, create an employee with name, email, and **password**. Share those credentials with the employee so they can sign in.

3. **Additional admins** — In **Admin → Admins**, a logged-in admin can create more admin accounts (name, email, password).

In Firebase Console, you can disable self-registration under **Authentication → Settings** so only server-created accounts exist.

## Local setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env` and add Firebase Admin credentials (see below).

3. Run the app:

   ```bash
   npm run dev
   ```

4. Open [http://localhost:3000/login](http://localhost:3000/login)

## Firebase setup

### Client (already configured)

Firebase client config is in `lib/firebaseClient.js` for project **intelligent-task-assignment**.

### Server (required for production)

Add one of these to `.env`:

**Vercel / production (recommended):**

```env
FIREBASE_PROJECT_ID=intelligent-task-assignment
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@intelligent-task-assignment.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
```

**Or paste the full JSON:**

```env
FIREBASE_SERVICE_ACCOUNT_JSON={"type":"service_account",...}
```

**Local file:**

```env
FIREBASE_SERVICE_ACCOUNT_PATH=firebase-service-account.json
```

Check: [http://localhost:3000/api/health](http://localhost:3000/api/health) should return `"usingFirestore": true`.

## Deploy to Vercel

**Important:** Vercel cannot read `firebase-service-account.json` from your repo. You must add environment variables in the Vercel dashboard.

See **[VERCEL_DEPLOY.md](./VERCEL_DEPLOY.md)** for step-by-step instructions.

Quick checklist — add in **Vercel → Settings → Environment Variables**, then **Redeploy**:

```env
FIREBASE_PROJECT_ID=intelligent-task-assignment
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@intelligent-task-assignment.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY=-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n
DEFAULT_ADMIN_EMAIL=admin@taskmaster.com
DEFAULT_ADMIN_PASSWORD=Admin@123456
DEFAULT_ADMIN_NAME=Super Admin
ALLOW_DEV_AUTH=false
```

Verify: `https://your-app.vercel.app/api/health` → `"usingFirestore": true`

## API routes

| Route | Method | Description |
|-------|--------|-------------|
| `/api/health` | GET | Health check |
| `/api/me` | GET | Current user profile |
| `/api/admins` | GET, POST | List / create admin accounts |
| `/api/employees` | GET, POST | List / create employees (with login) |
| `/api/employees/[id]` | PATCH, DELETE | Update employee / reset password / delete |
| `/api/tasks` | GET, POST | List / create tasks |
| `/api/tasks/suggest` | POST | Smart assignment suggestion |
| `/api/tasks/[taskId]/assign` | PATCH | Manual assign |
| `/api/tasks/[taskId]/status` | PATCH | Update task status |
| `/api/tasks/mine` | GET | Employee's tasks |
| `/api/logs` | GET | Assignment logs |
| `/api/seed` | POST | Load demo data |

## Project structure

```
app/           → Next.js pages and API routes
components/    → UI components and page views
context/       → Auth and app data providers
lib/           → Firebase client, API client
lib/server/    → Store, auth, assignment logic (server-only)
```
