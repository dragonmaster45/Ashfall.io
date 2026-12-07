# Ashfall room server staging

This directory is an isolated staging Worker. It must never be used as a production deployment target.

- Worker: `ashfall-room-server-staging`
- Durable Object class: `Room`
- Namespace: separate from production `ashfall-room-server`
- No custom domain or production route is configured.
- Browser origins are denied until `ALLOWED_ORIGINS` is explicitly populated with verified game origins.
- The live client is not pointed at this Worker.

Deploy only from this directory after reviewing the Worker code and Wrangler config. Never reuse the production Durable Object namespace or change the production Worker while testing.
