# Snowbound

A Three.js village with collectible stars and time-locked notes and photos.

## Vercel

Import the repository root with Node.js 22 or newer. The tracked vercel.json selects
`npm run build:vercel` and serves `public/`. The browser bundle and fonts are built
from source. The three Node functions in api/ serve the shared globe endpoints.

For shared memories, connect a **private** Vercel Blob store to the project under
Storage and redeploy with the connection available in Production. Never put the
token in the browser or in Git. The village demo runs without a store. The
Cloudflare store is independent and its existing invitations and memories do
not transfer automatically. Create a new globe on the Vercel domain and keep
the owner link private. Only give contributors the invitation link.

Memories unlock for the owner on 25 December 2026 at 00:00 UTC. Anyone with
the invite can submit a keepsake. The public demo and globe creation are open
to visitors. Monitor storage usage before sharing widely.

## Local checks

Run `npm ci`, `npm test` and `npm run build:vercel`. Tests use in-memory storage.
The separate Cloudflare build remains available via `npm run build` and
`npm run validate`. Run `npm run dev` after the Cloudflare build to preview
with temporary local data.
