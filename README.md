# Terraria Lite Proxy

[![Node.js](https://img.shields.io/badge/Node.js-v18%2B-green.svg)](https://nodejs.org/)
[![Memory Usage](https://img.shields.io/badge/RAM-~4MB-brightgreen.svg)]()
[![Terraria](https://img.shields.io/badge/Terraria-1.4.4%20%2F%201.4.5-tree.svg)](https://terraria.org/)
[![Plugin Guide](https://img.shields.io/badge/Guide-Plugins-blue.svg)](PLUGINS.md)
[![License](https://img.shields.io/badge/License-MIT-blue.svg)]()

**Terraria Lite Proxy** is an ultra-lightweight, high-performance, and modular admin proxy server for vanilla **Terraria (1.4.4+)**.

It provides full administrator capabilities (`/give`, `/heal`, `/god`, `/teleport`, region protection) via a clean JavaScript plugin system while consuming **only 3–5 MB of RAM**

---

## Features

**Ultra-Low Memory Footprint:** Uses **only 3–5 MB of RAM**! Perfect for low-spec VDS/VPS servers (512 MB – 1 GB RAM).
**Silent Command Execution:** Admin commands are intercepted before reaching the vanilla server. Other players won't see your commands in chat.
**Modular Plugin Architecture:** Every feature or command is an independent `.js` file in the `plugins/` folder.
**Comprehensive Developer API:** Complete guide available in [PLUGINS.md](PLUGINS.md).
**Configurable Plugin Toggles (`config.json`):** Easily enable or disable any plugin via JSON.
**Persistent OP System (`admins.json`):** Admin privileges are saved per IP address automatically.
**Full Network Packet API:** Intercept, modify, or block any of Terraria's 140+ network packets (tile edits, projectiles, items, chests).
**Zero Dependencies:** Runs on vanilla Node.js without third-party npm packages.

---

## Installation & Setup

### 1. Clone the repository
```bash
git clone https://github.com/YOUR_USERNAME/Terraria-Lite-Proxy.git
cd Terraria-Lite-Proxy
```

### 2. Configure `config.json`
Make sure your vanilla Terraria server is listening on port `7778`, and the proxy will listen on public port `7777`.

```json
{
  "op_password": "mysecretpassword",
  "listen_port": 7777,
  "server_port": 7778,
  "plugins": {
    "give": true,
    "heal": false,
    "god": false,
    "zenith": false
  }
}
```

### 3. Start the Proxy
```bash
node proxy.js
```

For background execution on Linux VDS:
```bash
pm2 start proxy.js --name terraria-proxy
```

---

## In-Game Usage

1. Connect to your server in Terraria using public port **`7777`**.
2. Type the OP password in in-game chat:
   ```text
   /op mysecretpassword
   ```
3. Use any enabled plugin commands:

| Command | Description |
| :--- | :--- |
| `/give <itemID> [stack]` | Spawns any item directly under your feet |
| `/heal` | Instantly restores 500 HP & 300 MP |
| `/god` | Toggles invincibility mode |
| `/zenith` | Instantly spawns a Zenith sword |

---

## Plugin Development

Want to build your own commands, region protection, or packet hooks?

Check out the full **[Plugin Development Guide (PLUGINS.md)](PLUGINS.md)** for code examples and API reference.

---

## License
This project is licensed under the [MIT License](LICENSE).
