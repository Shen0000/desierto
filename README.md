# desierto

A simple static website with a carousel of desert text art.

## Local preview

Open `index.html` in a browser, or serve the folder:

```bash
npx serve .
```

## Deploy on Vercel

No build step — Vercel can host these files as a static site.

1. Push this repo to GitHub (already linked if using this remote).
2. Import the project at [vercel.com/new](https://vercel.com/new).
3. Leave **Framework Preset** as Other / no framework.
4. Leave **Build Command** and **Output Directory** empty.
5. Deploy.

Or with the CLI:

```bash
npx vercel      # preview
npx vercel --prod
```
