module.exports = {
    command: '/god',
    opOnly: true,
    execute(ctx) {
        ctx.state.godMode = !ctx.state.godMode;
        console.log(`[Plugin:God] Godmode toggled: ${ctx.state.godMode}`);
    }
};
