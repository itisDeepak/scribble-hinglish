'use strict';

const http = require('http');
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const { Server } = require('socket.io');
const { Room } = require('./lib/room');
const { LANGUAGES, LANGUAGE_IDS } = require('./words');
const C = require('./public/js/constants');

const RANDOM_NAMES = [
  'Chotu', 'Pappu', 'Bunty', 'Golu', 'Pinky', 'Babloo', 'Munna', 'Tinku', 'Sweety', 'Raju',
  'Doodler', 'Picasso', 'Sketchy', 'Scribbler', 'Inky', 'Crayon', 'Pencil', 'Brushy',
];

function sanitizeName(name) {
  const clean = String(name || '')
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, C.MAX_NAME_LENGTH);
  return clean || `${RANDOM_NAMES[Math.floor(Math.random() * RANDOM_NAMES.length)]}${Math.floor(Math.random() * 90 + 10)}`;
}

function sanitizeAvatar(avatar) {
  const limits = [C.AVATAR_COLORS.length, C.AVATAR_EYES, C.AVATAR_MOUTHS];
  const arr = Array.isArray(avatar) ? avatar : [];
  return limits.map((max, i) => {
    const n = Number.parseInt(arr[i], 10);
    return Number.isFinite(n) && n >= 0 && n < max ? n : Math.floor(Math.random() * max);
  });
}

function createGameServer() {
  const app = express();
  const server = http.createServer(app);
  const io = new Server(server, { maxHttpBufferSize: 1e6 });
  const rooms = new Map();

  app.use(express.static(path.join(__dirname, 'public')));
  app.get('/api/languages', (req, res) => res.json(LANGUAGES));

  function createRoom(isPrivate, language) {
    let id;
    do {
      id = crypto.randomBytes(6).toString('base64url').replace(/[-_]/g, 'x').slice(0, 8);
    } while (rooms.has(id));
    const room = new Room(io, id, { isPrivate, language });
    room.onEmpty = () => rooms.delete(id);
    rooms.set(id, room);
    return room;
  }

  function findPublicRoom(language) {
    const lang = LANGUAGE_IDS.includes(language) ? language : 'english';
    const candidates = [...rooms.values()].filter(
      (r) => !r.isPrivate && r.settings.language === lang && !r.isFull() && r.state !== 'gameEnd',
    );
    candidates.sort((a, b) => b.players.length - a.players.length);
    return candidates[0] || createRoom(false, lang);
  }

  io.on('connection', (socket) => {
    const room = () => socket.data.room;

    socket.on('join', (data, ack) => {
      const reply = typeof ack === 'function' ? ack : () => {};
      if (room()) return reply({ error: 'You are already in a room.' });
      const payload = data && typeof data === 'object' ? data : {};
      let target;
      if (payload.roomId) {
        target = rooms.get(String(payload.roomId));
        if (!target) return reply({ error: 'Room not found! The invite link may have expired.' });
        if (target.isFull()) return reply({ error: 'This room is full!' });
      } else if (payload.create) {
        target = createRoom(true, payload.language);
      } else {
        target = findPublicRoom(payload.language);
      }
      socket.data.room = target;
      target.addPlayer(socket, { name: sanitizeName(payload.name), avatar: sanitizeAvatar(payload.avatar) });
      return reply({ ok: true, roomId: target.id });
    });

    socket.on('leave', () => {
      const r = room();
      if (!r) return;
      socket.data.room = null;
      r.removePlayer(socket.id);
    });

    socket.on('settings', (patch) => room()?.updateSettings(socket.id, patch));
    socket.on('start', () => room()?.requestStart(socket.id));
    socket.on('choose', (index) => room()?.chooseWord(socket.id, index));
    socket.on('draw', (ops) => room()?.handleDraw(socket.id, ops));
    socket.on('undo', () => room()?.handleUndo(socket.id));
    socket.on('clear', () => room()?.handleClear(socket.id));
    socket.on('chat', (text) => room()?.handleChat(socket.id, text));
    socket.on('rate', (kind) => room()?.rate(socket.id, kind));
    socket.on('votekick', (targetId) => room()?.voteKick(socket.id, String(targetId)));
    socket.on('kick', (targetId) => room()?.ownerKick(socket.id, String(targetId)));

    socket.on('disconnect', () => {
      const r = room();
      socket.data.room = null;
      if (r) r.removePlayer(socket.id);
    });
  });

  return { app, server, io, rooms };
}

if (require.main === module) {
  const PORT = Number(process.env.PORT) || 3000;
  const { server } = createGameServer();
  server.listen(PORT, () => {
    console.log(`Scribble server running at http://localhost:${PORT}`);
  });
}

module.exports = { createGameServer, sanitizeName, sanitizeAvatar };
