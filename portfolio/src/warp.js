// The warp from the laptop into the work: streaks in the four stripe colours (and linen) rush out from a point, the page
// goes dark, the jump happens underneath (land), then the streaks slow and the dark lifts onto the new place.
// A 2D canvas over everything, used only while it runs.

const COLS = ['#2c4c7c', '#d4ac64', '#e46434', '#cc2434', '#e4e0d2', '#e4e0d2'];
const ease = (x) => x * x * (3 - 2 * x);

export function warp(canvas, { from = [0.5, 0.5], land, reduce = false } = {}) {
  return new Promise((done) => {
    const dpr = Math.min(devicePixelRatio || 1, 2), W = innerWidth, H = innerHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    const x = canvas.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0);
    canvas.classList.add('on');
    if (reduce) {
      // no streaks: a short fade through the page colour
      let t0 = performance.now(), landed = false;
      const step = (now) => {
        const t = (now - t0) / 500;
        if (!landed && t >= 0.5) { landed = true; land?.(); }
        x.clearRect(0, 0, W, H); x.fillStyle = `rgba(20,20,20,${1 - Math.abs(t * 2 - 1)})`; x.fillRect(0, 0, W, H);
        if (t < 1) requestAnimationFrame(step); else { canvas.classList.remove('on'); x.clearRect(0, 0, W, H); done(); }
      };
      requestAnimationFrame(step); return;
    }
    const R = Math.hypot(W, H);
    const stars = Array.from({ length: 340 }, () => ({ a: Math.random() * Math.PI * 2, r: Math.random() * R * 0.5 + 8, s: 0.5 + Math.random(), c: COLS[(Math.random() * COLS.length) | 0], w: 0.6 + Math.random() * 1.8 }));
    const slow = window.__WARP_SLOW || 1;            // test hook: slow the whole warp down
    const IN = 1050 * slow, OUT = 1000 * slow;        // ms: rush in, then settle
    let t0 = performance.now(), last = t0, landed = false;
    let cx = from[0] * W, cy = from[1] * H;
    const step = (now) => {
      const t = now - t0, dt = Math.min(48, now - last); last = now;
      let speed, dark, len;
      if (t < IN) { const k = t / IN; speed = 0.2 + 5 * k * k; dark = ease(Math.min(1, k * 1.15)); len = 0.05 + 0.5 * k * k; }
      else {
        if (!landed) { landed = true; land?.(); cx = W / 2; cy = H * 0.42; }
        const k = Math.min(1, (t - IN) / OUT); speed = 5.2 * (1 - k) * (1 - k) + 0.1; dark = 1 - ease(k); len = 0.55 * (1 - k);
      }
      x.clearRect(0, 0, W, H);
      x.fillStyle = `rgba(20,20,20,${dark})`; x.fillRect(0, 0, W, H);
      x.globalCompositeOperation = 'lighter'; x.lineCap = 'round';
      const fade = t < IN ? Math.min(1, t / 250) : dark;
      for (const p of stars) {
        p.r += p.s * speed * dt * (0.12 + p.r / R);
        if (p.r > R * 0.75) { p.r = 4 + Math.random() * 40; p.a = Math.random() * Math.PI * 2; }
        const c = Math.cos(p.a), s = Math.sin(p.a), r0 = p.r, r1 = p.r * (1 + len * p.s);
        x.globalAlpha = fade * Math.min(1, p.r / 120) * 0.9; x.strokeStyle = p.c; x.lineWidth = p.w;
        x.beginPath(); x.moveTo(cx + c * r0, cy + s * r0); x.lineTo(cx + c * r1, cy + s * r1); x.stroke();
      }
      x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
      if (t < IN + OUT) requestAnimationFrame(step);
      else { canvas.classList.remove('on'); x.clearRect(0, 0, W, H); done(); }
    };
    requestAnimationFrame(step);
  });
}
