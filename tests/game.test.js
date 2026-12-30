'use strict';

const test = require('node:test');
const assert = require('node:assert');
const { io: connect } = require('socket.io-client');
const { createGameServer } = require('../server');
const hinglish = require('../words/hinglish');

function waitFor(socket, event, predicate = () => true, timeout = 8000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      socket.off(event, handler);
      reject(new Error(`Timed out waiting for ${event}`));
    }, timeout);
    function handler(data) {
      if (!predicate(data)) return;
      clearTimeout(timer);
      socket.off(event, handler);
      resolve(data);
    }
    socket.on(event, handler);
  });
}

function emitAck(socket, event, data) {
  return new Promise((resolve) => socket.emit(event, data, resolve));
}

test('a private Hinglish game plays a full turn end to end', async () => {
  const { server, io } = createGameServer();
  await new Promise((resolve) => server.listen(0, resolve));
  const url = `http://localhost:${server.address().port}`;
  const host = connect(url, { transports: ['websocket'] });
  const guest = connect(url, { transports: ['websocket'] });

  try {
    await Promise.all([waitFor(host, 'connect'), waitFor(guest, 'connect')]);

    const hostJoined = waitFor(host, 'room:joined');
    const created = await emitAck(host, 'join', { create: true, name: 'Host', avatar: [1, 2, 3] });
    assert.ok(created.ok);
    const hostSnap = await hostJoined;
    assert.strictEqual(hostSnap.ownerId, host.id);
    assert.strictEqual(hostSnap.state, 'lobby');

    const guestJoined = waitFor(guest, 'room:joined');
    const joined = await emitAck(guest, 'join', { roomId: created.roomId, name: '<b>Guest</b>' });
    assert.ok(joined.ok);
    await guestJoined;

    // Non-owners cannot change settings; the owner can switch to Hinglish.
    guest.emit('settings', { language: 'english', rounds: 9 });
    host.emit('settings', { language: 'hinglish', rounds: 2, wordCount: 3, drawTime: 60 });
    const settings = await waitFor(guest, 'settings', (s) => s.language === 'hinglish');
    assert.strictEqual(settings.rounds, 2);

    const choosing = waitFor(host, 'room:update', (s) => s.state === 'choosing');
    host.emit('start');
    const choose = await choosing;
    assert.strictEqual(choose.drawerId, host.id);
    assert.strictEqual(choose.choices.length, 3);
    const hinglishWords = new Set(hinglish);
    for (const w of choose.choices) assert.ok(hinglishWords.has(w), `${w} should be a Hinglish word`);

    const hostDrawing = waitFor(host, 'room:update', (s) => s.state === 'drawing');
    const guestDrawing = waitFor(guest, 'room:update', (s) => s.state === 'drawing');
    host.emit('choose', 0);
    const drawSnap = await hostDrawing;
    const guestSnap = await guestDrawing;
    assert.strictEqual(drawSnap.word, choose.choices[0]);
    assert.strictEqual(guestSnap.word, null, 'guessers must not receive the word');
    assert.strictEqual(guestSnap.hint.replace(/[^_]/g, '').length > 0, true);

    // Strokes are relayed to the guesser; malformed ops are dropped.
    const drawn = waitFor(guest, 'draw');
    host.emit('draw', [
      { t: 'l', s: 1, c: 13, w: 10, x0: 10, y0: 10, x1: 50, y1: 50 },
      { t: 'evil', s: 1 },
    ]);
    const ops = await drawn;
    assert.strictEqual(ops.length, 1);

    // The guesser cannot draw.
    guest.emit('draw', [{ t: 'l', s: 1, c: 2, w: 10, x0: 0, y0: 0, x1: 1, y1: 1 }]);

    // A guess that is one letter off is only "close" and does not score.
    const close = waitFor(guest, 'chat', (m) => m.type === 'close');
    guest.emit('chat', `${drawSnap.word}x`);
    await close;
    await new Promise((resolve) => setTimeout(resolve, 300));

    const revealed = waitFor(guest, 'word:reveal');
    const turnEnd = waitFor(host, 'room:update', (s) => s.state === 'turnEnd');
    guest.emit('chat', drawSnap.word.toUpperCase());
    assert.strictEqual((await revealed).word, drawSnap.word);
    const end = await turnEnd;
    assert.strictEqual(end.overlay.reason, 'all_guessed');
    assert.strictEqual(end.overlay.word, drawSnap.word);
    const guestPlayer = end.players.find((p) => p.id === guest.id);
    const hostPlayer = end.players.find((p) => p.id === host.id);
    assert.ok(hostPlayer.score > 0, 'the drawer earns points when someone guesses');
    assert.ok(
      guestPlayer.score > hostPlayer.score * 2,
      `guesser (${guestPlayer.score}) should earn far more than drawer (${hostPlayer.score})`,
    );
    assert.strictEqual(guestPlayer.name, '<b>Guest</b>');
  } finally {
    host.disconnect();
    guest.disconnect();
    io.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test('public matchmaking groups players by language and auto-starts', async () => {
  const { server, io } = createGameServer();
  await new Promise((resolve) => server.listen(0, resolve));
  const url = `http://localhost:${server.address().port}`;
  const [a, b, c] = [0, 1, 2].map(() => connect(url, { transports: ['websocket'] }));
  try {
    await Promise.all([a, b, c].map((s) => waitFor(s, 'connect')));
    const ra = await emitAck(a, 'join', { language: 'hinglish', name: 'A' });
    const rb = await emitAck(b, 'join', { language: 'hinglish', name: 'B' });
    const rc = await emitAck(c, 'join', { language: 'english', name: 'C' });
    assert.strictEqual(ra.roomId, rb.roomId);
    assert.notStrictEqual(ra.roomId, rc.roomId);
    const started = await waitFor(a, 'room:update', (s) => s.state === 'roundStart');
    assert.strictEqual(started.settings.language, 'hinglish');
  } finally {
    [a, b, c].forEach((s) => s.disconnect());
    io.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test('joining an unknown room returns an error', async () => {
  const { server, io } = createGameServer();
  await new Promise((resolve) => server.listen(0, resolve));
  const client = connect(`http://localhost:${server.address().port}`, { transports: ['websocket'] });
  try {
    await waitFor(client, 'connect');
    const res = await emitAck(client, 'join', { roomId: 'nope1234', name: 'X' });
    assert.match(res.error, /not found/i);
  } finally {
    client.disconnect();
    io.close();
    await new Promise((resolve) => server.close(resolve));
  }
});
