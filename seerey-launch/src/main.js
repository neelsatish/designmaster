import '@fontsource-variable/besley/wght.css'
import '@fontsource-variable/besley/wght-italic.css'
import '@fontsource/questrial'
import './style.css'
import { SITE, WHATSAPP, shelf, more, collections, help, cloths } from './data.js'
import { makeCloth } from './cloth.js'

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)]
const img = n => `./img/${n}.webp`
const still = matchMedia('(prefers-reduced-motion: reduce)').matches
const out = 'target="_blank" rel="noopener"'
const coll = s => `href="${SITE}/collections/${s}" ${out}`

// the eleven-petal flower from the Seerey logo
const flower = `<svg class="flower" viewBox="-50 -50 100 100" aria-hidden="true">${Array.from({ length: 11 }, (_, i) =>
  `<g transform="rotate(${(i * 360 / 11 + 9).toFixed(2)})"><path class="petal" style="--i:${i}" d="M0 2C-8-14-9-38 0-49C9-38 8-14 0 2Z"/></g>`).join('')}<circle r="6.5"/></svg>`
const line = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`
const icon = {
  search: line('<circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5"/>'),
  user: line('<circle cx="12" cy="8" r="4"/><path d="M5 20c0-4 3-6 7-6s7 2 7 6Z"/>'),
  bag: line('<path d="M5 8h14v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2ZM9 8V6a3 3 0 0 1 6 0v2"/>'),
  arrow: line('<path d="M4 12h15M13 6l6 6-6 6"/>'),
  close: line('<path d="m6 6 12 12M18 6 6 18"/>'),
  insta: line('<rect x="4" y="4" width="16" height="16" rx="4.5"/><circle cx="12" cy="12" r="3.6"/><path d="M16.6 7.4h.01"/>'),
  chat: '<svg class="solid" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15L2 22l5.1-1.3A10 10 0 1 0 12 2Zm5.3 14c-.2.700-1.300 1.300-1.900 1.300-1.600.2-4.200-.9-6.200-2.900S6 10.100 6.100 8.800c.1-.8.800-1.700 1.400-1.800h.9l1.300 2.900-.9 1.200c.9 1.800 2.200 2.900 3.900 3.700l1.200-1.400 2.900 1.400Z"/></svg>',
}

const card = (it, cls = '') => `
  <article class="card ${cls}">
    <a class="photo" href="${SITE}/products/${it.slug}" ${out} aria-label="${it.name} ${it.sku}">
      <span class="roll"><img src="${img(it.img + '-a')}" alt="${it.name}" width="640" height="800" loading="lazy"><img class="alt" src="${img(it.img + '-b')}" alt="" width="640" height="800" loading="lazy"></span>
    </a>
    <div class="info">
      <h3><a href="${SITE}/products/${it.slug}" ${out}>${it.name} <small>${it.sku}</small></a></h3>
      <p class="price">${it.price}</p>
      <a class="add" href="${SITE}/products/${it.slug}" ${out} aria-label="Add ${it.name} ${it.sku}">Add</a>
    </div>
  </article>`

const section = (c, i) => `
  <section class="coll ${i % 2 ? 'row' : 'lead'} ${i === 2 ? 'flip' : ''}" id="${c.id}" data-ground="${c.id}" aria-labelledby="h-${c.id}">
    <div class="edge" aria-hidden="true"></div>
    <div class="wrap">
      <header class="head">
        <h2 id="h-${c.id}"><span class="rise">${c.name.replace(' Sarees', '')}</span> <span class="rise">Sarees</span></h2>
        <p><span>${c.styles} styles</span><a class="all" ${coll(c.slug)}>View All ${icon.arrow}</a></p>
      </header>
      ${i % 2 ? `<div class="four">${c.items.map(x => card(x)).join('')}</div>`
        : `${card(c.items[0], 'big')}<div class="three">${c.items.slice(1).map(x => card(x)).join('')}</div>`}
    </div>
  </section>`

const every = [...shelf, ...more]
$('#app').innerHTML = `
<a class="skip" href="#kanchi">Skip to content</a>
<header class="bar" data-over>
  <button class="burger" aria-label="Menu" aria-haspopup="dialog"><i></i><i></i></button>
  <a class="logo" href="#top" aria-label="Seerey, Home"><img class="l" src="${img('logo-light')}" alt="" width="682" height="900"><img class="d" src="${img('logo')}" alt="" width="682" height="900"></a>
  <nav aria-label="Shop tools">
    <a href="${SITE}/search" ${out} aria-label="Search">${icon.search}</a>
    <a href="${SITE}/account" ${out} aria-label="Log in">${icon.user}</a>
    <a href="${SITE}/cart" ${out} aria-label="Cart">${icon.bag}</a>
  </nav>
