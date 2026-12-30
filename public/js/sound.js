(function () {
  let ctx = null;
  let volume = Number(localStorage.getItem('volume') ?? 0.5);

  function audio() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, start, duration, type = 'sine', gain = 0.25) {
    const ac = audio();
    if (!ac || volume <= 0) return;
    const t = ac.currentTime + start;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain * volume, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(g).connect(ac.destination);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }

  const sounds = {
    join: () => { tone(660, 0, 0.12); tone(880, 0.08, 0.15); },
    leave: () => { tone(500, 0, 0.12); tone(330, 0.08, 0.18); },
    correct: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.07, 0.18, 'triangle')); },
    roundStart: () => { [392, 523, 659].forEach((f, i) => tone(f, i * 0.12, 0.25, 'square', 0.12)); },
    turnEnd: () => { [659, 523, 392].forEach((f, i) => tone(f, i * 0.1, 0.22, 'triangle')); },
    tick: () => tone(1200, 0, 0.05, 'square', 0.08),
    like: () => tone(880, 0, 0.1, 'sine', 0.15),
    choose: () => { tone(784, 0, 0.1); tone(988, 0.1, 0.15); },
  };

  window.Sound = {
    play(name) {
      try {
        if (sounds[name]) sounds[name]();
      } catch (e) {
        /* audio is best effort */
      }
    },
    get volume() {
      return volume;
    },
    set volume(v) {
      volume = Math.max(0, Math.min(1, Number(v) || 0));
      localStorage.setItem('volume', String(volume));
    },
  };
})();
