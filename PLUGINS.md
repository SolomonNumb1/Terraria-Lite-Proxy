#  Terraria Lite Proxy Plugin Development Guide

This guide explains how to write custom plugins for **Terraria Lite Proxy**.

---

## Plugin File Structure

Every plugin is a single JavaScript (`.js`) file placed inside the `plugins/` directory.

The proxy dynamically loads all `.js` files in `plugins/` on startup.

---

## 1. Basic Command Plugin

To create a new in-game command, export an object containing `command`, `opOnly`, and an `execute` function.

### Example: `plugins/heal.js`
```javascript
module.exports = {
    command: '/heal',
    opOnly: true, // true = requires OP status, false = available to all players
    execute(ctx) {
        if (ctx.state.posX > 0) {
            // Spawn 25 Hearts (+500 HP) and 3 Mana Stars (+300 MP)
            for (let i = 0; i < 25; i++) ctx.spawnItem(58, 1);
            for (let i = 0; i < 3; i++) ctx.spawnItem(184, 1);
            console.log('[Plugin:Heal] Player healed!');
        }
    }
};
```

---

## 2. Region Protection & Tile Editing (`onTileEdit`)

You can intercept tile placement, breaking, and liquid pouring by implementing `onTileEdit`. Returning `false` cancels the action.

### Example: `plugins/protect.js`
```javascript
module.exports = {
    name: 'protect-spawn',
    onTileEdit(player, action, x, y, tileType) {
        // Protect spawn area (X coordinates between 100 and 500) from non-admins
        if (x >= 100 && x <= 500 && !player.isOp) {
            console.log(`[Protect] Blocked tile modification by ${player.ip} at (${x}, ${y})`);
            return false; // Blocks tile edit packet!
        }
    }
};
```

---

## 3. Network Packet Interceptor (`onPacket`)

You can intercept any of Terraria's 140+ network packets. Returning `false` drops the packet.

### Example: Intercepting Chest Opening (Packet 31)
```javascript
module.exports = {
    name: 'chest-logger',
    packetId: 31, // Packet ID 31: Open Chest
    onPacket(packet, player, ctx) {
        const chestIndex = packet.readInt16LE(3);
        console.log(`[Chest Logger] Player ${player.ip} accessed chest #${chestIndex}`);
    }
};
```

---

## 4. Player Lifecycle Events (`onJoin` / `onLeave` / `onChat`)

Track player connections, custom chat formatting, or welcomes:

```javascript
module.exports = {
    name: 'player-events',
    onJoin(player, proxy) {
        console.log(`[Event] Player connected from IP: ${player.ip}`);
    },
    onLeave(player, proxy) {
        console.log(`[Event] Player disconnected: ${player.ip}`);
    },
    onChat(player, text) {
        // Return false to hide message from chat
        if (text.includes('badword')) {
            console.log(`[Filter] Blocked chat message from ${player.ip}`);
            return false;
        }
    }
};
```

---

## Context Object (`ctx`) Reference

Inside command execution (`execute(ctx)`), the `ctx` object provides essential utilities:

| Property / Method | Description |
| :--- | :--- |
| `ctx.player` | Player state object (slot, IP, OP status, X/Y coordinates) |
| `ctx.clientIP` | Remote IP address of the connected player |
| `ctx.args` | Array of command arguments (e.g. `['3507', '1']` for `/give 3507 1`) |
| `ctx.spawnItem(netID, stack)` | Spawns an item directly under the player's feet |
| `ctx.teleport(x, y)` | Teleports player to coordinates (X, Y) |
| `ctx.kick(reason)` | Disconnects the player from the server |

---

## Enabling & Disabling Plugins

Plugins are toggled in `config.json`:

```json
{
  "plugins": {
    "give": true,
    "heal": true,
    "protect": true,
    "mycustomplugin": true
  }
}
```
