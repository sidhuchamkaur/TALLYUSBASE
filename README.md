<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/8aab4cf8-8ac0-4bba-99e1-2229463477a9

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

## GitHub Pages par Deploy Karna (Hindi Guide)

Yeh project ab GitHub Pages par deploy karne ke liye ready hai. White blank screen ka issue fix ho chuka hai (`vite.config.ts` mein `base: './'` set kiya gaya hai aur ek GitHub Actions workflow `.github/workflows/deploy.yml` add kiya gaya hai jo automatically build karke deploy karega).

**Steps:**

1. Is poore folder ko apne GitHub repository mein push/import karein.
2. Repo ke **Settings → Secrets and variables → Actions → New repository secret** mein jaakar apne Firebase project ki yeh keys add karein (agar login/Firebase features chahiye):
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_PROJECT_ID`
   - `VITE_FIREBASE_STORAGE_BUCKET`
   - `VITE_FIREBASE_MESSAGING_SENDER_ID`
   - `VITE_FIREBASE_APP_ID`
   - `VITE_FIREBASE_DATABASE_ID`
3. Repo ke **Settings → Pages** mein jaakar **Source** ko **"GitHub Actions"** select karein (folder/branch select mat karein).
4. `main` branch par push karte hi workflow automatically run hoga: app build hogi aur GitHub Pages par deploy ho jaayegi.
5. Kuch minute baad aapki site `https://<username>.github.io/<repo-name>/` par live ho jayegi (link Settings → Pages mein aur Actions run ke summary mein bhi milega).

**Blank white screen kyun aa rahi thi:**
- `vite.config.ts` mein `base` set nahi tha, isliye build ke JS/CSS files ka path galat ban raha tha jab site kisi sub-path (`/repo-name/`) par host hoti hai — ab `base: './'` (relative path) use ho raha hai jo har jagah kaam karega.
- Repo mein sirf source code tha, koi build/deploy workflow nahi tha — GitHub Pages khud se React/Vite project ko build nahi karta, isliye ab ek GitHub Actions workflow add kiya gaya hai jo build karke `dist/` folder deploy karta hai.
- `package-lock.json` corrupt/out-of-sync tha jisse clean install fail ho sakta tha — ise regenerate kar diya gaya hai.