</header>

<dialog class="menu" aria-label="Menu">
  <div class="sheet">
    <button class="shut" aria-label="Close">${icon.close}</button>
    <ul>
      <li><a href="#top">Home</a></li>
      ${every.map(([n, s]) => `<li><a ${coll(s)}>${n}</a></li>`).join('')}
      <li><a ${coll('all')}>Catalog</a></li>
      <li><a href="${SITE}/pages/contact" ${out}>Contact</a></li>
    </ul>
  </div>
</dialog>

<main id="top">
  <div class="stage">
    <div class="pin">
      <div class="shelf">
        ${shelf.map(([n, s, f], i) => `<a class="strip" style="--i:${i}" ${coll(s)}><img src="${img(f)}" alt="" ><span>${n}</span></a>`).join('')}
      </div>
      <img class="flat" src="${img(cloths[0].src)}" alt="">
      <canvas aria-hidden="true"></canvas>
      <div class="say">
        <h1><span class="rise"><span>The <em>story</em> is in the saree.</span></span><span class="rise"><span>The <em>beauty</em> is in you.</span></span></h1>
        <p>Curated from all over India. From our heart, to your wardrobe.</p>
        <a class="cta" ${coll('all')}>${flower}<span>Explore the Collection</span></a>
      </div>
      <div class="pick" role="group" aria-label="Change the saree">
        ${cloths.map((c, i) => `<button aria-label="${c.name}" aria-pressed="${!i}" style="background-image:url(${img(c.src)});background-position:${[22, 62, 52][i]}% ${[50, 60, 72][i]}%"></button>`).join('')}
      </div>
    </div>
  </div>
  ${collections.map(section).join('')}
</main>

<footer data-ground="foot">
  <div class="edge" aria-hidden="true"></div>
  <div class="wrap">
    <div class="brand"><img src="${img('logo-light')}" alt="Seerey" width="682" height="900"><p>Handloom sarees from all over India, curated in Bangalore.</p></div>
    <div><h2>Shop</h2><ul>${every.map(([n, s]) => `<li><a ${coll(s)}>${n}</a></li>`).join('')}<li><a ${coll('all')}>All Sarees</a></li></ul></div>
    <div><h2>Help</h2><ul>${help.map(([n, s]) => `<li><a href="${SITE}/pages/${s}" ${out}>${n}</a></li>`).join('')}</ul></div>
    <div class="touch"><h2>Get in touch</h2>
      <p><a href="https://wa.me/917411888073" ${out}>+91 74118 88073</a></p><p>Mon–Sat, 10 AM–7 PM</p>
      <p><a href="mailto:operations@seerey.in">operations@seerey.in</a></p>
      <p>135/1B, 1st Floor, Dr. Rajkumar Road<br>1st Block, Rajajinagar<br>Bangalore 560010</p>
      <a class="insta" href="https://www.instagram.com/seerey.bangalore" ${out} aria-label="Instagram">${icon.insta}</a></div>
    <div class="end"><span>© 2027 Seerey</span><a href="${SITE}/policies/privacy-policy" ${out}>Terms and Policies</a></div>
  </div>
</footer>

