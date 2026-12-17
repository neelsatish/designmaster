import './style.css';
import { initDriftwood } from './driftwood.js';
import { growVines } from './vines.js';

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

initDriftwood(document.querySelector('.drift'), { reduced });

// vines: hero ones grow on load, side ones when their section scrolls in
const vineSets = [...document.querySelectorAll('[data-vines]')].map((svg) => ({ svg, build: () => growVines(svg, svg.dataset.vines) }));
vineSets.forEach((v) => v.build());
let rt;
addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => vineSets.forEach((v) => { v.build(); if (v.svg.dataset.shown) v.svg.classList.add('grown'); }), 200); });

const io = new IntersectionObserver((es) => es.forEach((e) => {
  if (!e.isIntersecting) return;
  e.target.classList.add(e.target.matches('svg') ? 'grown' : 'in');
  if (e.target.matches('svg')) e.target.dataset.shown = '1';
  io.unobserve(e.target);
}), { threshold: 0.15 });
vineSets.forEach((v) => io.observe(v.svg));
document.querySelectorAll('.section-head, .story-grid, .card, .steps li, .visit-grid').forEach((el, i) => {
  el.classList.add('reveal');
  if (el.matches('.card, .steps li')) el.style.transitionDelay = `${(i % 4) * 90}ms`;
  io.observe(el);
});

const bar = document.querySelector('.bar');
const onScroll = () => bar.classList.toggle('scrolled', scrollY > 40);
addEventListener('scroll', onScroll, { passive: true }); onScroll();
