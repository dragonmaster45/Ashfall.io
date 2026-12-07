# Cloudflare Preview Build Finding

Date: 2026-12-07

## Observed result

The GitHub push to `crazygames-prep` triggered the existing Cloudflare Workers Builds integration for the script configured as `ashfall-multiplayer`. The build did not deploy a Worker.

The Cloudflare build log shows:
- Deploy command: `npx wrangler preview`
- Wrangler version: `4.171.0`
- Failure: the repository has no Wrangler `previews` configuration block, which the preview command requires.
- Build outcome: failed; deployment state: not deployed.

## Safe handling

Do not add a generic `previews: {}` block to the game repository just to silence this failure. The configured trigger targets `ashfall-multiplayer`, while the live game client points to `ashfall-room-server`; an automatic preview may therefore target the wrong Worker or bind to unintended configuration.

Before enabling automated previews, create an explicit Worker project directory with a reviewed `wrangler.toml` / `wrangler.jsonc`, the correct staging script name, a separate Durable Object namespace, explicit preview configuration, and no production routes or bindings. Then update the Cloudflare Build trigger's root directory and commands to that isolated project.

No production Worker or Durable Object was changed by this failed build.
