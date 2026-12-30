/* global io, GAME_CONSTANTS, Avatar, Sound, DrawingBoard */
(function () {
  const C = GAME_CONSTANTS;
  const $ = (id) => document.getElementById(id);

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  const LOGO_COLORS = ['#EF130B', '#FF7100', '#FFE400', '#00CC00', '#00B2FF', '#231FD3', '#A300BA', '#DF69A7'];
  const REASONS = {
    time: 'Time is up!',
    all_guessed: 'Everybody guessed the word!',
    drawer_left: 'The drawer left the game!',
  };

  const S = {
    myId: null,
    inRoom: false,
    roomId: null,
    isPrivate: false,
    settings: null,
    players: [],
    ownerId: null,
    drawerId: null,
    state: null,
    round: 0,
    timeLeft: 0,
    word: null,
    hint: null,
    choices: null,
    overlay: null,
    rated: false,
    overlayKey: null,
    tool: 'brush',
    color: 13,
    sizeIdx: 1,
    strokeId: 0,
    pending: [],
    drawing: false,
    last: null,
    muted: new Set(),
    languages: [
      { id: 'english', name: 'English' },
      { id: 'hinglish', name: 'Hinglish' },
    ],
  };

  // ------------------------------------------------------------------ profile
  const profile = (() => {
    try {
      const saved = JSON.parse(localStorage.getItem('profile') || '{}');
      return {
        name: typeof saved.name === 'string' ? saved.name : '',
        avatar: Array.isArray(saved.avatar) && saved.avatar.length === 3 ? saved.avatar : randomAvatar(),
        language: typeof saved.language === 'string' ? saved.language : 'english',
      };
    } catch (e) {
      return { name: '', avatar: randomAvatar(), language: 'english' };
    }
  })();

  function randomAvatar() {
    return [
      Math.floor(Math.random() * C.AVATAR_COLORS.length),
      Math.floor(Math.random() * C.AVATAR_EYES),
      Math.floor(Math.random() * C.AVATAR_MOUTHS),
    ];
  }

  function saveProfile() {
    localStorage.setItem('profile', JSON.stringify(profile));
  }

  // ------------------------------------------------------------------ helpers
  function me() {
    return S.players.find((p) => p.id === S.myId);
  }

  function amDrawer() {
    return S.myId && S.myId === S.drawerId;
  }

  function amOwner() {
    return S.myId && S.myId === S.ownerId;
  }

  function canDraw() {
    return S.inRoom && S.state === 'drawing' && amDrawer();
  }

  function inGame() {
    return ['roundStart', 'choosing', 'drawing', 'turnEnd', 'gameEnd'].includes(S.state);
  }

  function inviteLink() {
    return `${location.origin}/?${S.roomId}`;
  }

  let toastTimer = null;
  function toast(text) {
    const t = $('toast');
    t.textContent = text;
    t.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.add('hidden'), 2200);
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    const ta = el('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
    } finally {
      ta.remove();
    }
    return Promise.resolve();
  }

  function buildLogo(container) {
    container.innerHTML = '';
    [...'scribble'].forEach((ch, i) => {
      const span = el('span', null, ch);
      span.style.color = LOGO_COLORS[i % LOGO_COLORS.length];
      span.style.setProperty('--r', `${(i % 2 ? 1 : -1) * (2 + (i % 3))}deg`);
      span.style.setProperty('--d', `${i * 0.15}s`);
      container.appendChild(span);
    });
    const dot = el('span', 'dot', '.');
    dot.style.color = '#fff';
    container.appendChild(dot);
    ['i', 'n'].forEach((ch, i) => {
      const span = el('span', 'dot', ch);
      span.style.color = i ? '#00CC00' : '#FF7100';
      container.appendChild(span);
    });
    container.appendChild(el('span', 'tag', 'Hinglish!'));
  }

  // ------------------------------------------------------------------ socket
  const socket = io();
  socket.on('connect', () => {
    S.myId = socket.id;
  });

  socket.on('disconnect', () => {
    if (S.inRoom) leaveToHome('Connection to the server was lost. Please try again.');
  });

  socket.on('room:joined', (snap) => {
    S.inRoom = true;
    S.overlayKey = null;
    $('chat-messages').innerHTML = '';
    board.reset();
    showScreen('game');
    applySnapshot(snap);
    if (snap.history) board.applyAll(snap.history);
    if (snap.isPrivate) history.replaceState(null, '', `/?${snap.roomId}`);
    Sound.play('join');
  });

  socket.on('room:update', (snap) => applySnapshot(snap));

  socket.on('players', (data) => {
    S.players = data.players;
    S.ownerId = data.ownerId;
    S.drawerId = data.drawerId;
    renderPlayers();
    renderOverlay();
  });

  socket.on('settings', (settings) => {
    S.settings = settings;
    syncLobbyValues();
    renderBar();
  });

  socket.on('chat', addChat);

  socket.on('timer', ({ timeLeft }) => {
    S.timeLeft = timeLeft;
    renderTimer();
    if (S.state === 'drawing' && timeLeft > 0 && timeLeft <= 10) Sound.play('tick');
  });

  socket.on('hint', ({ hint }) => {
    if (S.word) return;
    S.hint = hint;
    renderBar();
  });

  socket.on('word:reveal', ({ word }) => {
    S.word = word;
    renderBar();
    renderChatInput();
  });

  socket.on('guessed', () => Sound.play('correct'));
  socket.on('draw', (ops) => board.applyAll(ops));
  socket.on('draw:undo', () => board.undo());
  socket.on('draw:clear', () => board.reset());
  socket.on('kicked', () => leaveToHome('You have been kicked from the room!'));

  function applySnapshot(snap) {
    const prevState = S.state;
    Object.assign(S, {
      roomId: snap.roomId,
      isPrivate: snap.isPrivate,
      settings: snap.settings,
      players: snap.players,
      ownerId: snap.ownerId,
      drawerId: snap.drawerId,
      state: snap.state,
      round: snap.round,
      timeLeft: snap.timeLeft,
      word: snap.word,
      hint: snap.hint,
      choices: snap.choices,
      overlay: snap.overlay,
      rated: snap.rated,
    });
    if (prevState !== S.state) onStateChange();
    renderAll();
  }

  function onStateChange() {
    S.drawing = false;
    S.pending = [];
    if (S.state === 'roundStart') Sound.play('roundStart');
    if (S.state === 'turnEnd' || S.state === 'gameEnd') Sound.play('turnEnd');
    if (S.state === 'choosing' && amDrawer()) Sound.play('choose');
    if (S.state === 'drawing') S.strokeId = 0;
  }

  // ------------------------------------------------------------------ screens
  function showScreen(name) {
    $('home').classList.toggle('hidden', name !== 'home');
    $('game').classList.toggle('hidden', name !== 'game');
    if (name === 'game') setTimeout(() => $('chat-input').focus(), 50);
  }

  function leaveToHome(message) {
    S.inRoom = false;
    S.state = null;
    S.overlayKey = null;
    S.players = [];
    closeModal();
    board.reset();
    showScreen('home');
    $('home-error').textContent = message || '';
    history.replaceState(null, '', '/');
    inviteId = null;
    setJoining(false);
  }

  // ------------------------------------------------------------------ home
  let inviteId = (() => {
    const q = location.search.replace(/^\?/, '');
    return /^[A-Za-z0-9]{4,16}$/.test(q) ? q : null;
  })();
  let joining = false;

  function setJoining(value) {
    joining = value;
    $('play-btn').disabled = value;
    $('create-btn').disabled = value;
  }

  function renderPreview() {
    Avatar.drawAvatar($('avatar-preview'), profile.avatar);
  }

  function buildParade() {
    const parade = $('parade');
    parade.innerHTML = '';
    for (let i = 0; i < 8; i++) {
      const c = Avatar.createAvatarCanvas(randomAvatar(), 56);
      c.style.animationDelay = `${i * 0.2}s`;
      parade.appendChild(c);
    }
  }

  function populateLanguages() {
    const select = $('lang-select');
    select.innerHTML = '';
    for (const lang of S.languages) {
      const opt = el('option', null, lang.name);
      opt.value = lang.id;
      select.appendChild(opt);
    }
    select.value = S.languages.some((l) => l.id === profile.language) ? profile.language : 'english';
  }

  function join(payload) {
    if (joining) return;
    profile.name = $('name-input').value.trim();
    profile.language = $('lang-select').value;
    saveProfile();
    $('home-error').textContent = '';
    setJoining(true);
    const send = () =>
      socket.emit('join', { ...payload, name: profile.name, avatar: profile.avatar, language: profile.language }, (res) => {
        if (!res || res.error) {
          setJoining(false);
          $('home-error').textContent = (res && res.error) || 'Could not join the room.';
          if (payload.roomId) {
            inviteId = null;
            history.replaceState(null, '', '/');
          }
        }
      });
    if (socket.connected) send();
    else socket.once('connect', send);
  }

  function initHome() {
    buildLogo($('home-logo'));
    buildLogo($('game-logo'));
    buildParade();
    populateLanguages();
    fetch('/api/languages')
      .then((r) => r.json())
      .then((langs) => {
        if (Array.isArray(langs) && langs.length) {
          S.languages = langs;
          populateLanguages();
        }
      })
      .catch(() => {});

    $('name-input').value = profile.name;
    renderPreview();

    document.querySelectorAll('.customizer .arrow').forEach((btn) => {
      btn.addEventListener('click', () => {
        const part = Number(btn.dataset.part);
        const dir = Number(btn.dataset.dir);
        const max = [C.AVATAR_COLORS.length, C.AVATAR_EYES, C.AVATAR_MOUTHS][part];
        profile.avatar[part] = (profile.avatar[part] + dir + max) % max;
        saveProfile();
        renderPreview();
      });
    });
    const randomize = () => {
      profile.avatar = randomAvatar();
      saveProfile();
      renderPreview();
    };
    $('randomize-btn').addEventListener('click', randomize);
    $('avatar-preview').addEventListener('click', randomize);

    $('name-input').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') $('play-btn').click();
    });
    $('lang-select').addEventListener('change', () => {
      profile.language = $('lang-select').value;
      saveProfile();
    });
    $('play-btn').addEventListener('click', () => join(inviteId ? { roomId: inviteId } : {}));
    $('create-btn').addEventListener('click', () => join({ create: true }));
  }

  // ------------------------------------------------------------------ render
  function renderAll() {
    renderPlayers();
    renderBar();
    renderOverlay();
    renderTools();
    renderChatInput();
  }

  function rankMap() {
    const sorted = S.players.slice().sort((a, b) => b.score - a.score);
    const ranks = new Map();
    let rank = 0;
    let last = null;
    sorted.forEach((p, i) => {
      if (p.score !== last) {
        rank = i + 1;
        last = p.score;
      }
      ranks.set(p.id, rank);
    });
    return ranks;
  }

  function renderPlayers() {
    const list = $('players');
    list.innerHTML = '';
    const ranks = rankMap();
    for (const p of S.players) {
      const row = el('div', `player${p.guessed ? ' guessed' : ''}`);
      row.appendChild(el('div', 'player-rank', `#${ranks.get(p.id)}`));
      const info = el('div', 'player-info');
      info.appendChild(el('div', `player-name${p.id === S.myId ? ' me' : ''}`, p.id === S.myId ? `${p.name} (You)` : p.name));
      info.appendChild(el('div', 'player-score', `${p.score} points`));
      row.appendChild(info);
      const av = el('div', 'player-avatar');
      av.appendChild(Avatar.createAvatarCanvas(p.avatar, 48));
      const badges = el('div', 'player-badges');
      if (p.id === S.ownerId) badges.appendChild(el('span', null, '👑')).title = 'Room owner';
      if (S.muted.has(p.id)) badges.appendChild(el('span', null, '🔇')).title = 'Muted';
      av.appendChild(badges);
      if (p.id === S.drawerId && (S.state === 'drawing' || S.state === 'choosing')) {
        av.appendChild(el('span', 'pencil', '✏️'));
      }
      row.appendChild(av);
      row.addEventListener('click', () => openPlayerModal(p.id));
      list.appendChild(row);
    }
  }

  function renderTimer() {
    $('timer').textContent = String(S.timeLeft || 0);
    document.querySelector('.clock').classList.toggle('urgent', S.state === 'drawing' && S.timeLeft <= 10);
  }

  function renderWord(text, masked) {
    const box = $('word-display');
    box.innerHTML = '';
    if (!text) return;
    for (const ch of text) {
      if (ch === ' ') box.appendChild(el('span', 'space'));
      else box.appendChild(el('span', 'letter', ch));
    }
    if (masked) {
      const lengths = text
        .split(' ')
        .filter(Boolean)
        .map((w) => w.length)
        .join(' ');
      box.appendChild(el('sup', null, lengths));
    }
  }

  function renderBar() {
    renderTimer();
    $('round-text').textContent =
      inGame() && S.settings ? `Round ${Math.max(1, S.round)} of ${S.settings.rounds}` : '';
    const label = $('word-label');
    if (S.state === 'drawing') {
      if (amDrawer()) {
        label.textContent = 'DRAW THIS';
        renderWord(S.word, false);
      } else if (S.word) {
        label.textContent = 'YOU GUESSED IT!';
        renderWord(S.word, false);
      } else {
        label.textContent = 'GUESS THIS';
        renderWord(S.hint, true);
      }
    } else {
      label.textContent = 'WAITING';
      renderWord(null);
    }
  }

  function showOverlay(key, builder) {
    const ov = $('overlay');
    ov.classList.remove('hidden');
    if (S.overlayKey === key) return;
    S.overlayKey = key;
    const content = $('overlay-content');
    content.innerHTML = '';
    builder(content);
  }

  function hideOverlay() {
    $('overlay').classList.add('hidden');
    S.overlayKey = null;
  }

  function renderOverlay() {
    if (!S.inRoom) return;
    switch (S.state) {
      case 'lobby':
        if (S.isPrivate) {
          showOverlay(`lobby-${amOwner()}`, buildLobby);
          syncLobbyValues();
        } else {
          const enough = S.players.length >= 2;
          showOverlay(`public-${enough}`, (c) => {
            c.appendChild(el('div', 'ov-title', enough ? 'Get ready!' : 'Waiting for players...'));
            c.appendChild(
              el('div', 'ov-sub', enough ? 'The game is starting soon!' : 'The game starts as soon as another player joins.'),
            );
          });
        }
        break;
      case 'roundStart':
        showOverlay(`round-${S.round}`, (c) => {
          c.appendChild(el('div', 'ov-title', `Round ${S.round}`));
        });
        break;
      case 'choosing':
        if (amDrawer()) {
          showOverlay(`choose-me-${S.round}-${(S.choices || []).join(',')}`, (c) => {
            c.appendChild(el('div', 'ov-title', 'Choose a word'));
            const wrap = el('div', 'choices');
            (S.choices || []).forEach((word, i) => {
              const b = el('button', 'choice', word);
              b.addEventListener('click', () => {
                wrap.querySelectorAll('button').forEach((x) => (x.disabled = true));
                socket.emit('choose', i);
              });
              wrap.appendChild(b);
            });
            c.appendChild(wrap);
          });
        } else {
          const drawer = S.players.find((p) => p.id === S.drawerId);
          showOverlay(`choose-${S.drawerId}-${S.round}`, (c) => {
            if (drawer) {
              const av = el('div', 'choosing-avatar');
              av.appendChild(Avatar.createAvatarCanvas(drawer.avatar, 96));
              c.appendChild(av);
            }
            c.appendChild(el('div', 'ov-sub', `${drawer ? drawer.name : 'Someone'} is choosing a word!`));
          });
        }
        break;
      case 'turnEnd':
        showOverlay(`turnEnd-${S.round}-${S.drawerId}`, buildTurnEnd);
        break;
      case 'gameEnd':
        showOverlay('gameEnd', buildGameEnd);
        break;
      default:
        hideOverlay();
    }
  }

  function buildTurnEnd(c) {
    const o = S.overlay || {};
    if (o.word) {
      const sub = el('div', 'ov-title');
      sub.append('The word was ');
      sub.appendChild(el('span', 'ov-word', `'${o.word}'`));
      c.appendChild(sub);
    }
    c.appendChild(el('div', 'ov-sub', REASONS[o.reason] || ''));
    if (o.word && Array.isArray(o.gains)) {
      const list = el('ul', 'gains');
      for (const g of o.gains) {
        const li = el('li');
        li.appendChild(el('span', null, g.name));
        li.appendChild(el('span', g.gain > 0 ? 'plus' : 'zero', g.gain > 0 ? `+${g.gain}` : '0'));
        list.appendChild(li);
      }
      c.appendChild(list);
    }
  }

  function buildGameEnd(c) {
    const ranking = (S.overlay && S.overlay.ranking) || [];
    c.appendChild(el('div', 'ov-title', 'Result'));
    const podium = el('div', 'podium');
    const top = ranking.slice(0, 3);
    const order = [top[1], top[0], top[2]].filter(Boolean);
    for (const p of order) {
      const place = Math.min(3, top.indexOf(p) + 1);
      const spot = el('div', `podium-spot r${place}`);
      spot.appendChild(Avatar.createAvatarCanvas(p.avatar, place === 1 ? 96 : 72, { crown: p.rank === 1 }));
      spot.appendChild(el('div', 'pname', p.name));
      spot.appendChild(el('div', 'pscore', `${p.score} points`));
      spot.appendChild(el('div', 'block', `#${p.rank}`));
      podium.appendChild(spot);
    }
    c.appendChild(podium);
    const rest = ranking.slice(3);
    if (rest.length) {
      const list = el('ul', 'rest-list');
      for (const p of rest) {
        const li = el('li');
        li.appendChild(el('span', null, `#${p.rank} ${p.name}`));
        li.appendChild(el('span', null, `${p.score} points`));
        list.appendChild(li);
      }
      c.appendChild(list);
    }
  }

  // ------------------------------------------------------------------ lobby settings
  const LOBBY_FIELDS = [
    { key: 'maxPlayers', label: 'Players', options: () => range(2, 20) },
    { key: 'language', label: 'Language', options: () => S.languages.map((l) => [l.id, l.name]) },
    { key: 'drawTime', label: 'Drawtime', options: () => C.DRAW_TIMES.map((t) => [t, `${t}`]) },
    { key: 'rounds', label: 'Rounds', options: () => range(2, 10) },
    { key: 'wordCount', label: 'Word Count', options: () => range(1, 5) },
    { key: 'hints', label: 'Hints', options: () => range(0, 5) },
  ];

  function range(a, b) {
    const out = [];
    for (let i = a; i <= b; i++) out.push([i, `${i}`]);
    return out;
  }

  let customWordsTimer = null;

  function buildLobby(c) {
    const owner = amOwner();
    const wrap = el('div', 'lobby');
    const grid = el('div', 'lobby-grid');
    for (const field of LOBBY_FIELDS) {
      const label = el('label', null, field.label);
      const select = el('select');
      select.dataset.key = field.key;
      select.disabled = !owner;
      for (const [value, text] of field.options()) {
        const opt = el('option', null, text);
        opt.value = String(value);
        select.appendChild(opt);
      }
      select.addEventListener('change', () => socket.emit('settings', { [field.key]: select.value }));
      label.appendChild(select);
      grid.appendChild(label);
    }
    wrap.appendChild(grid);

    const head = el('div', 'custom-head', 'Custom words');
    const onlyLabel = el('label', null, 'Use custom words only ');
    const only = el('input');
    only.type = 'checkbox';
    only.id = 'custom-only';
    only.disabled = !owner;
    only.addEventListener('change', () => socket.emit('settings', { customOnly: only.checked }));
    onlyLabel.appendChild(only);
    head.appendChild(onlyLabel);
    wrap.appendChild(head);

    const ta = el('textarea');
    ta.id = 'custom-words';
    ta.maxLength = 20000;
    ta.disabled = !owner;
    ta.placeholder =
      'Minimum of 10 words if "custom words only" is on. 1-32 characters per word, separated by a , (comma). ' +
      'Tip: add spelling variants with | like chai|chay';
    const sendWords = () => socket.emit('settings', { customWords: ta.value });
    ta.addEventListener('input', () => {
      clearTimeout(customWordsTimer);
      customWordsTimer = setTimeout(sendWords, 600);
    });
    ta.addEventListener('change', () => {
      clearTimeout(customWordsTimer);
      sendWords();
    });
    wrap.appendChild(ta);

    const actions = el('div', 'lobby-actions');
    const start = el('button', 'btn btn-play', 'Start!');
    start.disabled = !owner;
    start.addEventListener('click', () => socket.emit('start'));
    const invite = el('button', 'btn btn-private', '🔗 Invite');
    invite.addEventListener('click', () =>
      copyText(inviteLink()).then(() => toast('Copied room link to clipboard!')),
    );
    actions.appendChild(start);
    actions.appendChild(invite);
    wrap.appendChild(actions);
    wrap.appendChild(
      el(
        'div',
        'lobby-note',
        owner
          ? 'Invite your friends with the link, then press Start!'
          : 'Waiting for the room owner to start the game...',
      ),
    );
    c.appendChild(wrap);
  }

  function syncLobbyValues() {
    if (S.state !== 'lobby' || !S.isPrivate || !S.settings) return;
    document.querySelectorAll('.lobby select').forEach((select) => {
      const v = String(S.settings[select.dataset.key]);
      if (select.value !== v) select.value = v;
    });
    const only = $('custom-only');
    if (only) only.checked = Boolean(S.settings.customOnly);
    const ta = $('custom-words');
    if (ta && document.activeElement !== ta) ta.value = S.settings.customWords || '';
  }

  // ------------------------------------------------------------------ drawing
  const canvas = $('canvas');
  const wrap = $('canvas-wrap');
  const board = new DrawingBoard(canvas);
  const cursor = $('brush-cursor');

  function buildToolbar() {
    const palette = $('palette');
    C.PALETTE.forEach((color, i) => {
      const b = el('button');
      b.style.background = color;
      b.title = color;
      b.addEventListener('click', () => setColor(i));
      palette.appendChild(b);
    });
    const sizes = $('sizes');
    C.BRUSH_SIZES.forEach((size, i) => {
      const b = el('button', 'size');
      b.title = `Brush size ${i + 1}`;
      const dot = el('span');
      const d = Math.max(4, Math.min(34, size * 0.75));
      dot.style.width = `${d}px`;
      dot.style.height = `${d}px`;
      b.appendChild(dot);
      b.addEventListener('click', () => setSize(i));
      sizes.appendChild(b);
    });
    document.querySelectorAll('.tool[data-tool]').forEach((b) => b.addEventListener('click', () => setTool(b.dataset.tool)));
    $('undo-btn').addEventListener('click', undo);
    $('clear-btn').addEventListener('click', clearCanvas);
    setColor(S.color);
    setSize(S.sizeIdx);
    setTool(S.tool);
  }

  function setColor(i) {
    S.color = i;
    $('current-color').style.background = C.PALETTE[i];
    document.querySelectorAll('#sizes .size span').forEach((s) => {
      s.style.background = i === 0 ? '#ddd' : C.PALETTE[i];
    });
  }

  function setSize(i) {
    S.sizeIdx = i;
    document.querySelectorAll('#sizes .size').forEach((b, j) => b.classList.toggle('active', j === i));
  }

  function setTool(tool) {
    S.tool = tool;
    document.querySelectorAll('.tool[data-tool]').forEach((b) => b.classList.toggle('active', b.dataset.tool === tool));
    wrap.classList.toggle('tool-fill', tool === 'fill');
  }

  function renderTools() {
    const draw = canDraw();
    $('toolbar').classList.toggle('hidden', !draw);
    wrap.classList.toggle('can-draw', draw);
    if (!draw) cursor.classList.add('hidden');
    $('rate-bar').classList.toggle('hidden', !(S.state === 'drawing' && !amDrawer() && !S.rated));
  }

  function renderChatInput() {
    const input = $('chat-input');
    const knows = S.state === 'drawing' && (amDrawer() || Boolean(S.word));
    input.placeholder = knows ? 'Type your message here...' : 'Type your guess here...';
  }

  function toCanvas(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) * C.CANVAS_WIDTH) / rect.width,
      y: ((e.clientY - rect.top) * C.CANVAS_HEIGHT) / rect.height,
    };
  }

  const clampRound = (v, max) => Math.round(Math.min(max, Math.max(0, v)) * 10) / 10;

  function queue(op) {
    S.pending.push(op);
  }

  function flush() {
    while (S.pending.length) socket.emit('draw', S.pending.splice(0, 400));
  }
  setInterval(flush, 40);

  function segment(a, b) {
    const op = {
      t: 'l',
      s: S.strokeId,
      c: S.color,
      w: C.BRUSH_SIZES[S.sizeIdx],
      x0: clampRound(a.x, C.CANVAS_WIDTH),
      y0: clampRound(a.y, C.CANVAS_HEIGHT),
      x1: clampRound(b.x, C.CANVAS_WIDTH),
      y1: clampRound(b.y, C.CANVAS_HEIGHT),
    };
    board.apply(op);
    queue(op);
  }

  function updateCursor(e) {
    if (!canDraw() || S.tool !== 'brush') {
      cursor.classList.add('hidden');
      return;
    }
    const rect = wrap.getBoundingClientRect();
    const size = (C.BRUSH_SIZES[S.sizeIdx] * rect.width) / C.CANVAS_WIDTH;
    cursor.classList.remove('hidden');
    cursor.style.width = `${size}px`;
    cursor.style.height = `${size}px`;
    cursor.style.left = `${e.clientX - rect.left}px`;
    cursor.style.top = `${e.clientY - rect.top}px`;
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (!canDraw() || e.button > 0) return;
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    const p = toCanvas(e);
    S.strokeId += 1;
    if (S.tool === 'fill') {
      const op = {
        t: 'f',
        s: S.strokeId,
        c: S.color,
        x: Math.floor(Math.min(C.CANVAS_WIDTH - 1, Math.max(0, p.x))),
        y: Math.floor(Math.min(C.CANVAS_HEIGHT - 1, Math.max(0, p.y))),
      };
      board.apply(op);
      queue(op);
      return;
    }
    S.drawing = true;
    S.last = p;
    segment(p, p);
  });

  canvas.addEventListener('pointermove', (e) => {
    updateCursor(e);
    if (!S.drawing || !canDraw()) return;
    const events = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    for (const ev of events.length ? events : [e]) {
      const p = toCanvas(ev);
      if (Math.abs(p.x - S.last.x) + Math.abs(p.y - S.last.y) < 1) continue;
      segment(S.last, p);
      S.last = p;
    }
  });

  const endStroke = () => {
    S.drawing = false;
  };
  canvas.addEventListener('pointerup', endStroke);
  canvas.addEventListener('pointercancel', endStroke);
  canvas.addEventListener('pointerleave', () => cursor.classList.add('hidden'));
  canvas.addEventListener('contextmenu', (e) => {
    if (canDraw()) e.preventDefault();
  });

  function undo() {
    if (!canDraw()) return;
    flush();
    if (board.undo()) socket.emit('undo');
  }

  function clearCanvas() {
    if (!canDraw()) return;
    S.pending = [];
    board.reset();
    socket.emit('clear');
  }

  document.querySelectorAll('#rate-bar button').forEach((b) =>
    b.addEventListener('click', () => {
      socket.emit('rate', b.dataset.rate);
      S.rated = true;
      renderTools();
    }),
  );

  // ------------------------------------------------------------------ chat
  const MAX_CHAT = 200;

  function addChat(msg) {
    if (!msg || (msg.id && S.muted.has(msg.id))) return;
    const box = $('chat-messages');
    const nearBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 40;
    const row = el('div', `chat-msg t-${msg.type}`);
    if (msg.name) {
      row.appendChild(el('b', null, `${msg.name}: `));
      row.append(msg.text);
    } else {
      row.textContent = msg.text;
    }
    box.appendChild(row);
    while (box.children.length > MAX_CHAT) box.firstChild.remove();
    if (nearBottom || msg.type !== 'msg') box.scrollTop = box.scrollHeight;
    if (msg.type === 'join') Sound.play('join');
    else if (msg.type === 'leave') Sound.play('leave');
    else if (msg.type === 'like') Sound.play('like');
  }

  $('chat-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = $('chat-input');
    const text = input.value.trim();
    if (text) socket.emit('chat', text);
    input.value = '';
  });

  // ------------------------------------------------------------------ modal
  function openModal(title, build) {
    $('modal-title').textContent = title;
    const body = $('modal-body');
    body.innerHTML = '';
    build(body);
    $('modal').classList.remove('hidden');
  }

  function closeModal() {
    $('modal').classList.add('hidden');
  }

  $('modal-close').addEventListener('click', closeModal);
  $('modal').addEventListener('click', (e) => {
    if (e.target === $('modal')) closeModal();
  });

  function openPlayerModal(id) {
    const p = S.players.find((x) => x.id === id);
    if (!p) return;
    openModal(p.name, (body) => {
      body.appendChild(Avatar.createAvatarCanvas(p.avatar, 110));
      if (p.id === S.myId) {
        body.appendChild(el('div', null, "That's you! Looking good."));
        return;
      }
      const vote = el('button', 'btn btn-danger', 'Votekick');
      vote.addEventListener('click', () => {
        socket.emit('votekick', p.id);
        closeModal();
      });
      body.appendChild(vote);
      if (S.isPrivate && amOwner()) {
        const kick = el('button', 'btn btn-danger', 'Kick');
        kick.addEventListener('click', () => {
          socket.emit('kick', p.id);
          closeModal();
        });
        body.appendChild(kick);
      }
      const muted = S.muted.has(p.id);
      const mute = el('button', 'btn btn-gray', muted ? 'Unmute' : 'Mute');
      mute.addEventListener('click', () => {
        if (muted) S.muted.delete(p.id);
        else S.muted.add(p.id);
        renderPlayers();
        closeModal();
      });
      body.appendChild(mute);
    });
  }

  $('settings-btn').addEventListener('click', () =>
    openModal('Settings', (body) => {
      const row = el('div', 'row');
      row.appendChild(el('span', null, '🔊 Volume'));
      const slider = el('input');
      slider.type = 'range';
      slider.min = '0';
      slider.max = '100';
      slider.value = String(Math.round(Sound.volume * 100));
      slider.addEventListener('input', () => {
        Sound.volume = Number(slider.value) / 100;
      });
      slider.addEventListener('change', () => Sound.play('like'));
      row.appendChild(slider);
      body.appendChild(row);

      const table = el('table', 'hotkeys');
      [
        ['B', 'Brush'],
        ['F', 'Fill'],
        ['U / Ctrl+Z', 'Undo'],
        ['C', 'Clear'],
      ].forEach(([key, label]) => {
        const tr = el('tr');
        const td = el('td');
        td.appendChild(el('kbd', null, key));
        tr.appendChild(td);
        tr.appendChild(el('td', null, label));
        table.appendChild(tr);
      });
      body.appendChild(el('div', null, 'Hotkeys (while drawing)'));
      body.appendChild(table);

      if (S.isPrivate) {
        const invite = el('button', 'btn btn-private', '🔗 Copy invite link');
        invite.addEventListener('click', () => copyText(inviteLink()).then(() => toast('Copied room link to clipboard!')));
        body.appendChild(invite);
      }
      const leave = el('button', 'btn btn-danger', 'Leave room');
      leave.addEventListener('click', () => {
        socket.emit('leave');
        leaveToHome();
      });
      body.appendChild(leave);
    }),
  );

  // ------------------------------------------------------------------ keyboard
  document.addEventListener('keydown', (e) => {
    if (!S.inRoom) return;
    if (e.key === 'Escape') {
      closeModal();
      return;
    }
    const typing = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName);
    if (typing) return;
    if (canDraw()) {
      const k = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && k === 'z') {
        e.preventDefault();
        undo();
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (k === 'b') return setTool('brush');
      if (k === 'f') return setTool('fill');
      if (k === 'u') return undo();
      if (k === 'c') return clearCanvas();
    }
    if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey && $('modal').classList.contains('hidden')) {
      $('chat-input').focus();
    }
  });

  // ------------------------------------------------------------------ boot
  buildToolbar();
  initHome();
})();
