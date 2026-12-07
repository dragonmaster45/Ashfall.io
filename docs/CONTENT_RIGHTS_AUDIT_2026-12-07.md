# Ashfall content-rights audit — 2026-12-07

Scope: source-level screening of the current browser client in `index.html` on `crazygames-prep`. This is a risk screen, not a legal opinion or a complete asset provenance audit.

## Release decision

**Do not submit the current full roster or request monetization approval yet.** The client contains recognizable third-party franchise character identities and signature terminology. No commercial licenses or rights documents were found in the repository material reviewed. For the CrazyGames build, the safest default is to create a separate original-only roster while preserving the existing Cloudflare build for development, unless the owner can provide commercial rights.

## Franchise-derived character content identified in code

| Internal ID | Visible name / source cues | Risk |
|---|---|---|
| `zoro` | ZORO; pirate swordsman, Santoryu | One Piece character identity and signature style |
| `sanji` | SANJI; Black Leg style, Diable Jambe | One Piece character identity and signature moves |
| `vael` | DOFLEMINGO; String tyrant / Heavenly Strings | Strongly identifiable Doflamingo reference |
| `mikasa` | MIKASA; Ackerman Reflexes, Scout/Gear Blade references | Attack on Titan character identity and terminology |
| `goku` | GOKU; Ultra Instinct, Ki Blast | Dragon Ball character identity and terminology |
| `uppermoon` | UPPER MOON; Demon King, Moon Breathing, six-eyed theme | Strong Demon Slayer-derived identity and terminology |
| `tanjiro` | TANJIRO; Water & Sun Breathing, Hinokami Kagura | Demon Slayer character identity and signature terminology |
| `zerotwo` | Internal ID `zerotwo`, visible name LOVE LEADY | Possible Zero Two reference; needs review rather than assuming originality |

The roster also contains original-looking fighters and concepts (for example Ren, Gorov, Mira, Dax, Lian, Suki, Yuna, Rojo, Nova, Kenji and Lia). Their commercial originality still needs an asset-by-asset review; this source scan alone cannot certify them.

## Audio and other third-party materials

The client references these bundled files:

- `audio/mk-round-1-ffight.mp3`
- `audio/mk-round-2-fight.mp3`
- `audio/mk-round-final-fight-gong.mp3`
- `audio/k-o-sound-effect.mp3`
- `audio/voice-super-male.ogg`
- `audio/voice-super-female.ogg`

A source comment labels the shared fighter voice clips as “Kenney CC0”, but the repository does not provide a source URL, asset IDs, or a matching attribution/license record for the exact files. The round and KO filenames also do not establish their source or rights. Treat all six files as **unverified** until their exact origins and commercial-use permissions are recorded.

Super-attack names are also spoken through the browser's `speechSynthesis` API. This is device/browser-generated speech, not a consistent bundled voice recording; it should be tested across target browsers and devices.

The client loads Barlow Condensed and Rajdhani from Google Fonts and Colyseus JS from jsDelivr. Record the exact font/package versions and their license notices in the release credits/third-party notices.

## Required actions before a CrazyGames commercial submission

1. Build a separate CrazyGames release variant with only original, rights-cleared fighters and original signature moves/names. Do not remove or overwrite the current Cloudflare development roster.
2. Replace the eight flagged roster entries with clearly distinct original designs and terminology, or provide documented commercial licenses covering the characters, names, likenesses, moves, and related artwork.
3. Verify each audio file against its original download/source page and exact license. Replace any file without clear commercial-use permission. Include required attribution notices.
4. Add a third-party notices/credits file covering fonts, libraries, audio, and any remaining external assets.
5. Re-run visual, audio, gameplay, and mobile QA on the separate commercial build.

## Current status

- This audit does not change the live game or production Worker.
- No ads have been added to the production Cloudflare game.
- CrazyGames SDK/ads integration remains gated on the rights-cleared build and lifecycle QA.
