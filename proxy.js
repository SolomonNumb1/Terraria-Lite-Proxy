const net = require('net');
const fs = require('fs');
const path = require('path');

const CONFIG_FILE = path.join(__dirname, 'config.json');
const ADMINS_FILE = path.join(__dirname, 'admins.json');
const PLUGINS_DIR = path.join(__dirname, 'plugins');
const MAX_BUFFER = 1024 * 1024;

const logger = {
    info: (msg, data = '') => console.log(`[${new Date().toISOString()}] [INFO] ${msg}`, data),
    warn: (msg, data = '') => console.warn(`[${new Date().toISOString()}] [WARN] ${msg}`, data),
    error: (msg, data = '') => console.error(`[${new Date().toISOString()}] [ERROR] ${msg}`, data)
};

let config = {
    op_password: 'admin',
    listen_port: 7777,
    server_port: 7778,
    plugins: {
        give: true,
        heal: false,
        god: false,
        debug: false
    }
};

if (fs.existsSync(CONFIG_FILE)) {
    try {
        config = Object.assign(config, JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8')));
    } catch (e) {
        logger.error('Failed to parse config.json:', e.message);
    }
} else {
    try {
        fs.writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2));
    } catch (e) {}
}

// Admins Management (IPs & Character Names)
let adminIPs = new Set();
let adminNames = new Set();

if (fs.existsSync(ADMINS_FILE)) {
    try {
        const data = JSON.parse(fs.readFileSync(ADMINS_FILE, 'utf8'));
        if (Array.isArray(data.ips)) adminIPs = new Set(data.ips);
        if (Array.isArray(data.names)) adminNames = new Set(data.names);
    } catch (e) {
        logger.error('Failed to parse admins.json:', e.message);
    }
}

let savePending = false;
function saveAdmins() {
    if (savePending) return;
    savePending = true;
    setTimeout(() => {
        try {
            const data = {
                ips: Array.from(adminIPs),
                names: Array.from(adminNames)
            };
            fs.writeFileSync(ADMINS_FILE, JSON.stringify(data, null, 2));
        } catch (e) {
            logger.error('Failed to save admins.json:', e.message);
        }
        savePending = false;
    }, 100);
}

const commands = new Map();
const packetListeners = new Map();
const joinHooks = [];
const leaveHooks = [];
const chatHooks = [];
const tileHooks = [];

function loadPlugins() {
    commands.clear();
    packetListeners.clear();
    joinHooks.length = 0;
    leaveHooks.length = 0;
    chatHooks.length = 0;
    tileHooks.length = 0;

    if (!fs.existsSync(PLUGINS_DIR)) fs.mkdirSync(PLUGINS_DIR);

    const files = fs.readdirSync(PLUGINS_DIR);
    for (const file of files) {
        if (file.endsWith('.js')) {
            const pluginName = file.replace('.js', '').toLowerCase();
            const isEnabled = config.plugins && config.plugins[pluginName] !== false;

            if (!isEnabled) {
                logger.info(`Disabled plugin: ${pluginName}`);
                continue;
            }

            try {
                const pluginPath = path.join(PLUGINS_DIR, file);
                delete require.cache[require.resolve(pluginPath)];
                const plugin = require(pluginPath);

                if (plugin.command && typeof plugin.execute === 'function') {
                    commands.set(plugin.command.toLowerCase(), plugin);
                }

                if (plugin.onPacket && typeof plugin.onPacket === 'function') {
                    const ids = Array.isArray(plugin.packetIds) ? plugin.packetIds : [plugin.packetId];
                    for (const id of ids) {
                        if (typeof id === 'number') {
                            if (!packetListeners.has(id)) packetListeners.set(id, []);
                            packetListeners.get(id).push(plugin.onPacket);
                        }
                    }
                }

                if (typeof plugin.onJoin === 'function') joinHooks.push(plugin.onJoin);
                if (typeof plugin.onLeave === 'function') leaveHooks.push(plugin.onLeave);
                if (typeof plugin.onChat === 'function') chatHooks.push(plugin.onChat);
                if (typeof plugin.onTileEdit === 'function') tileHooks.push(plugin.onTileEdit);

                logger.info(`Enabled plugin: ${pluginName} (${file})`);
            } catch (e) {
                logger.error(`Error loading plugin ${file}:`, e.message);
            }
        }
    }
}

