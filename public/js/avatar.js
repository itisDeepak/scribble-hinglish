/* global GAME_CONSTANTS */
(function () {
  const { AVATAR_COLORS } = GAME_CONSTANTS;

  function shade(hex, amount) {
    const n = parseInt(hex.slice(1), 16);
    const f = (v) => Math.max(0, Math.min(255, Math.round(v + amount * 255)));
    const r = f(n >> 16);
    const g = f((n >> 8) & 255);
    const b = f(n & 255);
    return `rgb(${r},${g},${b})`;
  }

  function circle(ctx, x, y, r, fill, stroke, lw) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.lineWidth = lw;
      ctx.strokeStyle = stroke;
      ctx.stroke();
    }
  }

  function heart(ctx, x, y, size) {
    ctx.beginPath();
    ctx.moveTo(x, y + size * 0.35);
    ctx.bezierCurveTo(x - size, y - size * 0.4, x - size * 0.35, y - size, x, y - size * 0.35);
    ctx.bezierCurveTo(x + size * 0.35, y - size, x + size, y - size * 0.4, x, y + size * 0.35);
    ctx.fillStyle = '#e8174b';
    ctx.fill();
  }

  function drawEyes(ctx, style, cx, ey, r) {
    const dx = r * 0.38;
    const lw = Math.max(1.5, r * 0.07);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#111';
    ctx.lineWidth = lw;
    const both = (fn) => [-1, 1].forEach((side) => fn(cx + side * dx, side));
    switch (style) {
      case 0:
        both((x) => {
          circle(ctx, x, ey, r * 0.2, '#fff', '#111', lw * 0.7);
          circle(ctx, x + r * 0.04, ey + r * 0.02, r * 0.1, '#111');
        });
        break;
      case 1:
        both((x) => {
          ctx.beginPath();
          ctx.arc(x, ey + r * 0.08, r * 0.15, Math.PI * 1.1, Math.PI * 1.9);
          ctx.stroke();
        });
        break;
      case 2:
        both((x) => {
          circle(ctx, x, ey, r * 0.27, '#fff', '#111', lw * 0.7);
          circle(ctx, x, ey - r * 0.08, r * 0.14, '#111');
          circle(ctx, x + r * 0.05, ey - r * 0.13, r * 0.05, '#fff');
        });
        break;
      case 3:
        both((x) => {
          circle(ctx, x, ey, r * 0.18, '#fff', '#111', lw * 0.7);
          circle(ctx, x, ey + r * 0.06, r * 0.08, '#111');
          ctx.beginPath();
          ctx.arc(x, ey, r * 0.19, Math.PI, Math.PI * 2);
          ctx.fillStyle = ctx.__body;
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(x - r * 0.2, ey);
          ctx.lineTo(x + r * 0.2, ey);
          ctx.stroke();
        });
        break;
      case 4:
        both((x, side) => {
          circle(ctx, x, ey + r * 0.04, r * 0.18, '#fff', '#111', lw * 0.7);
          circle(ctx, x - side * r * 0.04, ey + r * 0.07, r * 0.09, '#111');
          ctx.beginPath();
          ctx.moveTo(x - side * r * 0.25, ey - r * 0.25);
          ctx.lineTo(x + side * r * 0.18, ey - r * 0.12);
          ctx.lineWidth = lw * 1.5;
          ctx.stroke();
          ctx.lineWidth = lw;
        });
        break;
      case 5: {
        ctx.fillStyle = '#111';
        both((x) => {
          ctx.beginPath();
          ctx.ellipse(x, ey, r * 0.26, r * 0.17, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.ellipse(x - r * 0.09, ey - r * 0.05, r * 0.07, r * 0.035, -0.4, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255,255,255,0.7)';
          ctx.fill();
          ctx.fillStyle = '#111';
        });
        ctx.beginPath();
        ctx.moveTo(cx - dx + r * 0.2, ey - r * 0.04);
        ctx.lineTo(cx + dx - r * 0.2, ey - r * 0.04);
        ctx.stroke();
        break;
      }
      case 6:
        circle(ctx, cx - dx, ey, r * 0.2, '#fff', '#111', lw * 0.7);
        circle(ctx, cx - dx + r * 0.03, ey + r * 0.02, r * 0.1, '#111');
        ctx.beginPath();
        ctx.moveTo(cx + dx - r * 0.18, ey);
        ctx.quadraticCurveTo(cx + dx, ey - r * 0.12, cx + dx + r * 0.18, ey);
        ctx.stroke();
        break;
      case 7:
        both((x) => {
          const s = r * 0.13;
          ctx.beginPath();
          ctx.moveTo(x - s, ey - s);
          ctx.lineTo(x + s, ey + s);
          ctx.moveTo(x + s, ey - s);
          ctx.lineTo(x - s, ey + s);
          ctx.stroke();
        });
        break;
      case 8:
        both((x) => heart(ctx, x, ey, r * 0.22));
        break;
      default:
        both((x) => {
          circle(ctx, x, ey, r * 0.08, '#111');
          circle(ctx, x + (x < cx ? -r * 0.12 : r * 0.12), ey + r * 0.28, r * 0.1, 'rgba(255,90,120,0.45)');
        });
    }
  }

  function drawMouth(ctx, style, cx, my, r) {
    const w = r * 0.32;
    const lw = Math.max(1.5, r * 0.07);
    ctx.lineWidth = lw;
    ctx.strokeStyle = '#111';
    ctx.lineCap = 'round';
    switch (style) {
      case 0:
        ctx.beginPath();
        ctx.arc(cx, my - r * 0.12, w, Math.PI * 0.2, Math.PI * 0.8);
        ctx.stroke();
        break;
      case 1:
        ctx.beginPath();
        ctx.moveTo(cx - w, my - r * 0.05);
        ctx.quadraticCurveTo(cx, my + r * 0.45, cx + w, my - r * 0.05);
        ctx.closePath();
        ctx.fillStyle = '#6b0f12';
        ctx.fill();
        ctx.stroke();
        ctx.save();
        ctx.clip();
        circle(ctx, cx, my + r * 0.22, r * 0.14, '#ff6f86');
        ctx.restore();
        break;
      case 2:
        ctx.beginPath();
        ctx.moveTo(cx - w * 0.8, my);
        ctx.lineTo(cx + w * 0.8, my);
        ctx.stroke();
        break;
      case 3:
        ctx.beginPath();
        ctx.ellipse(cx, my + r * 0.02, r * 0.12, r * 0.15, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#6b0f12';
        ctx.fill();
        ctx.stroke();
        break;
      case 4:
        ctx.beginPath();
        ctx.arc(cx, my - r * 0.12, w, Math.PI * 0.2, Math.PI * 0.8);
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(cx + r * 0.06, my + r * 0.17, r * 0.1, r * 0.13, 0, 0, Math.PI);
        ctx.fillStyle = '#ff6f86';
        ctx.fill();
        ctx.stroke();
        break;
      case 5:
        ctx.beginPath();
        ctx.arc(cx, my + r * 0.25, w, Math.PI * 1.2, Math.PI * 1.8);
        ctx.stroke();
        break;
      case 6: {
        const h = r * 0.2;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(cx - w, my - h / 2, w * 2, h, h / 2);
        else ctx.rect(cx - w, my - h / 2, w * 2, h);
        ctx.fillStyle = '#fff';
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.lineWidth = lw * 0.6;
        ctx.moveTo(cx - w, my);
        ctx.lineTo(cx + w, my);
        for (let i = -1; i <= 1; i++) {
          ctx.moveTo(cx + (i * w) / 2, my - h / 2);
          ctx.lineTo(cx + (i * w) / 2, my + h / 2);
        }
        ctx.stroke();
        break;
      }
      case 7:
        ctx.beginPath();
        ctx.moveTo(cx - w, my);
        ctx.quadraticCurveTo(cx - w / 2, my - r * 0.12, cx, my);
        ctx.quadraticCurveTo(cx + w / 2, my + r * 0.12, cx + w, my);
        ctx.stroke();
        break;
      case 8:
        ctx.beginPath();
        ctx.moveTo(cx - w * 0.7, my + r * 0.02);
        ctx.quadraticCurveTo(cx + w * 0.3, my + r * 0.1, cx + w, my - r * 0.12);
        ctx.stroke();
        break;
      default:
        ctx.beginPath();
        ctx.arc(cx, my - r * 0.12, w, Math.PI * 0.2, Math.PI * 0.8);
        ctx.stroke();
        ctx.fillStyle = '#fff';
        [-1, 1].forEach((side) => {
          const x = cx + side * w * 0.45;
          ctx.beginPath();
          ctx.moveTo(x - r * 0.05, my + r * 0.07);
          ctx.lineTo(x + r * 0.05, my + r * 0.07);
          ctx.lineTo(x, my + r * 0.2);
          ctx.closePath();
          ctx.fill();
          ctx.lineWidth = lw * 0.5;
          ctx.stroke();
        });
    }
  }

  function drawCrown(ctx, cx, top, r) {
    const w = r * 0.9;
    const h = r * 0.5;
    ctx.beginPath();
    ctx.moveTo(cx - w / 2, top + h);
    ctx.lineTo(cx - w / 2, top + h * 0.2);
    ctx.lineTo(cx - w / 4, top + h * 0.55);
    ctx.lineTo(cx, top);
    ctx.lineTo(cx + w / 4, top + h * 0.55);
    ctx.lineTo(cx + w / 2, top + h * 0.2);
    ctx.lineTo(cx + w / 2, top + h);
    ctx.closePath();
    ctx.fillStyle = '#ffd23f';
    ctx.fill();
    ctx.lineWidth = Math.max(1, r * 0.05);
    ctx.strokeStyle = '#a87a00';
    ctx.stroke();
    circle(ctx, cx, top + h * 0.7, r * 0.07, '#e8174b');
  }

  function drawAvatar(canvas, avatar, opts = {}) {
    const ctx = canvas.getContext('2d');
    const s = Math.min(canvas.width, canvas.height);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const [colorIdx, eyes, mouth] = avatar || [0, 0, 0];
    const color = AVATAR_COLORS[colorIdx % AVATAR_COLORS.length];
    const r = s * 0.38;
    const cx = canvas.width / 2;
    const cy = canvas.height / 2 + s * 0.06;
    ctx.__body = color;

    ctx.beginPath();
    ctx.ellipse(cx, cy + r * 0.98, r * 0.75, r * 0.12, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fill();

    circle(ctx, cx, cy, r, color, shade(color, -0.25), Math.max(1.5, r * 0.07));
    ctx.beginPath();
    ctx.ellipse(cx - r * 0.4, cy - r * 0.5, r * 0.25, r * 0.14, -0.6, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fill();

    drawEyes(ctx, eyes, cx, cy - r * 0.15, r);
    drawMouth(ctx, mouth, cx, cy + r * 0.38, r);
    if (opts.crown) drawCrown(ctx, cx, cy - r * 1.42, r);
  }

  function createAvatarCanvas(avatar, size, opts) {
    const canvas = document.createElement('canvas');
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    canvas.style.width = `${size}px`;
    canvas.style.height = `${size}px`;
    canvas.className = 'avatar';
    drawAvatar(canvas, avatar, opts);
    return canvas;
  }

  window.Avatar = { drawAvatar, createAvatarCanvas };
})();
