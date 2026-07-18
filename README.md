# JagX Web

Next.js chat app for JagX, deploys to Vercel. Talks to NVIDIA's hosted model
API through a server-side proxy — the API key never reaches the browser.

## Deploy

1. Push this repo to GitHub as its own repo (e.g. `jagx-web`).
2. Vercel → New Project → import `jagx-web` → leave Root Directory as `./`.
3. Project Settings → Environment Variables → add:
   - `NVIDIA_API_KEY` = your key from https://build.nvidia.com
4. Deploy.

## Local dev

```
npm install
cp .env.example .env.local   # paste your real key in
npm run dev
```

## Switching models

Edit `lib/models.ts` — change `nvidiaModel` for `jagx-v1` / `jagx-pro` to any
model ID from https://build.nvidia.com. Nothing else needs to change.

## Notes

- Fully stateless: no database, no logging of message content, edge runtime.
- If your React Native/mobile app lives in a separate repo, point it at
  `https://YOUR-VERCEL-URL.vercel.app/api/chat`.
