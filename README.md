<div align="center">

<img src="ashfall-logo.jpg" alt="Ashfall logo" width="180" />

# ASHFALL.IO

### Enter the arena. Master your fighter. Make every hit count.

A browser-based 2D fighting game project focused on fast combat, memorable fighters, and spectacular special attacks.

<p>
  <a href="https://github.com/dragonmaster45/Ashfall.io"><img src="https://img.shields.io/github/stars/dragonmaster45/Ashfall.io?style=for-the-badge&logo=github&color=7c3aed" alt="GitHub stars"></a>
  <a href="https://github.com/dragonmaster45/Ashfall.io/network/members"><img src="https://img.shields.io/github/forks/dragonmaster45/Ashfall.io?style=for-the-badge&logo=github&color=2563eb" alt="GitHub forks"></a>
  <a href="https://github.com/dragonmaster45/Ashfall.io/issues"><img src="https://img.shields.io/github/issues/dragonmaster45/Ashfall.io?style=for-the-badge&color=ea580c" alt="Open issues"></a>
  <a href="https://github.com/dragonmaster45/Ashfall.io/commits/main"><img src="https://img.shields.io/github/last-commit/dragonmaster45/Ashfall.io?style=for-the-badge&color=16a34a" alt="Last commit"></a>
</p>

**An indie fighting-game project — built for the browser.**

</div>

---

## ⚔️ About the project

Ashfall is an evolving fighting-game experience. The goal is simple: make every battle feel responsive, every fighter feel distinct, and every special attack feel powerful.

The project is actively being developed. Gameplay systems, fighters, effects, and online play may change as development continues.

## ✨ Highlights

- **Arena combat** — fast-paced 2D fighting gameplay.
- **Distinct fighters** — a growing roster with different combat styles.
- **Special attacks** — high-impact abilities and visual effects.
- **Browser-first** — launch the game from a modern web browser.
- **Touch-aware layout** — interface adjustments for smaller screens and landscape play.
- **Online-play development** — room-based multiplayer infrastructure is being improved and tested.

## 🕹️ Getting started

You can run the front end locally with a simple static web server.

1. Clone the repository:

   ```bash
   git clone https://github.com/dragonmaster45/Ashfall.io.git
   cd Ashfall.io
   ```

2. Start a local server:

   ```bash
   python -m http.server 8000
   ```

3. Open **http://localhost:8000** in your browser.

> If you already use VS Code, the Live Server extension is another easy way to run the project.

## 🧱 Project structure

```text
Ashfall.io/
├── index.html       # Main game client and interface
├── config.js        # Multiplayer service configuration
├── ashfall-logo.jpg # Project logo
└── audio/           # Game audio assets
```

## 🌐 Multiplayer

The production game client is now configured to connect to a Cloudflare Worker backed by Durable Objects.

Backend smoke tests have confirmed room creation and joining, two-player WebSocket handshakes, and relay of the game's `lob`, `inp`, and `sig` messages, including opponent-disconnect notification. Quick matchmaking is not implemented yet (the quick-room endpoint currently returns an empty list).

The online system still needs real two-device match testing across different networks before we can call multiplayer fully production-ready.

## 🛠️ Development

Contributions and constructive feedback are welcome.

- Report bugs through [GitHub Issues](https://github.com/dragonmaster45/Ashfall.io/issues).
- Include your browser, device, steps to reproduce, and any console errors when reporting a bug.
- For gameplay or multiplayer issues, mention the fighter, move, and whether the issue happens consistently.

## 🗺️ Roadmap

- [x] Browser-based game client
- [x] Fighter and special-attack systems
- [ ] Improve combat performance and stability
- [ ] Complete and verify online room connections
- [ ] Test multiplayer matches across devices and networks
- [ ] Improve matchmaking and room discovery
- [ ] Expand fighters, arenas, and combat effects

## 🤝 Be part of the project

Found a bug, have an idea for a fighter, or want to help improve the game? Open an issue and tell us about it.

<div align="center">

**Thanks for checking out Ashfall.io.**

*The next fight starts here.*

</div>