loadPlugins();

const activePlayers = new Map();

const proxy = net.createServer((clientSocket) => {
    const clientIP = clientSocket.remoteAddress;

    clientSocket.setTimeout(30000);
    clientSocket.on('timeout', () => {
        logger.warn(`Inactivity timeout for ${clientIP}, disconnecting socket`);
        clientSocket.destroy();
    });

    const player = {
        socket: clientSocket,
        ip: clientIP,
        isOp: adminIPs.has(clientIP),
        godMode: false,
        lastHealTime: 0,
        playerSlot: 0,
        name: 'Player',
        posX: 0,
        posY: 0,
        buffer: Buffer.alloc(0)
    };

    activePlayers.set(clientSocket, player);

    const serverSocket = net.connect(config.server_port, '127.0.0.1');
    player.serverSocket = serverSocket;

    for (const hook of joinHooks) {
        try { hook(player, proxy); } catch (e) {
            logger.error(`Plugin error onJoin for ${clientIP}:`, e.message);
        }
    }

    clientSocket.on('data', (chunk) => {
        player.buffer = Buffer.concat([player.buffer, chunk]);
        if (player.buffer.length > MAX_BUFFER) {
            logger.warn(`Buffer overflow from ${clientIP} (${player.buffer.length} bytes), disconnecting`);
            clientSocket.destroy();
            return;
        }

        while (player.buffer.length >= 3) {
            const packetLen = player.buffer.readUInt16LE(0);
            if (player.buffer.length < packetLen) break;

            const packet = player.buffer.subarray(0, packetLen);
            player.buffer = player.buffer.subarray(packetLen);

            const packetId = packet[2];

            // PlayerInfo (Packet 4 - Character Name Parsing)
            if (packetId === 4 && packet.length >= 6) {
                try {
                    player.playerSlot = packet[3];
                    const nameStr = packet.toString('utf8', 5).replace(/[\x00-\x1F]/g, '').trim();
                    if (nameStr.length > 0 && nameStr.length < 30) {
                        player.name = nameStr;
                        if (adminNames.has(player.name)) {
                            player.isOp = true;
                            logger.info(`OP status granted to ${player.name} (${clientIP}) via registered character name`);
                        }
                    }
                } catch (e) {}
            }

            // Position Update (Packet 13)
            if (packetId === 13 && packet.length >= 15) {
                try {
                    player.playerSlot = packet[3];
                    const x = packet.readFloatLE(9);
                    const y = packet.readFloatLE(13);

                    if (!isNaN(x) && !isNaN(y) && x > 100 && x < 300000 && y > 100 && y < 300000) {
                        player.posX = x;
                        player.posY = y;
                    }

                    if (player.godMode && player.posX > 0 && player.posY > 0) {
                        const now = Date.now();
                        if (now - player.lastHealTime > 150) {
                            spawnItem(clientSocket, serverSocket, player.posX, player.posY, 58, 2);
                            player.lastHealTime = now;
                        }
                    }
                } catch (e) {
                    logger.error(`Failed to parse packet 13 from ${clientIP}:`, e.message);
                }
            }

            if (packetListeners.has(packetId)) {
                let cancelled = false;
                for (const handler of packetListeners.get(packetId)) {
                    try {
                        const res = handler(packet, player, { clientSocket, serverSocket });
                        if (res === false) cancelled = true;
                    } catch (e) {
                        logger.error(`Plugin error onPacket (${packetId}):`, e.message);
                    }
                }
                if (cancelled) continue;
            }

            if (packetId === 17 && tileHooks.length > 0 && packet.length >= 11) {
                try {
                    const action = packet[3];
                    const tileX = packet.readInt16LE(4);
                    const tileY = packet.readInt16LE(6);
                    const tileType = packet.readInt16LE(8);

                    let allowed = true;
                    for (const hook of tileHooks) {
                        if (hook(player, action, tileX, tileY, tileType) === false) {
                            allowed = false;
                            break;
                        }
                    }
                    if (!allowed) continue;
                } catch (e) {
                    logger.error(`Plugin error onTileEdit:`, e.message);
                }
            }

            if (packetId === 82 && packet.length >= 3) {
                let text = '';
                try {
                    const msgLen = packet.readUInt16LE(3);
                    if (packet.length >= 5 + msgLen) {
                        text = packet.toString('utf8', 5, 5 + msgLen).trim();
                    } else {
                        text = packet.toString('utf8').trim();
                    }
                } catch (e) {
                    text = packet.toString('utf8').trim();
                }

                if (text.startsWith('/op ')) {
                    const pass = text.slice(4).trim();
                    if (pass === config.op_password) {
                        player.isOp = true;
                        adminIPs.add(clientIP);
                        if (player.name && player.name !== 'Player') {
                            adminNames.add(player.name);
                        }
                        saveAdmins();
                        logger.info(`OP granted & saved for IP: ${clientIP}, Name: ${player.name}`);
                    } else {
                        logger.warn(`Invalid OP password attempt from IP: ${clientIP}`);
                    }
                    continue;
                }

                let chatCancelled = false;
                for (const hook of chatHooks) {
                    try {
                        if (hook(player, text) === false) chatCancelled = true;
                    } catch (e) {
                        logger.error(`Plugin error onChat:`, e.message);
                    }
                }
                if (chatCancelled) continue;

                let handled = false;
                const trimmed = text.trim();
                for (const [cmdName, plugin] of commands.entries()) {
                    if (trimmed.toLowerCase().startsWith(cmdName)) {
                        handled = true;
                        if (plugin.opOnly && !player.isOp) {
                            logger.warn(`Command ${cmdName} rejected for ${clientIP}: Not OP`);
                            break;
                        }

                        const args = trimmed.slice(cmdName.length).trim().split(/\s+/).filter(Boolean);

                        const ctx = {
                            clientSocket,
                            serverSocket,
                            player,
                            clientIP,
                            args,
                            state: player,
                            isGodMode: () => player.godMode,
                            setGodMode: (val) => { player.godMode = Boolean(val); },
                            spawnItem: (netId, stack = 1) => spawnItem(clientSocket, serverSocket, player.posX, player.posY, netId, stack),
                            teleport: (x, y) => teleportPlayer(clientSocket, serverSocket, player.playerSlot, x, y),
                            kick: (reason = 'Kicked by admin') => {
                                logger.info(`Kicking player ${clientIP}: ${reason}`);
                                clientSocket.destroy();
                            }
                        };

                        try {
                            plugin.execute(ctx);
                        } catch (e) {
                            logger.error(`Plugin execution error for ${cmdName}:`, e.message);
                        }
                        break;
                    }
                }

                if (handled) continue;
            }

            serverSocket.write(packet);
        }
    });

    serverSocket.on('data', (chunk) => {
        clientSocket.write(chunk);
    });

    const cleanup = () => {
        for (const hook of leaveHooks) {
            try { hook(player, proxy); } catch (e) {}
        }
        activePlayers.delete(clientSocket);
        serverSocket.destroy();
    };

    clientSocket.on('close', cleanup);
    serverSocket.on('close', cleanup);
    clientSocket.on('error', cleanup);
    serverSocket.on('error', cleanup);
});

