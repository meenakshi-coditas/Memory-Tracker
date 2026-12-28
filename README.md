# Memory Tracker (React)

Neural-interface style brain-training app: four adaptive memory modules, daily protocol, achievements,
leaderboard, Cognitive Index and live analytics. React 18 + Vite, Chart.js, optional Firebase.

## Run

```powershell
npm install
npm run dev      # http://127.0.0.1:5173
npm run build    # production build in dist/
```

No sign-in: each browser gets one automatic operator profile (rename it from the sidebar).
Data is kept in `localStorage` unless Firebase is configured.

## Optional: Firebase sync (untested against a live project)

Create `.env.local`:

```
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
```

In the Firebase console enable **Authentication → Anonymous** and create a **Firestore** database. Rules:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{db}/documents {
    match /users/{uid} { allow read: if request.auth != null; allow write: if request.auth.uid == uid; }
    match /games/{id}  { allow read: if request.auth != null && resource.data.uid == request.auth.uid;
                         allow create: if request.auth != null && request.resource.data.uid == request.auth.uid; }
  }
}
```

If Firebase fails to start, the app falls back to local storage. Scores are computed in the browser,
so use Cloud Functions to validate them if the leaderboard must be tamper-proof.

## Structure

| Path | Purpose |
|---|---|
| `src/lib/store.js` | Data layer (local / Firebase), streaks, sample data, leaderboard |
| `src/lib/adaptive.js` | Adaptive difficulty engine |
| `src/lib/achievements.js` | Badges, ranks, Cognitive Index |
| `src/games/*.jsx` | The four games |
| `src/pages/*.jsx` | Home, Modules, Play, Dashboard, Analytics, Daily, Achievements, Leaderboard |
| `src/components/*` | HUD panels, gauge, charts, neural background, boot sequence, layout |
| `src/styles.css` | Design system |
