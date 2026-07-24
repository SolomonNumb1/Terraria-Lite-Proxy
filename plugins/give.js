module.exports = {
    command: '/give',
    opOnly: true,
    execute(ctx) {
        const itemId = parseInt(ctx.args[0]);
        const count = parseInt(ctx.args[1]) || 1;
        if (!isNaN(itemId) && ctx.state.posX > 0) {
            ctx.spawnItem(itemId, count);
            console.log(`[Plugin:Give] Spawned Item ID ${itemId} x${count}`);
        }
    }
};
