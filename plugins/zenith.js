module.exports = {
    command: '/zenith',
    opOnly: true,
    execute(ctx) {
        ctx.spawnItem(3507, 1);
        console.log('[Plugin:Zenith] Spawned Zenith!');
    }
};
