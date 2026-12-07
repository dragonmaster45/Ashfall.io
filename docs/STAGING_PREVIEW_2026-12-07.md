# Ashfall staging preview — 2026-12-07

This branch is an isolated browser preview for multiplayer testing.

- Branch: `crazygames-prep`
- Pages production branch remains: `main`
- Preview deployment allowlist: `crazygames-prep` only
- Staging room server: `https://ashfall-room-server-staging.aryannangude07.workers.dev`
- Verified production website origin: `https://ashfall-io.pages.dev`
- Production game client and production Worker are not changed by this staging setup.

The staging client configuration in `config.js` points to the staging Worker. Do not merge this branch into `main` until browser tests pass and a separate production release is approved.