function spawnItem(clientSocket, serverSocket, x, y, netId, stack) {
    const pkt = Buffer.alloc(27);
    pkt.writeUInt16LE(27, 0);
    pkt[2] = 21;
    pkt.writeInt16LE(400, 3);
    pkt.writeFloatLE(x, 5);
    pkt.writeFloatLE(y, 9);
    pkt.writeFloatLE(0.0, 13);
    pkt.writeFloatLE(0.0, 17);
    pkt.writeInt16LE(stack, 21);
    pkt[23] = 0;
    pkt[24] = 1;
    pkt.writeInt16LE(netId, 25);

    clientSocket.write(pkt);
    serverSocket.write(pkt);
}

function teleportPlayer(clientSocket, serverSocket, slot, x, y) {
    const pkt = Buffer.alloc(19);
    pkt.writeUInt16LE(19, 0);
    pkt[2] = 65;
    pkt[3] = 0;
    pkt[4] = slot;
    pkt.writeFloatLE(x, 5);
    pkt.writeFloatLE(y, 9);
    pkt[13] = 0;

    clientSocket.write(pkt);
    serverSocket.write(pkt);
}

proxy.listen(config.listen_port, () => {
    logger.info(`Running on port ${config.listen_port} -> forwarding to 127.0.0.1:${config.server_port}`);
});
