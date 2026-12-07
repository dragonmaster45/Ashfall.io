# Ashfall — CrazyGames Release & Safety Plan

Status: planning only. This document does not change the live game or enable advertisements.

## Decision

Publish a separate CrazyGames build while preserving the existing Cloudflare-hosted Ashfall build. Keep the game free-to-play and use only CrazyGames' own SDK advertising on the CrazyGames build. Do not add third-party ads, paid advantages, or forced ads during combat.

## What we know from the current repository

- The default branch is `main`; the browser client is primarily in `index.html`.
- `config.js` points to the Cloudflare Worker URL `https://ashfall-room-server.aryannangude07.workers.dev`.
- The README says the newer room-server implementation is staged separately and is not production-ready until connected to the live game and tested in real matches.
- The repository currently does not contain the Cloudflare Worker / Durable Objects server source needed for a complete backend security audit.
- The current multiplayer client uses WebRTC peer-to-peer data channels with a room-server relay/fallback path. P2P means one player's client must not be treated as a trusted authority for competitive outcomes.

These observations are not a security certification. Backend configuration, logs, secrets, rate limits, room authorization, and deployed Worker code still need a separate review.

## Release architecture

- Keep `main` as the existing Cloudflare release source.
- Build and test CrazyGames changes on a separate branch/build.
- Do not replace the Cloudflare deployment with the CrazyGames build.
- Keep the same trusted multiplayer service only after its security and load behaviour have been reviewed.
- Do not put server secrets, privileged database keys, or private tokens in browser code.

## CrazyGames integration rules

1. Follow the current official CrazyGames HTML5 SDK documentation and use the currently recommended SDK version at implementation time.
2. Only request advertisements through the CrazyGames SDK on the CrazyGames release.
3. No ads during active combat, match countdowns, loading transitions that delay play, or other critical interactions.
4. Prefer a conservative between-match placement only after a reasonable amount of gameplay. Add rewarded ads only if there is a genuine optional reward and the reward flow works when no ad is available.
5. The game must continue normally when ads are unavailable, blocked, skipped, or the SDK fails to initialize.
6. During Basic Launch, ads are disabled. The game must still work smoothly with ads disabled and must not show non-functional ad buttons.
7. Integrate the required gameplay start/stop events, mute handling, and any applicable platform features before Full Launch.
8. Do not add another ad network or external ad scripts to the CrazyGames build.
9. Test the CrazyGames preview environment before submitting an update.

Official references:
- Requirements overview: https://docs.crazygames.com/requirements/intro/
- Technical requirements: https://docs.crazygames.com/requirements/technical/
- Advertisement requirements: https://docs.crazygames.com/requirements/ads/
- HTML5 SDK introduction: https://docs.crazygames.com/sdk/intro/
- Developer FAQ: https://docs.crazygames.com/faq/

## Security gates — must pass before public monetized launch

### Backend and multiplayer
- Obtain and review the deployed Worker / Durable Objects source and its configuration.
- Verify room creation, joining, leaving, reconnecting, and host migration authorization on the server.
- Validate message types, payload sizes, numeric ranges, rates, and room membership server-side.
- Rate-limit room creation, signaling, WebSocket messages, and other public endpoints.
- Ensure clients cannot choose or overwrite trusted match outcomes, identity, or other authoritative state.
- Avoid logging access tokens or other secrets; review whether URL query tokens are exposed in logs or analytics.
- Confirm CORS / origin checks are correctly applied where relevant; do not mistake CORS for authentication.
- Review Cloudflare abuse controls, service limits, error handling, and monitoring.

### Browser build
- Search for accidental secrets, privileged API keys, unsafe dynamic code execution, and unsafe HTML insertion.
- Add a suitable Content Security Policy only after testing all required game, audio, SDK, and multiplayer origins; do not deploy a policy that breaks the game.
- Keep external scripts to the minimum required and load the official CrazyGames SDK as documented.
- Make ad initialization failure non-fatal.
- Confirm no ad request or analytics operation blocks the render loop, input handling, or networking.
- Test on current desktop and mobile browsers and slow connections.

