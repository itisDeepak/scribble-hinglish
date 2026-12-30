'use strict';

const { LANGUAGE_IDS, getWordList } = require('../words');
const { isCorrect, isClose } = require('./guess');
const C = require('../public/js/constants');

const CHOOSE_TIME = 15;
const ROUND_START_DELAY = 2500;
const TURN_END_DELAY = 5000;
const GAME_END_DELAY = 10000;
const PUBLIC_START_DELAY = 3000;
const MAX_HISTORY_OPS = 30000;
const MIN_CUSTOM_ONLY_WORDS = 10;

const DEFAULT_SETTINGS = {
  maxPlayers: 8,
  language: 'english',
  drawTime: 80,
  rounds: 3,
  wordCount: 3,
  hints: 2,
  customWords: [],
  customOnly: false,
};

function clampInt(value, [min, max], fallback) {
  const n = Number.parseInt(value, 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function clampNum(value, min, max) {
  const n = Number(value);
  if (!Number.isFinite(n)) return null;
  return Math.round(Math.min(max, Math.max(min, n)) * 10) / 10;
}

function parseCustomWords(input) {
  const raw = Array.isArray(input) ? input.join(',') : String(input || '');
  const seen = new Set();
  const out = [];
  for (const part of raw.split(',')) {
    const word = part.trim().replace(/\s+/g, ' ');
    if (!word || word.length > 32 || !/[\p{L}\p{N}]/u.test(word.split('|')[0])) continue;
    const key = word.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(word);
    if (out.length >= 1000) break;
  }
  return out;
}

function displayWord(entry) {
  return entry.split('|')[0].trim();
}

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function sanitizeOp(op) {
  if (!op || typeof op !== 'object') return null;
  const s = clampInt(op.s, [0, 1e9], null);
  const c = clampInt(op.c, [0, C.PALETTE.length - 1], null);
  if (s === null || c === null) return null;
  const W = C.CANVAS_WIDTH;
  const H = C.CANVAS_HEIGHT;
  if (op.t === 'l') {
    const w = clampInt(op.w, [1, 64], null);
    const x0 = clampNum(op.x0, 0, W);
    const y0 = clampNum(op.y0, 0, H);
    const x1 = clampNum(op.x1, 0, W);
    const y1 = clampNum(op.y1, 0, H);
    if ([w, x0, y0, x1, y1].includes(null)) return null;
    return { t: 'l', s, c, w, x0, y0, x1, y1 };
  }
  if (op.t === 'f') {
    const x = clampNum(op.x, 0, W - 1);
    const y = clampNum(op.y, 0, H - 1);
    if (x === null || y === null) return null;
    return { t: 'f', s, c, x: Math.floor(x), y: Math.floor(y) };
  }
  return null;
}

class Room {
  constructor(io, id, { isPrivate, language }) {
    this.io = io;
    this.id = id;
    this.isPrivate = Boolean(isPrivate);
    this.settings = {
      ...DEFAULT_SETTINGS,
      customWords: [],
      language: LANGUAGE_IDS.includes(language) ? language : DEFAULT_SETTINGS.language,
    };
    this.players = [];
    this.ownerId = null;
    this.state = 'lobby'; // lobby | roundStart | choosing | drawing | turnEnd | gameEnd
    this.round = 0;
    this.drawerId = null;
    this.drawnThisRound = new Set();
    this.word = null;
    this.answers = [];
    this.choices = [];
    this.revealed = new Set();
    this.hintThresholds = [];
    this.timeLeft = 0;
    this.ticker = null;
    this.phaseTimeout = null;
    this.history = [];
    this.usedWords = new Set();
    this.turnGains = new Map();
    this.guessCount = 0;
    this.kickVotes = new Map();
    this.ratings = new Map();
    this.overlay = null;
    this.onEmpty = null;
    this.destroyed = false;
  }

  // ---------- helpers ----------

  emit(event, data) {
    this.io.to(this.id).emit(event, data);
  }

  getPlayer(id) {
    return this.players.find((p) => p.id === id);
  }

  isFull() {
    return this.players.length >= this.settings.maxPlayers;
  }

  inGame() {
    return ['roundStart', 'choosing', 'drawing', 'turnEnd', 'gameEnd'].includes(this.state);
  }

  clearTimers() {
    clearInterval(this.ticker);
    clearTimeout(this.phaseTimeout);
    this.ticker = null;
    this.phaseTimeout = null;
  }

  later(fn, ms) {
    clearTimeout(this.phaseTimeout);
    this.phaseTimeout = setTimeout(() => {
      this.phaseTimeout = null;
      if (!this.destroyed) fn();
    }, ms);
  }

  startTicker(onTick, onZero) {
    clearInterval(this.ticker);
    this.ticker = setInterval(() => {
      if (this.destroyed) return;
      this.timeLeft = Math.max(0, this.timeLeft - 1);
      this.emit('timer', { timeLeft: this.timeLeft });
      if (onTick) onTick();
      if (this.timeLeft <= 0) {
        clearInterval(this.ticker);
        this.ticker = null;
        onZero();
      }
    }, 1000);
  }

  publicPlayer(p) {
    return { id: p.id, name: p.name, avatar: p.avatar, score: p.score, guessed: p.guessed };
  }

  playersPayload() {
    return {
      players: this.players.map((p) => this.publicPlayer(p)),
      ownerId: this.ownerId,
      drawerId: this.drawerId,
    };
  }

  broadcastPlayers() {
    this.emit('players', this.playersPayload());
  }

  settingsPayload() {
    return { ...this.settings, customWords: this.settings.customWords.join(', ') };
  }

  maskedHint() {
    if (!this.word) return null;
    return [...this.word]
      .map((ch, i) => (!/[\p{L}\p{N}]/u.test(ch) || this.revealed.has(i) ? ch : '_'))
      .join('');
  }

  snapshot(forId, { includeHistory = false } = {}) {
    const me = this.getPlayer(forId);
    const knowsWord = forId === this.drawerId || Boolean(me && me.guessed);
    return {
      roomId: this.id,
      isPrivate: this.isPrivate,
      settings: this.settingsPayload(),
      ...this.playersPayload(),
      state: this.state,
      round: this.round,
      timeLeft: this.timeLeft,
      hint: this.state === 'drawing' ? this.maskedHint() : null,
      word: this.state === 'drawing' && knowsWord ? this.word : null,
      choices:
        this.state === 'choosing' && forId === this.drawerId ? this.choices.map(displayWord) : null,
      overlay: this.overlay,
      rated: this.ratings.has(forId),
      history: includeHistory && this.state === 'drawing' ? this.history : null,
    };
  }

  sendUpdate() {
    for (const p of this.players) p.socket.emit('room:update', this.snapshot(p.id));
  }

  chat(type, text, extra = {}) {
    this.emit('chat', { type, text, ...extra });
  }

  // ---------- membership ----------

  addPlayer(socket, { name, avatar }) {
    const player = { id: socket.id, socket, name, avatar, score: 0, guessed: false, lastChat: 0 };
    this.players.push(player);
    if (this.isPrivate && !this.ownerId) this.ownerId = player.id;
    socket.join(this.id);
    socket.emit('room:joined', this.snapshot(player.id, { includeHistory: true }));
    this.chat('join', `${name} joined the room!`);
    this.broadcastPlayers();
    if (!this.isPrivate) this.maybeAutoStart();
    return player;
  }

  removePlayer(id, reason = 'left') {
    const idx = this.players.findIndex((p) => p.id === id);
    if (idx < 0) return;
    const [player] = this.players.splice(idx, 1);
    player.socket.leave(this.id);
    this.kickVotes.delete(id);
    for (const votes of this.kickVotes.values()) votes.delete(id);
    this.chat('leave', reason === 'kicked' ? `${player.name} was kicked!` : `${player.name} left the room!`);

    if (this.players.length === 0) {
      this.destroy();
      return;
    }
    if (this.ownerId === id) {
      this.ownerId = this.isPrivate ? this.players[0].id : null;
      if (this.ownerId) this.chat('info', `${this.players[0].name} is now the room owner!`);
      if (this.state === 'lobby') this.sendUpdate();
    }

    if (this.inGame() && this.players.length < 2) {
      this.resetToLobby();
      this.chat('info', 'Not enough players to continue the game.');
      this.sendUpdate();
    } else if (id === this.drawerId && (this.state === 'choosing' || this.state === 'drawing')) {
      this.endTurn('drawer_left');
    } else if (this.state === 'drawing') {
      this.checkAllGuessed();
    }
    this.broadcastPlayers();
  }

  destroy() {
    this.clearTimers();
    this.destroyed = true;
    if (this.onEmpty) this.onEmpty(this);
  }

  // ---------- lobby ----------

  updateSettings(playerId, patch) {
    if (!this.isPrivate || playerId !== this.ownerId || this.state !== 'lobby' || !patch) return;
    const L = C.SETTING_LIMITS;
    const s = this.settings;
    if ('maxPlayers' in patch) s.maxPlayers = clampInt(patch.maxPlayers, L.maxPlayers, s.maxPlayers);
    if ('drawTime' in patch) s.drawTime = clampInt(patch.drawTime, L.drawTime, s.drawTime);
    if ('rounds' in patch) s.rounds = clampInt(patch.rounds, L.rounds, s.rounds);
    if ('wordCount' in patch) s.wordCount = clampInt(patch.wordCount, L.wordCount, s.wordCount);
    if ('hints' in patch) s.hints = clampInt(patch.hints, L.hints, s.hints);
    if ('language' in patch && LANGUAGE_IDS.includes(patch.language)) s.language = patch.language;
    if ('customWords' in patch) s.customWords = parseCustomWords(patch.customWords);
    if ('customOnly' in patch) s.customOnly = Boolean(patch.customOnly);
    this.emit('settings', this.settingsPayload());
  }

  requestStart(playerId) {
    const owner = this.getPlayer(playerId);
    if (!owner || !this.isPrivate || playerId !== this.ownerId || this.state !== 'lobby') return;
    if (this.players.length < 2) {
      owner.socket.emit('chat', { type: 'error', text: 'You need at least 2 players to start the game!' });
      return;
    }
    if (this.settings.customOnly && this.settings.customWords.length < MIN_CUSTOM_ONLY_WORDS) {
      owner.socket.emit('chat', {
        type: 'error',
        text: `Add at least ${MIN_CUSTOM_ONLY_WORDS} custom words to use custom words only.`,
      });
      return;
    }
    this.startGame();
  }

  maybeAutoStart() {
    if (this.isPrivate || this.state !== 'lobby' || this.players.length < 2 || this.phaseTimeout) return;
    this.later(() => {
      if (this.state === 'lobby' && this.players.length >= 2) this.startGame();
    }, PUBLIC_START_DELAY);
  }

  resetToLobby() {
    this.clearTimers();
    this.state = 'lobby';
    this.round = 0;
    this.drawerId = null;
    this.word = null;
    this.answers = [];
    this.choices = [];
    this.overlay = null;
    this.history = [];
    this.timeLeft = 0;
    this.drawnThisRound.clear();
    for (const p of this.players) p.guessed = false;
    this.emit('draw:clear');
  }

  // ---------- game flow ----------

  startGame() {
    this.clearTimers();
    for (const p of this.players) {
      p.score = 0;
      p.guessed = false;
    }
    this.round = 0;
    this.drawnThisRound.clear();
    this.usedWords.clear();
    this.chat('info', 'The game has started!');
    this.nextTurn();
  }

  nextTurn() {
    this.clearTimers();
    this.word = null;
    this.answers = [];
    this.drawerId = null;
    this.history = [];
    this.overlay = null;
    this.ratings.clear();
    for (const p of this.players) p.guessed = false;

    const pending = this.players.some((p) => !this.drawnThisRound.has(p.id));
    if (this.round > 0 && pending) {
      this.startChoosing();
      return;
    }
    if (this.round >= this.settings.rounds) {
      this.endGame();
      return;
    }
    this.round += 1;
    this.drawnThisRound.clear();
    this.state = 'roundStart';
    this.overlay = { round: this.round };
    this.emit('draw:clear');
    this.sendUpdate();
    this.broadcastPlayers();
    this.later(() => this.startChoosing(), ROUND_START_DELAY);
  }

  pickChoices() {
    const count = this.settings.wordCount;
    const custom = this.settings.customWords;
    const base = this.settings.customOnly && custom.length ? [] : getWordList(this.settings.language);
    const picks = [];
    const taken = new Set();
    const fresh = (list) => shuffle(list).filter((w) => !this.usedWords.has(w.toLowerCase()) && !taken.has(w));

    let customPool = fresh(custom);
    let basePool = fresh(base);
    if (customPool.length + basePool.length < count) {
      this.usedWords.clear();
      customPool = fresh(custom);
      basePool = fresh(base);
    }
    while (picks.length < count && (customPool.length || basePool.length)) {
      const useCustom = customPool.length && (!basePool.length || Math.random() < 0.5);
      const word = (useCustom ? customPool : basePool).pop();
      if (taken.has(word)) continue;
      taken.add(word);
      picks.push(word);
    }
    return picks;
  }

  startChoosing() {
    this.clearTimers();
    const drawer = this.players.find((p) => !this.drawnThisRound.has(p.id));
    if (!drawer) {
      this.nextTurn();
      return;
    }
    this.drawnThisRound.add(drawer.id);
    this.drawerId = drawer.id;
    this.choices = this.pickChoices();
    this.state = 'choosing';
    this.timeLeft = CHOOSE_TIME;
    this.overlay = null;
    this.history = [];
    this.emit('draw:clear');
    this.sendUpdate();
    this.broadcastPlayers();
    this.startTicker(null, () => this.chooseWord(this.drawerId, Math.floor(Math.random() * this.choices.length)));
  }

  chooseWord(playerId, index) {
    if (this.state !== 'choosing' || playerId !== this.drawerId || !this.choices.length) return;
    const entry = this.choices[clampInt(index, [0, this.choices.length - 1], 0)];
    const answers = entry.split('|').map((s) => s.trim()).filter(Boolean);
    this.clearTimers();
    this.usedWords.add(entry.toLowerCase());
    this.word = answers[0];
    this.answers = answers;
    this.state = 'drawing';
    this.timeLeft = this.settings.drawTime;
    this.revealed = new Set();
    this.history = [];
    this.guessCount = 0;
    this.turnGains = new Map();
    this.ratings.clear();

    const letters = [...this.word].filter((ch) => /[\p{L}\p{N}]/u.test(ch)).length;
    const hints = Math.min(this.settings.hints, Math.max(0, Math.ceil(letters / 2) - 1));
    this.hintThresholds = [];
    for (let i = 1; i <= hints; i++) {
      this.hintThresholds.push(Math.floor(this.settings.drawTime * (1 - i / (hints + 1))));
    }

    const drawer = this.getPlayer(this.drawerId);
    this.chat('drawing', `${drawer.name} is drawing now!`);
    this.sendUpdate();
    this.startTicker(
      () => {
        while (this.hintThresholds.length && this.timeLeft <= this.hintThresholds[0]) {
          this.hintThresholds.shift();
          this.revealHint();
        }
      },
      () => this.endTurn('time'),
    );
  }

  revealHint() {
    const hidden = [...this.word]
      .map((ch, i) => (/[\p{L}\p{N}]/u.test(ch) && !this.revealed.has(i) ? i : -1))
      .filter((i) => i >= 0);
    if (hidden.length <= 1) return;
    this.revealed.add(hidden[Math.floor(Math.random() * hidden.length)]);
    this.emit('hint', { hint: this.maskedHint() });
  }

  handleChat(playerId, rawText) {
    const player = this.getPlayer(playerId);
    if (!player) return;
    const text = String(rawText || '').replace(/\s+/g, ' ').trim().slice(0, C.MAX_CHAT_LENGTH);
    if (!text) return;
    const now = Date.now();
    if (now - player.lastChat < 250) return;
    player.lastChat = now;

    if (this.state === 'drawing') {
      if (player.id === this.drawerId || player.guessed) {
        for (const p of this.players) {
          if (p.id === this.drawerId || p.guessed) {
            p.socket.emit('chat', { type: 'guessed-chat', name: player.name, id: player.id, text });
          }
        }
        return;
      }
      if (isCorrect(text, this.answers, this.settings.language)) {
        this.correctGuess(player);
        return;
      }
      if (isClose(text, this.answers, this.settings.language)) {
        player.socket.emit('chat', { type: 'close', text: `'${text}' is close!` });
      }
    }
    this.chat('msg', text, { name: player.name, id: player.id });
  }

  correctGuess(player) {
    player.guessed = true;
    const fraction = this.timeLeft / this.settings.drawTime;
    const gain = Math.max(50, Math.round(100 + 400 * fraction) - this.guessCount * 20);
    this.guessCount += 1;
    player.score += gain;
    this.turnGains.set(player.id, gain);

    const drawer = this.getPlayer(this.drawerId);
    if (drawer) {
      const guessers = Math.max(1, this.players.length - 1);
      const drawerGain = Math.round(gain / guessers);
      drawer.score += drawerGain;
      this.turnGains.set(drawer.id, (this.turnGains.get(drawer.id) || 0) + drawerGain);
    }

    this.chat('correct', `${player.name} guessed the word!`);
    player.socket.emit('word:reveal', { word: this.word });
    this.emit('guessed', { id: player.id });
    this.broadcastPlayers();
    this.checkAllGuessed();
  }

  checkAllGuessed() {
    if (this.state !== 'drawing') return;
    const guessers = this.players.filter((p) => p.id !== this.drawerId);
    if (guessers.length && guessers.every((p) => p.guessed)) this.endTurn('all_guessed');
  }

  endTurn(reason) {
    if (this.state !== 'choosing' && this.state !== 'drawing') return;
    this.clearTimers();
    const word = this.state === 'drawing' ? this.word : null;
    this.state = 'turnEnd';
    this.timeLeft = 0;
    this.overlay = {
      word,
      reason,
      gains: this.players
        .map((p) => ({ id: p.id, name: p.name, gain: this.turnGains.get(p.id) || 0 }))
        .sort((a, b) => b.gain - a.gain),
    };
    this.turnGains = new Map();
    if (word) this.chat('word', `The word was '${word}'`);
    this.sendUpdate();
    this.later(() => this.nextTurn(), word ? TURN_END_DELAY : 2000);
  }

  endGame() {
    this.clearTimers();
    this.state = 'gameEnd';
    this.drawerId = null;
    this.word = null;
    const sorted = this.players.slice().sort((a, b) => b.score - a.score);
    let rank = 0;
    let lastScore = null;
    const ranking = sorted.map((p, i) => {
      if (p.score !== lastScore) {
        rank = i + 1;
        lastScore = p.score;
      }
      return { ...this.publicPlayer(p), rank };
    });
    this.overlay = { ranking };
    this.emit('draw:clear');
    this.sendUpdate();
    this.broadcastPlayers();
    this.later(() => {
      this.resetToLobby();
      this.sendUpdate();
      this.broadcastPlayers();
      this.maybeAutoStart();
    }, GAME_END_DELAY);
  }

  // ---------- drawing ----------

  canDraw(playerId) {
    return this.state === 'drawing' && playerId === this.drawerId;
  }

  handleDraw(playerId, ops) {
    if (!this.canDraw(playerId) || !Array.isArray(ops)) return;
    const clean = [];
    for (const op of ops.slice(0, 500)) {
      const c = sanitizeOp(op);
      if (c) clean.push(c);
    }
    if (!clean.length || this.history.length + clean.length > MAX_HISTORY_OPS) return;
    this.history.push(...clean);
    this.getPlayer(playerId).socket.to(this.id).emit('draw', clean);
  }

  handleUndo(playerId) {
    if (!this.canDraw(playerId) || !this.history.length) return;
    const strokeId = this.history[this.history.length - 1].s;
    while (this.history.length && this.history[this.history.length - 1].s === strokeId) this.history.pop();
    this.getPlayer(playerId).socket.to(this.id).emit('draw:undo');
  }

  handleClear(playerId) {
    if (!this.canDraw(playerId)) return;
    this.history = [];
    this.getPlayer(playerId).socket.to(this.id).emit('draw:clear');
  }

  // ---------- social ----------

  rate(playerId, kind) {
    const player = this.getPlayer(playerId);
    if (!player || this.state !== 'drawing' || playerId === this.drawerId || this.ratings.has(playerId)) return;
    if (kind !== 'like' && kind !== 'dislike') return;
    this.ratings.set(playerId, kind);
    this.chat(kind, `${player.name} ${kind === 'like' ? 'liked' : 'disliked'} the drawing!`);
  }

  voteKick(voterId, targetId) {
    const voter = this.getPlayer(voterId);
    const target = this.getPlayer(targetId);
    if (!voter || !target || voterId === targetId) return;
    if (!this.kickVotes.has(targetId)) this.kickVotes.set(targetId, new Set());
    const votes = this.kickVotes.get(targetId);
    if (votes.has(voterId)) return;
    votes.add(voterId);
    const needed = Math.floor(this.players.length / 2) + 1;
    this.chat('vote', `${voter.name} is voting to kick ${target.name} (${votes.size}/${needed})`);
    if (votes.size >= needed) this.kick(target);
  }

  ownerKick(ownerId, targetId) {
    if (!this.isPrivate || ownerId !== this.ownerId || ownerId === targetId) return;
    const target = this.getPlayer(targetId);
    if (target) this.kick(target);
  }

  kick(target) {
    target.socket.emit('kicked');
    target.socket.data.room = null;
    this.removePlayer(target.id, 'kicked');
  }
}

module.exports = { Room, parseCustomWords, sanitizeOp, DEFAULT_SETTINGS, CHOOSE_TIME };
