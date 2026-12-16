// Glowing stars behind the hero: a few hundred points, the brighter ones with a soft halo and some with
// four-point spikes, over two faint nebula washes in the stripe colours. They twinkle slowly. One canvas,
// redrawn at about 30 fps only while it is on screen; a single still frame under reduced motion.

export function createStars(canvas) {
  const ctx = canvas.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const tint = ['242,233,214', '242,233,214', '242,233,214', '255,214,150', '170,190,255', '255,170,140'];
  const stars = Array.from({ length: 320 }, () => {
    const m = Math.pow(rnd(), 4.2); // most are faint, a few are bright
    return { x: rnd(), y: rnd(), m, c: tint[(rnd() * tint.length) | 0], ph: rnd() * 6.28, sp: 0.4 + rnd() * 1.4, spike: m > 0.72 };
  });
  let w = 0, h = 0, dpr = 1, raf = 0, last = 0, visible = true;

  function size() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function wash(x, y, r, rgb, a) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function draw(t) {
    ctx.clearRect(0, 0, w, h);
    wash(w * 0.78, h * 0.45, Math.max(w, h) * 0.45, '45,63,143', 0.22); // navy haze round the planet
    wash(w * 0.62, h * 0.8, Math.max(w, h) * 0.3, '199,53,45', 0.07);   // a little red low down
    wash(w * 0.9, h * 0.15, Math.max(w, h) * 0.25, '242,179,61', 0.05);
    for (const s of stars) {
      const tw = reduce ? 1 : 0.7 + 0.3 * Math.sin(t * s.sp + s.ph);
      const x = s.x * w, y = s.y * h;
      // quieter behind the text: the left side on wide screens, the lower part on narrow ones
      const calm = w > 880 ? 0.3 + 0.7 * Math.min(Math.max((s.x - 0.12) / 0.38, 0), 1) : (s.y < 0.45 ? 1 : 0.3);
      const a = (0.25 + s.m * 0.75) * tw * calm;
      const r = 0.5 + s.m * 1.6;
      if (s.m > 0.25) { // halo
        const hr = r * (4 + s.m * 6);
        const g = ctx.createRadialGradient(x, y, 0, x, y, hr);
        g.addColorStop(0, `rgba(${s.c},${(a * 0.5).toFixed(3)})`); g.addColorStop(1, `rgba(${s.c},0)`);
        ctx.fillStyle = g; ctx.fillRect(x - hr, y - hr, hr * 2, hr * 2);
      }
      if (s.spike) {
        const L = 6 + s.m * 14;
        ctx.strokeStyle = `rgba(${s.c},${(a * 0.45).toFixed(3)})`; ctx.lineWidth = 0.7;
        ctx.beginPath(); ctx.moveTo(x - L, y); ctx.lineTo(x + L, y); ctx.moveTo(x, y - L); ctx.lineTo(x, y + L); ctx.stroke();
      }
      ctx.fillStyle = `rgba(${s.c},${a.toFixed(3)})`;
      ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill();
    }
  }
  function frame(now) {
    raf = 0;
    if (now - last > 33) { draw(now / 1000); last = now; }
    if (!reduce && visible && !document.hidden) raf = requestAnimationFrame(frame);
  }
  const kick = () => { if (!raf && !reduce && visible && !document.hidden) raf = requestAnimationFrame(frame); };
  size(); draw(0);
  addEventListener('resize', () => { size(); draw(performance.now() / 1000); });
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; kick(); }).observe(canvas);
  document.addEventListener('visibilitychange', kick);
}
