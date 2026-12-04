<div align="center">

<img src="ashfall-logo.jpg" alt="Ashfall logo" width="160" />

# ASHFALL.IO

### A browser-based 2D fighting game

Build your fighter. Read your opponent. Own the arena.

<p>
  <a href="https://github.com/dragonmaster45/Ashfall.io"><img src="https://img.shields.io/github/stars/dragonmaster45/Ashfall.io?style=flat-square&logo=github" alt="Stars"></a>
  <a href="https://github.com/dragonmaster45/Ashfall.io/issues"><img src="https://img.shields.io/github/issues/dragonmaster45/Ashfall.io?style=flat-square" alt="Issues"></a>
  <a href="https://github.com/dragonmaster45/Ashfall.io/commits/main"><img src="https://img.shields.io/github/last-commit/dragonmaster45/Ashfall.io?style=flat-square" alt="Last commit"></a>
  <img src="https://img.shields.io/badge/status-in%20development-orange?style=flat-square" alt="Project status">
</p>

</div>

---

## About

**Ashfall.io** is an indie fighting-game project built around responsive combat, distinctive fighters, and high-impact special attacks. It is being developed as a browser-first experience, with online multiplayer under active improvement and testing.

## Core features

- **2D arena combat** — fast-paced battles built around timing and movement.
- **Unique fighters** — a growing roster with individual combat styles.
- **Special attacks** — character-specific abilities and visual effects.
- **Browser-first gameplay** — play directly in a modern web browser.
- **Responsive interface** — layout support for desktop and mobile screens.
- **Online multiplayer** — room-based WebSocket gameplay in active development.

## Run locally

You'll need Python 3 or another local static web server.

```bash
git clone https://github.com/dragonmaster45/Ashfall.io.git
cd Ashfall.io
python -m http.server 8000
```

Then open [http://localhost:8000](http://localhost:8000).

You can also use the VS Code Live Server extension.

## Multiplayer status

The client is configured to connect to a Cloudflare Worker backed by Durable Objects. Backend smoke tests have covered room creation and joining, two-player WebSocket handshakes, message relay, and opponent-disconnect notification.

**Still being verified:** real matches across separate devices and networks, matchmaking, latency under load, and long-session stability. Multiplayer is a work in progress, not yet presented as production-ready.

## Development roadmap

- [x] Browser-based game client
- [x] Fighter and special-attack systems
- [x] Initial multiplayer room and relay flow
- [ ] Improve combat performance and stability
- [ ] Verify matches across devices and networks
- [ ] Improve matchmaking and room discovery
- [ ] Expand the fighter roster, arenas, and effects

## Bug reports & feedback

Found a bug or have an idea? [Open an issue](https://github.com/dragonmaster45/Ashfall.io/issues).

When reporting a problem, include:
- Device, operating system, and browser
- Steps to reproduce the issue
- Fighter and move involved
- Any console errors or screenshots

---

<div align="center">

**Thanks for visiting Ashfall.io.**

*Every fight has a story. Make yours count.*

</div>
