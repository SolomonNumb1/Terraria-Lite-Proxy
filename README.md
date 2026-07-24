# Terraria Lite Proxy

[![Node.js](https://img.shields.io/badge/Node.js-v18%2B-green.svg)](https://nodejs.org/)
[![Memory Usage](https://img.shields.io/badge/RAM-~4MB-brightgreen.svg)]()
[![Terraria](https://img.shields.io/badge/Terraria-1.4.4%20%2F%201.4.5-blue.svg)](https://terraria.org/)
[![Plugin Guide](https://img.shields.io/badge/Guide-Plugins-blue.svg)](PLUGINS.md)
[![Packet Reference](https://img.shields.io/badge/Guide-Packets-orange.svg)](PACKETS.md)
[![License](https://img.shields.io/badge/License-MIT-blue.svg)]()

Terraria Lite Proxy is an ultra-lightweight, high-performance, and modular admin proxy server for vanilla Terraria (1.4.4+).

It provides full administrator capabilities (/give, /heal, /god, /teleport, /debug, region protection) via a clean JavaScript plugin system while consuming only 3-5 MB of RAM (over 100x lighter than TShock).

---

## Features

- Ultra-Low Memory Footprint: Uses only 3-5 MB of RAM. Perfect for low-spec VDS/VPS servers (512 MB - 1 GB RAM).
- Built-in Live Packet Inspector (/debug): Inspect incoming network packet IDs and byte lengths in real-time as you play.
- Complete Packet Reference Guide: Official ID guide available in PACKETS.md.
- Silent Command Execution: Admin commands are intercepted before reaching the vanilla server. Other players will not see your commands in chat.
- Modular Plugin Architecture: Every feature or command is an independent .js file in the plugins/ folder.
- Comprehensive Developer API: Complete guide available in PLUGINS.md.
- Configurable Plugin Toggles (config.json): Easily enable or disable any plugin via JSON.
- Persistent OP System (admins.json): Admin privileges are saved per IP address automatically.
- Zero Dependencies: Runs on vanilla Node.js without third-party npm packages.

---

## Installation and Setup

### 1. Clone the repository
```bash
git clone https://github.com/SolomonNumb1/Terraria-Lite-Proxy.git
cd Terraria-Lite-Proxy
```

### 2. Configure config.json
Make sure your vanilla Terraria server is listening on port 7778, and the proxy will listen on public port 7777.

```json
{
  "op_password": "mysecretpassword",
  "listen_port": 7777,
  "server_port": 7778,
  "plugins": {
    "give": true,
    "heal": false,
    "god": false,
    "debug": false
  }
}
```

### 3. Start the Proxy
```bash
node proxy.js
```

---

## In-Game Usage

1. Connect to your server in Terraria using public port 7777.
2. Type the OP password in in-game chat:
   ```text
   /op mysecretpassword
   ```
3. Use any enabled plugin commands:

| Command | Description |
| :--- | :--- |
| /give <itemID> [stack] | Spawns any item directly under your feet |
| /heal | Instantly restores 500 HP and 300 MP |
| /god | Toggles invincibility mode |
| /debug | Toggles live packet inspector in your console |

---

## Developer Guides and Documentation

- Plugin Development Guide (PLUGINS.md) - Learn how to write custom commands, tile protection, and packet hooks.
- Packet Reference Guide (PACKETS.md) - Complete list of official Terraria packet IDs, names, and structures.

---

## License
This project is licensed under the MIT License.