<a class="chat" href="${WHATSAPP}" ${out} aria-label="Chat with Seerey on WhatsApp"><span>Chat with us</span>${icon.chat}</a>
<div class="tint" role="group" aria-label="Preview colours"><b>Colours</b>${[['silk', 'Silk'], ['white', 'White'], ['maroon', 'Maroon']].map(([k, n]) => `<button data-c="${k}"><i></i>${n}</button>`).join('')}</div>`

// ---- colours
const root = document.documentElement
const setColour = c => {
  root.dataset.colour = c
  $$('.tint button').forEach(b => b.setAttribute('aria-pressed', b.dataset.c === c))
  try { localStorage.setItem('seerey-colour', c) } catch {}
}
let saved; try { saved = localStorage.getItem('seerey-colour') } catch {}
setColour(['silk', 'white', 'maroon'].includes(saved) ? saved : 'silk')
$('.tint').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setColour(b.dataset.c) })

// ---- menu
const menu = $('.menu')
$('.burger').addEventListener('click', () => menu.showModal())
menu.addEventListener('click', e => { if (e.target === menu || e.target.closest('a,.shut')) menu.close() })

// ---- hero cloth
const stage = $('.stage'), pin = $('.pin'), say = $('.say'), pick = $('.pick'), flat = $('.flat'), bar = $('.bar')
let cloth = null, chosen = 0, picked = false
const pickCloth = i => {
  chosen = i; cloth?.show(i); flat.src = img(cloths[i].src)
  $$('button', pick).forEach((b, k) => b.setAttribute('aria-pressed', k === i))
}
$$('button', pick).forEach((b, i) => b.addEventListener('click', () => { picked = true; pickCloth(i) }))
makeCloth($('canvas', pin), cloths.map(c => ({ ...c, src: img(c.src) })), still)
  .then(c => { cloth = c; if (c) { pin.classList.add('live'); c.show(chosen); scroll() } }, e => console.warn('Cloth fell back to a photo:', e.message))
pin.addEventListener('pointermove', e => cloth?.light(e.clientX / innerWidth, e.clientY / innerHeight))
new IntersectionObserver(([e]) => cloth?.visible(e.isIntersecting)).observe(pin)
if (!still) setInterval(() => {
  if (!picked && cloth && scrollY < 40 && !document.hidden && !pin.matches(':focus-within') && !pick.matches(':hover')) pickCloth((chosen + 1) % cloths.length)
}, 7000)

// ---- scroll
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const edges = $$('.edge'), drift = $$('.coll .photo'), rows = $$('.four .card')
let prev = scrollY, queued = false
function scroll() {
  queued = false
  const y = scrollY, vh = innerHeight, wide = innerWidth > 900
  const p = clamp((y - stage.offsetTop) / (stage.offsetHeight - vh))
  if (!still) {
    const pull = clamp(p / .86)
    cloth?.progress(pull)
    if (!cloth) flat.style.transform = `translateX(${-pull * 101}%)`
    const fade = clamp(pull * 4.5)
    say.style.opacity = pick.style.opacity = 1 - fade
    say.style.transform = `translateX(${-fade * 90}px)`
    pin.classList.toggle('open', pull > .2)
    pin.style.setProperty('--p', pull)
  }
  const over = y < stage.offsetTop + (still ? vh : (stage.offsetHeight - vh) * .6) - 60
  bar.toggleAttribute('data-over', over)
  bar.classList.toggle('away', y > stage.offsetHeight - 80 && y > prev + 2 ? true : y < prev - 2 || y <= stage.offsetHeight - 80 ? false : bar.classList.contains('away'))
  prev = y
  if (still) return
  for (const e of edges) { const t = e.parentElement.getBoundingClientRect().top; e.style.setProperty('--h', clamp((vh - t) / (vh * .6)).toFixed(3)) }
  for (const d of drift) {
    const r = d.getBoundingClientRect(); if (r.bottom < -100 || r.top > vh + 100) continue
    d.style.setProperty('--y', (((r.top + r.height / 2) / vh - .5) * -6).toFixed(2) + '%')
  }
  rows.forEach((c, i) => {
    const r = c.parentElement.getBoundingClientRect(); if (r.bottom < -200 || r.top > vh + 200) return
    c.style.transform = wide ? `translateY(${((i % 4) * 46 * clamp((r.top - vh * .12) / (vh * .88))).toFixed(1)}px)` : ''
  })
}
const ask = () => { if (!queued) { queued = true; requestAnimationFrame(scroll) } }
addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); scroll()

// ---- things unroll as they arrive
const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target) } }), { threshold: .12 })
$$('.card,.head').forEach(e => seen.observe(e))
requestAnimationFrame(() => root.classList.add('ready'))
