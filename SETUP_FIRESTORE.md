# Connect Firestore (required for production)

Your app saves all data to **Firestore** collections:

| Collection | Data |
|---|---|
| `users` | Admin / employee profiles |
| `employees` | Team members, skills, capacity |
| `tasks` | Tasks, assignments, status |
| `assignmentLogs` | Assignment history |

Without Firebase Admin credentials, the API returns an error and **nothing is saved**.

---

## Step 1 — Enable Firestore

1. Open [Firebase Console](https://console.firebase.google.com/) → project **intelligent-task-assignment**
2. Go to **Build → Firestore Database**
3. Click **Create database** (if not created yet)
4. Choose **Production mode** or **Test mode** for now
5. Pick a region (e.g. `us-central1`)

---

## Step 2 — Download service account key

1. Firebase Console → **Project settings** (gear icon)
2. Tab **Service accounts**
3. Click **Generate new private key** → download JSON
4. Save the file in this folder as:

   ```
   task-management-system/firebase-service-account.json
   ```

   (same folder as `package.json`)

---

## Step 3 — Configure `.env`

Create or edit `.env` in `task-management-system/`:

```env
FIREBASE_SERVICE_ACCOUNT_PATH=firebase-service-account.json
ALLOW_DEV_AUTH=false
```

**Do not commit** `firebase-service-account.json` or `.env` to GitHub.

---

## Step 4 — Publish Firestore rules

1. Firebase Console → **Firestore Database → Rules**
2. Paste the contents of `firestore.rules` from this project
3. Click **Publish**

---

## Step 5 — Restart and verify

```bash
npm run dev
```

Open: [http://localhost:3000/api/health](http://localhost:3000/api/health)

Expected:

```json
{
  "ok": true,
  "usingFirestore": true,
  "devAuth": false,
  "message": "Connected to Firestore — all data is persisted"
}
```

---

## Deploy to Vercel

In **Vercel → Project → Settings → Environment Variables**, add:

```env
FIREBASE_PROJECT_ID=intelligent-task-assignment
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@intelligent-task-assignment.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
ALLOW_DEV_AUTH=false
```

Copy `project_id`, `client_email`, and `private_key` from your downloaded JSON.

**Or** paste the entire JSON as one line:

```env
FIREBASE_SERVICE_ACCOUNT_JSON={"type":"service_account","project_id":"intelligent-task-assignment",...}
```

---

## Optional — local dev without Firestore

Only for testing without Firebase (data is lost on restart):

```env
ALLOW_DEV_AUTH=true
```

Remove or comment out `FIREBASE_SERVICE_ACCOUNT_PATH`.
