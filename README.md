# KAVESO — Global Business Network

A responsive first-stage frontend for a global B2B discovery and trade platform.

## Current scope
- Landing page and business directory preview
- Search across demonstration listings
- Category filtering
- Responsive mobile layout

The current directory uses sample data only. Real company accounts, verified profiles, messaging, persistent data, multilingual content and live search require backend services and are not yet implemented.

## Run locally
```bash
npm install
npm run dev
```

## Production build
```bash
npm run build
```

Vercel is configured through `vercel.json` to build with `npm run build` and publish the `dist` directory.

## Deploy on Vercel
1. Sign in to Vercel.
2. Choose **Add New → Project**.
3. Import `issamzerouk-cell/KGlobal-Smart-B2B-Digital-PlatformAVESO` from GitHub.
4. Keep the detected Vite settings and deploy.
5. Add the Pi domain later from the project's **Settings → Domains** after confirming the domain's DNS requirements.
