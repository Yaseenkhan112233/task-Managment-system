# Deploy to Vercel (Firebase + default admin)

On Vercel you **cannot** use `firebase-service-account.json` from your laptop. You must add **Environment Variables** in the Vercel dashboard.

---

## Step 1 — Open Vercel environment variables

1. Go to [vercel.com](https://vercel.com) → your project
2. **Settings** → **Environment Variables**
3. Add each variable below for **Production**, **Preview**, and **Development**
4. After saving, click **Redeploy** (Deployments → ⋯ → Redeploy)

---

## Step 2 — Firebase Admin (required)

Open your downloaded service account JSON (`firebase-service-account.json`) and copy these three values.

| Variable name | Value (from JSON field) |
|---------------|-------------------------|
| `FIREBASE_PROJECT_ID` | `project_id` → `intelligent-task-assignment` |
| `FIREBASE_CLIENT_EMAIL` | `client_email` → `firebase-adminsdk-...@intelligent-task-assignment.iam.gserviceaccount.com` |
| `FIREBASE_PRIVATE_KEY` | entire `private_key` value (see below) |

### `FIREBASE_PRIVATE_KEY` — important

Paste the **full** private key including `-----BEGIN PRIVATE KEY-----` and `-----END PRIVATE KEY-----`.

**Option A (recommended on Vercel):** paste as **one line** with `\n` where line breaks were:

```
-----BEGIN PRIVATE KEY-----\nMIIEvgIBADANBgkqhkiG9w0BAQEFAASCBK...\n-----END PRIVATE KEY-----\n
```

**Option B:** paste the key with real line breaks in Vercel’s multiline value editor (no extra quotes).

Do **not** set `FIREBASE_SERVICE_ACCOUNT_PATH` on Vercel (that file is not uploaded).

---

## Step 3 — Default admin login (required)

| Variable name | Example value |
|---------------|----------------|
| `DEFAULT_ADMIN_EMAIL` | `admin@taskmaster.com` |
| `DEFAULT_ADMIN_PASSWORD` | `Admin@123456` |
| `DEFAULT_ADMIN_NAME` | `Super Admin` |

The server creates this admin automatically on first request.

---

## Step 4 — Other settings

| Variable name | Value |
|---------------|-------|
| `ALLOW_DEV_AUTH` | `false` |

---

## Step 5 — Verify after redeploy

Open in your browser:

```
https://YOUR-APP.vercel.app/api/health
```

You want:

```json
{
  "ok": true,
  "usingFirestore": true,
  "defaultAdminReady": true
}
```

Then open `/login` and sign in with `DEFAULT_ADMIN_EMAIL` / `DEFAULT_ADMIN_PASSWORD`.

---

## Optional — one JSON variable instead of three

Instead of `FIREBASE_PROJECT_ID` + `FIREBASE_CLIENT_EMAIL` + `FIREBASE_PRIVATE_KEY`, you can set:

- Name: `FIREBASE_SERVICE_ACCOUNT_JSON`
- Value: paste the **entire** service account JSON as **one line** (minified, no line breaks in the JSON itself)

Remove the three separate Firebase variables if you use this.

---

## Firebase Console checklist

1. **Authentication** → Sign-in method → **Email/Password** = Enabled  
2. **Firestore Database** → database created  
3. **Firestore → Rules** → publish rules from `firestore.rules` in this repo  

---

## Troubleshooting

| Error | Fix |
|-------|-----|
| `Firestore is not configured` | Add the 3 `FIREBASE_*` env vars and redeploy |
| `The default Firebase app does not exist` | Same — Admin SDK never initialized (missing/wrong credentials) |
| `Invalid FIREBASE_PRIVATE_KEY` / auth errors | Re-paste private key with `\n` line breaks |
| Login works locally but not on Vercel | Vercel env vars missing or old deployment — redeploy after adding vars |
| `defaultAdminReady: false` | Add `DEFAULT_ADMIN_EMAIL` and `DEFAULT_ADMIN_PASSWORD` on Vercel |

---

## Full variable list (copy checklist)

```
FIREBASE_PROJECT_ID=
FIREBASE_CLIENT_EMAIL=
FIREBASE_PRIVATE_KEY=
DEFAULT_ADMIN_EMAIL=admin@taskmaster.com
DEFAULT_ADMIN_PASSWORD=Admin@123456
DEFAULT_ADMIN_NAME=Super Admin
ALLOW_DEV_AUTH=false
```
