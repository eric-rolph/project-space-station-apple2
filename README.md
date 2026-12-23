# Project: Space Station - Apple II Emulator

Play **Project: Space Station** (1985, Apple II) in the browser using an embedded Apple IIe emulator, with Side A/B disk swapping and save states.

To play it from this repository, [run it on your own computer](#local-development). You need [Node.js](https://nodejs.org).

## Features

- **Auto-booting Side A & disk swap:** Boots `public/disks/pss_side_a.dsk` on load. When prompted by the game, click **SIDE B** in the toolbar (then press `Enter` or `Space`) to mount `public/disks/pss_side_b.dsk` into Drive 1.
- **CRT display & speed controls:** Starfield UI with a scanline CRT bezel, display modes (Color, Green Phosphor, Amber Phosphor, White), CPU speed presets (1 MHz, 2x, 4x, Unlimited), reset, and fullscreen.
- **Save and load states:** Export machine snapshots as `.a2ts` files (RAM, CPU registers, and disk changes) and reload them later.
- **Keyboard controls:** `A`/`Z` (Up/Down), `←`/`→` (Left/Right), `Enter`/`Space` (Confirm/Fire), `Esc` (Cancel/Menu), and `Ctrl+Shift+R` (Reset Apple IIe).

## Stack

- **Emulator core:** [Apple2TS](https://github.com/chris-torrence/apple2ts) (TypeScript Apple II emulator)
- **Frontend:** TypeScript, HTML, CSS, Vite
- **Hosting:** [Cloudflare Workers](https://workers.cloudflare.com) static assets

## How It Works

- **Static edge delivery:** Vite builds the frontend and copies `public/` (the pre-built Apple2TS bundle and both `.dsk` images) into `dist/`. A thin Cloudflare Worker (`worker/index.ts`) serves files from the `ASSETS` binding and adds CORS and immutable cache headers for `.dsk` requests.
- **Emulator & disk mounting:** `src/main.ts` embeds `public/emulator/index.html` in an `<iframe>` configured for an enhanced Apple IIe (`machine=apple2ee`, `appmode=embed`) and mounts Side A via the URL hash fragment (`#https://<host>/disks/pss_side_a.dsk`).
- **Disk swap & save/load messaging:** The page communicates with the emulator iframe over `window.postMessage` using `mountDiskFromUrl` (to load Side B into Drive 1, `driveIndex: 0`), `saveState`, and `loadState` for `.a2ts` snapshots.

## Local Development

```bash
npm install
npm run dev          # Start the game and open http://localhost:3000
npm run build        # Build static assets to dist/
npm run dev:worker   # Local Cloudflare Worker via Wrangler (build first)
npm run preview      # Preview the production build
npm run deploy       # Build and deploy with wrangler.toml
```

## Credits

- Emulated with [Apple2TS](https://github.com/chris-torrence/apple2ts).
- Disk preservation by the [Internet Archive](https://archive.org).
- Original game designed by Lawrence Holland and published by HESware (1985).
