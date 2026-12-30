/* global GAME_CONSTANTS */
(function () {
  const { PALETTE, CANVAS_WIDTH: W, CANVAS_HEIGHT: H } = GAME_CONSTANTS;

  function hexToRgba(hex) {
    const n = parseInt(hex.slice(1), 16);
    return [n >> 16, (n >> 8) & 255, n & 255, 255];
  }

  class DrawingBoard {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d', { willReadFrequently: true });
      this.history = [];
      this.reset();
    }

    reset() {
      this.history = [];
      this.paintBackground();
    }

    paintBackground() {
      this.ctx.fillStyle = '#FFFFFF';
      this.ctx.fillRect(0, 0, W, H);
    }

    apply(op) {
      this.history.push(op);
      this.render(op);
    }

    applyAll(ops) {
      for (const op of ops) this.apply(op);
    }

    render(op) {
      const color = PALETTE[op.c] || '#000000';
      if (op.t === 'l') this.line(op.x0, op.y0, op.x1, op.y1, color, op.w);
      else if (op.t === 'f') this.fill(op.x, op.y, color);
    }

    line(x0, y0, x1, y1, color, width) {
      const ctx = this.ctx;
      if (x0 === x1 && y0 === y1) {
        ctx.beginPath();
        ctx.arc(x0, y0, width / 2, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
        return;
      }
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();
    }

    fill(x, y, color) {
      const ctx = this.ctx;
      const img = ctx.getImageData(0, 0, W, H);
      const data = img.data;
      const start = (y * W + x) * 4;
      const target = [data[start], data[start + 1], data[start + 2], data[start + 3]];
      const fill = hexToRgba(color);
      if (target.every((v, i) => Math.abs(v - fill[i]) < 4)) return;
      const tolerance = 48;
      const matches = (i) =>
        Math.abs(data[i] - target[0]) + Math.abs(data[i + 1] - target[1]) + Math.abs(data[i + 2] - target[2]) <=
        tolerance;
      const visited = new Uint8Array(W * H);
      const stack = [x, y];
      while (stack.length) {
        const py = stack.pop();
        let px = stack.pop();
        let idx = py * W + px;
        while (px >= 0 && !visited[idx] && matches(idx * 4)) {
          px--;
          idx--;
        }
        px++;
        idx++;
        let up = false;
        let down = false;
        while (px < W && !visited[idx] && matches(idx * 4)) {
          const i = idx * 4;
          data[i] = fill[0];
          data[i + 1] = fill[1];
          data[i + 2] = fill[2];
          data[i + 3] = 255;
          visited[idx] = 1;
          if (py > 0) {
            const u = idx - W;
            const ok = !visited[u] && matches(u * 4);
            if (ok && !up) stack.push(px, py - 1);
            up = ok;
          }
          if (py < H - 1) {
            const d = idx + W;
            const ok = !visited[d] && matches(d * 4);
            if (ok && !down) stack.push(px, py + 1);
            down = ok;
          }
          px++;
          idx++;
        }
      }
      ctx.putImageData(img, 0, 0);
    }

    undo() {
      if (!this.history.length) return false;
      const strokeId = this.history[this.history.length - 1].s;
      while (this.history.length && this.history[this.history.length - 1].s === strokeId) this.history.pop();
      this.redraw();
      return true;
    }

    redraw() {
      this.paintBackground();
      for (const op of this.history) this.render(op);
    }
  }

  window.DrawingBoard = DrawingBoard;
})();
