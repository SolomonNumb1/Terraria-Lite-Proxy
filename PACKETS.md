# Terraria Network Packets Reference Guide

This document lists official Terraria 1.4+ Network Packet IDs, their names, directions, and descriptions for developing custom plugins with Terraria Lite Proxy.

---

## Popular Packet Quick Reference

| Packet ID | Hex | Packet Name | Direction | Description |
| :---: | :---: | :--- | :--- | :--- |
| **1** | `0x01` | ConnectRequest | Client -> Server | Sent when a client initiates connection |
| **3** | `0x03` | LoadPlayer | Server -> Client | Sends player slot assignment to client |
| **4** | `0x04` | PlayerInfo | Both | Player slot, skin variant, hair, name |
| **5** | `0x05` | PlayerInventory | Both | Player inventory slot, item ID, stack, prefix |
| **7** | `0x07` | WorldInfo | Server -> Client | World time, size, spawn X/Y, game mode |
| **12** | `0x0C` | PlayerSpawn | Both | Player spawn/respawn at coordinates |
| **13** | `0x0D` | PlayerUpdate | Both | Player movement, position (X,Y), controls |
| **16** | `0x10` | PlayerLife | Both | Syncs player HP (StatLife, StatLifeMax) |
| **17** | `0x11` | TileModification | Both | Block placing, breaking, wire, liquid |
| **19** | `0x13` | DoorToggle | Both | Opening/closing doors or trapdoors |
| **21** | `0x15` | SyncItem | Both | Spawning/updating dropped items on ground |
| **22** | `0x16` | ItemOwner | Both | Item ownership and pickup assignment |
| **23** | `0x17` | NPCUpdate | Both | Mob and Boss movement, position, life |
| **27** | `0x1B` | ProjectileUpdate | Both | Spawning and updating arrows, bullets, spells |
| **31** | `0x1F` | OpenChest | Both | Player accessing/opening a chest |
| **32** | `0x20` | SyncChestItem | Both | Items inside chests |
| **35** | `0x23` | HealEffect | Both | Green heal numbers floating over player |
| **42** | `0x2A` | PlayerMana | Both | Syncs player Mana (StatMana, StatManaMax) |
| **65** | `0x41` | Teleport | Both | Teleporting player to X, Y coordinates |
| **82** | `0x52` | LoadNetModule | Both | In-game chat messages, ping, net modules |

---

## Packet Inspector Plugin

You can use the built-in debug.js plugin to log all incoming packets live in your console as you play.

### plugins/debug.js
```javascript
const PACKET_NAMES = {
    1: 'ConnectRequest',
    4: 'PlayerInfo',
    5: 'PlayerInventory',
    13: 'PlayerUpdate',
    17: 'TileModification',
    21: 'SyncItem',
    23: 'NPCUpdate',
    27: 'ProjectileUpdate',
    31: 'OpenChest',
    65: 'Teleport',
    82: 'Chat'
};

module.exports = {
    command: '/debug',
    opOnly: true,
    execute(ctx) {
        ctx.state.packetDebug = !ctx.state.packetDebug;
        console.log(`[Debug Plugin] Packet inspector toggled: ${ctx.state.packetDebug}`);
    },
    // Intercept all packets when packetDebug is enabled
    onPacket(packet, player) {
        if (player.packetDebug) {
            const id = packet[2];
            const name = PACKET_NAMES[id] || 'Unknown';
            console.log(`[Packet Log] ID: ${id} (${name}) | Length: ${packet.length} bytes`);
        }
    }
};
```

---

## How to Use Packets in Custom Plugins

Inside any plugin, specify the packetId (or array packetIds) you want to intercept:

```javascript
module.exports = {
    name: 'block-bombs',
    packetId: 27, // ProjectileUpdate
    onPacket(packet, player, ctx) {
        // Inspect projectile type to block explosives
        const projType = packet.readInt16LE(8);
        if (projType === 29 || projType === 108) { // Dynamite / Bomb ID
            console.log(`[Security] Blocked explosive projectile from ${player.ip}`);
            return false; // Drop packet!
        }
    }
};
```