### Privacy and content rights
- Collect the minimum player data needed.
- If the game collects personal data beyond CrazyGames SDK events, provide an appropriate privacy notice / policy and comply with applicable law and platform requirements.
- Verify that all character names, artwork, animations, music, sound effects, fonts, and other assets are original or properly licensed for commercial distribution. Replace unlicensed third-party franchise material before submission.
- Provide accurate game metadata, controls, cover art, and any required disclosures.

## Performance and QA gates

- Measure initial download size and total build size against CrazyGames' current limits.
- Verify the game starts quickly and lands players directly in gameplay as required.
- Test with SDK available, SDK unavailable, ads blocked, and advertisements disabled (including Basic Launch behaviour).
- Confirm no forced ad interrupts a fight or causes an extra wait before the next match.
- Run repeated multiplayer matches across separate devices and networks.
- Record baseline and post-integration frame rate, input latency, connection success, reconnect behaviour, and error rate.
- Confirm Cloudflare production remains unchanged while testing the CrazyGames build.

## Revenue plan

Initial target: ₹1,000/month. This is a goal, not a forecast or guarantee. Actual earnings depend on approved launch status, eligible ad impressions, player countries, engagement, fill rate, and CrazyGames' revenue terms.

Track monthly:
- plays and unique players
- average playtime and retention
- eligible ad impressions and fill
- estimated and finalized revenue
- crashes, ad errors, and multiplayer failures

Do not increase ad frequency at the expense of player retention or match quality.

## Go / no-go checklist

- [ ] Backend source reviewed and critical security issues fixed.
- [ ] Rights to all monetized game content verified.
- [ ] Separate CrazyGames build created and tested.
- [ ] SDK v3 (or current officially recommended version) integrated correctly.
- [ ] Ads only requested through CrazyGames SDK.
- [ ] No ads interrupt combat; game works when ads are disabled/unavailable.
- [ ] CrazyGames SDK gameplay and mute requirements implemented.
- [ ] Privacy notice and metadata ready where required.
- [ ] Desktop/mobile and multiplayer regression tests pass.
- [ ] CrazyGames preview and QA approval completed.
- [ ] Full Launch / monetization eligibility confirmed before expecting ad revenue.

## Current release status — 2026-12-07

The deployed production room Worker was reviewed read-only and a separate staging Worker is deployed with bounded HTTP parsing, endpoint throttles, origin allowlisting, WebSocket message budgets, and event/input/signaling validation. The staging suite currently passes 20 automated checks, including two-seat WebSocket relay and reconnect tests. This is meaningful progress, not a security certification.

The current hard release gates are:

1. **Content rights:** the current roster includes franchise-derived characters and terminology. See [CONTENT_RIGHTS_AUDIT_2026-12-07.md](CONTENT_RIGHTS_AUDIT_2026-12-07.md). Create a separate original-only commercial roster or obtain documented commercial licenses. Verify every audio asset's exact source and license.
2. **Real browser QA:** test WebRTC negotiation, full match synchronization, reconnects, repeated matches, two separate devices/networks, mobile controls, and latency in actual browsers.
3. **Backend limits:** review the full live client protocol and perform load/abuse testing. The production Worker still has the documented rate-limit and origin-control findings until a separately approved production rollout.
4. **Competitive integrity:** the game remains peer-authoritative. Do not advertise server-authoritative anti-cheat or ranked competitive security.
5. **CrazyGames SDK:** implement v3 lifecycle, mute handling, and ads only in the separate rights-cleared CrazyGames build. Ads must fail open and only be requested at a natural between-match break. Do not add third-party ad networks.

The production Cloudflare client and production Worker remain separate from the staging preview. No production ad integration has been deployed.
