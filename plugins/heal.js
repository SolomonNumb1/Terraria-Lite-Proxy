module.exports = {
    command: '/heal',
    opOnly: true,
    execute(ctx) {
        if (ctx.state.posX > 0) {
            for (let i = 0; i < 25; i++) ctx.spawnItem(58, 1);  // +500 HP (Hearts)
            for (let i = 0; i < 3; i++) ctx.spawnItem(184, 1); // +300 MP (Mana Stars)
            console.log('[Plugin:Heal] Player healed!');
        }
    }
};
