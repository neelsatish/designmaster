import './style.css';
import { initDriftwood } from './driftwood.js';
import { initDecor } from './decor.js';
import { initMedia } from './media.js';

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

initDriftwood(document.querySelector('.drift'), { reduced });

initDecor();
initMedia();

const io = new IntersectionObserver((es) => es.forEach((e) => {
  if (!e.isIntersecting) return;
  e.target.classList.add('in');
  io.unobserve(e.target);
}), { threshold: 0.15 });
document.querySelectorAll('.section-head, .story-grid, .loupe, .steps li, .visit-grid').forEach((el, i) => {
  el.classList.add('reveal');
  if (el.matches('.loupe, .steps li')) el.style.transitionDelay = `${(i % 4) * 90}ms`;
  io.observe(el);
});

const bar = document.querySelector('.bar');
const onScroll = () => bar.classList.toggle('scrolled', scrollY > 40);
addEventListener('scroll', onScroll, { passive: true }); onScroll();
