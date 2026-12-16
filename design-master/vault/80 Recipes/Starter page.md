---
type: recipe
keywords: [starter, html, boilerplate, landing page, skeleton, index.html]
source: assets/starter.html
tags: [recipe]
---
# Starter page

A static landing page skeleton wired to the two files above: skip link, sticky header, hero with the product frame composition from [[Hero sections]]. Copy all three files from `assets/` into an empty folder and build from here.

The block below is a copy of `assets/starter.html`; `scripts/check_vault.py` fails if they drift.

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Product name: what it is, for whom</title>
  <meta name="description" content="One sentence: what it is, who it is for, one fact.">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Inter+Tight:wght@600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="tokens.css">
  <link rel="stylesheet" href="motion.css">
  <style>
    *, *::before, *::after { box-sizing: border-box; }
    body { margin: 0; background: var(--bg); color: var(--ink); font: 400 var(--step-0)/1.55 var(--font-text); -webkit-font-smoothing: antialiased; }
    img { max-width: 100%; display: block; }
    .wrap { max-width: var(--container); margin: 0 auto; padding: 0 var(--gutter); }
    .skip { position: absolute; left: -999px; } .skip:focus { left: var(--space-4); top: var(--space-4); }
    header.site { position: sticky; top: 0; z-index: 20; background: color-mix(in srgb, var(--bg) 88%, transparent); backdrop-filter: blur(8px); border-bottom: 1px solid var(--border); }
    header.site .wrap { display: flex; align-items: center; justify-content: space-between; height: 64px; }
    header.site nav { display: flex; gap: var(--space-5); }
    header.site nav a, header.site .brand { color: inherit; text-decoration: none; }
    .btn { display: inline-flex; align-items: center; gap: var(--space-2); height: 44px; padding: 0 var(--space-5); border-radius: var(--radius); background: var(--accent); color: var(--on-accent); font: 600 15px/1 var(--font-text); text-decoration: none; border: 0; cursor: pointer; }
    .btn:hover { background: var(--accent-hover); }
    .btn--ghost { background: transparent; color: var(--ink); box-shadow: inset 0 0 0 1px var(--border); }
    .btn--ghost:hover { background: var(--raised); }
    .hero { min-height: calc(100svh - 64px); display: grid; grid-template-columns: 5fr 7fr; gap: var(--space-8); align-items: center; padding-block: var(--space-8); }
    .hero h1 { font: 700 var(--step-5)/1.02 var(--font-display); letter-spacing: -0.03em; margin: 0 0 var(--space-5); text-wrap: balance; }
    .hero p { font-size: var(--step-1); color: var(--ink-2); max-width: 46ch; margin: 0 0 var(--space-6); }
    .actions { display: flex; gap: var(--space-3); flex-wrap: wrap; }
    .frame { border-radius: var(--radius-lg); background: var(--surface); box-shadow: var(--shadow-3); border: 1px solid var(--border); min-height: 420px; }
    section { padding-block: var(--space-10); }
    @media (max-width: 900px) { .hero { grid-template-columns: 1fr; } header.site nav { display: none; } }
  </style>
</head>
<body>
  <a class="skip" href="#main">Skip to content</a>
  <header class="site"><div class="wrap">
    <a class="brand" href="/" aria-label="Home"><strong>Name</strong></a>
    <nav aria-label="Main"><a class="link" href="#product">Product</a><a class="link" href="#pricing">Pricing</a><a class="link" href="#faq">FAQ</a></nav>
    <a class="btn" href="#start">Start free trial</a>
  </div></header>
  <main id="main">
    <section class="wrap hero" aria-labelledby="h1">
      <div>
        <h1 id="h1" class="dm-lines"><span><span style="--i:0">Category for</span></span><span><span style="--i:1">the buyer</span></span></h1>
        <p data-enter style="--i:3">Lead: what it does, for whom, with one hard fact (a number, a price, a time).</p>
        <div class="actions" data-enter style="--i:4"><a class="btn" href="#start">Verb + object</a><a class="btn btn--ghost" href="#product">See how it works</a></div>
      </div>
      <div class="frame" data-enter style="--i:1" role="img" aria-label="Product interface"><!-- Real product UI built in HTML goes here --></div>
    </section>
  </main>
</body>
</html>
```
