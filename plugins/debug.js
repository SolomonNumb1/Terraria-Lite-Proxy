const PACKET_NAMES = {
    1: 'ConnectRequest',
    4: 'PlayerInfo',
    5: 'PlayerInventory',
    13: 'PlayerUpdate (Position)',
    16: 'PlayerLife (HP)',
    17: 'TileModification (Blocks)',
    19: 'DoorToggle',
    21: 'SyncItem (Ground Item)',
    22: 'ItemOwner',
    23: 'NPCUpdate (Mobs/Bosses)',
    27: 'ProjectileUpdate (Spells/Arrows)',
    31: 'OpenChest',
    42: 'PlayerMana',
    65: 'Teleport',
    82: 'LoadNetModule (Chat)'
};

module.exports = {
    command: '/debug',
    opOnly: true,
    packetIds: Object.keys(PACKET_NAMES).map(Number),
    execute(ctx) {
        ctx.state.packetDebug = !ctx.state.packetDebug;
        console.log(`[Plugin:Debug] Packet inspector mode set to: ${ctx.state.packetDebug}`);
    },
    onPacket(packet, player) {
        if (player.packetDebug) {
            const id = packet[2];
            const name = PACKET_NAMES[id] || 'Unknown';
            console.log(`[Packet Debug] ID: ${id} (${name}) | Size: ${packet.length} bytes`);
        }
    }
};
