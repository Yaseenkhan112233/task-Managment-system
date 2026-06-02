# Deploy in 3 steps (no confusion)

## 1. Local (your PC)

```bash
npm run setup:env
npm run dev
```

Open http://localhost:3000/login — sign in with `admin@taskmaster.com` / `Admin@123456`

## 2. Push to GitHub

```bash
git add .
git commit -m "deploy"
git push
```

`.env` is **not** pushed (secrets stay on your PC).

## 3. Vercel (one-time, 2 minutes)

1. Open file **`vercel-env-paste.txt`** (created by `npm run setup:env`)
2. Vercel → your project → **Settings** → **Environment Variables**
3. Add **each line** from that file (name = left side, value = right side)
4. **Deployments** → **Redeploy**

Check: `https://YOUR-APP.vercel.app/api/health` → `"usingFirestore": true`

---

**Frontend** = `config/firebase.web.js` + `NEXT_PUBLIC_*` (login page)  
**Server** = `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` (API + database)
