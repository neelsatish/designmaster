"""Music and sound effects for the film, all synthesised: python3 audio.py out/mix.wav
120 BPM (beat 0.5 s). Event times match src/film.js, so change them in both places."""
import sys, numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
from scipy.io import wavfile
SR, DUR = 48000, 36.0
N = int(SR * DUR); rnd = np.random.default_rng(7)
bus = {k: np.zeros((N + SR * 4, 2)) for k in ('kick', 'drums', 'bass', 'music', 'fx', 'rev')}
T = lambda d: np.arange(int(d * SR)) / SR
f = lambda m: 440 * 2 ** ((m - 69) / 12)
def filt(x, lo=None, hi=None, o=2):
    if lo: x = sosfilt(butter(o, lo, 'hp', fs=SR, output='sos'), x, axis=0)
    if hi: x = sosfilt(butter(o, hi, 'lp', fs=SR, output='sos'), x, axis=0)
    return x
def put(b, t, x, g=1., pan=0., rev=0.):
    i = int(round(t * SR))
    if i < 0: x = x[-i:]; i = 0
    s = np.stack([x * np.cos((pan + 1) * np.pi / 4), x * np.sin((pan + 1) * np.pi / 4)], 1) * 1.414 * g if x.ndim == 1 else x * g
    e = min(len(bus[b]), i + len(s)); bus[b][i:e] += s[:e - i]
    if rev: bus['rev'][i:e] += s[:e - i] * rev
fade = lambda x, a=.003, r=.01: x * np.minimum(1, np.arange(len(x)) / (a * SR)) * np.minimum(1, (len(x) - np.arange(len(x))) / (r * SR))
noise = lambda d: rnd.standard_normal(int(d * SR))

# ---- instruments ----
def marimba(m, v=1.):
    t = T(1.1); w = f(m) * 2 * np.pi * t
    return fade(np.sin(w) * np.exp(-t * 5) + .32 * v * np.sin(3.93 * w) * np.exp(-t * 16) + .12 * v * np.sin(9.2 * w) * np.exp(-t * 40) + .05 * filt(noise(1.1), 1500, 6000) * np.exp(-t * 180), .001) * v
def pluck(m, d=.4, br=1.):   # saw with a closing filter, built additively
    t = T(d); x = np.zeros_like(t)
    for det in (-.06, .05):
        for h in range(1, 22):
            fr = f(m + det) * h
            if fr > 12000: break
            x += np.sin(2 * np.pi * fr * t + h) / h * np.exp(-t * (3 + h * 1.5 / br))
    return fade(x, .002, .03) * .5
def pad(ms, d):
    t = T(d); L = np.zeros_like(t); R = np.zeros_like(t)
    for m in ms:
        for k, det in enumerate((-.09, .02, .1)):
            for h in range(1, 7):
                s = np.sin(2 * np.pi * f(m + det) * h * t + rnd.random() * 6) / h ** 1.7
                if k != 0: L += s
                if k != 2: R += s
    e = np.minimum(1, t / .25) * np.minimum(1, (d - t) / .3); return np.stack([L, R], 1) * e[:, None] * .1
def bass(m, d=.23):
    t = T(d); w = 2 * np.pi * f(m) * t
    return fade(np.tanh(1.7 * (np.sin(w) + .45 * np.sin(2 * w) * np.exp(-t * 9) + .4 * np.sin(3 * w) * np.exp(-t * 8) + .2 * np.sin(5 * w) * np.exp(-t * 14))), .004, .03) * .7
def kick():
    t = T(.34); return fade(np.tanh(1.5 * np.sin(2 * np.pi * (47 * t + 118 * (1 - np.exp(-t * 38)) / 38)) * np.exp(-t * 9)) + .25 * filt(noise(.34), 2000) * np.exp(-t * 300), .0005)
def clap():
    t = T(.25); e = sum(np.where(t >= a, np.exp(-(t - a) * k), 0) for a, k in ((0, 160), (.011, 160), (.023, 26))); return filt(noise(.25), 900, 7500) * e * .5
def snap():
    t = T(.12); return (filt(noise(.12), 1700, 5200) * np.exp(-t * 75) + .3 * np.sin(2 * np.pi * 2300 * t) * np.exp(-t * 90)) * .7
hat = lambda d=.05: filt(noise(d + .03), 7500) * np.exp(-T(d + .03) / d * 3.2) * .3
def shaker(): t = T(.08); return filt(noise(.08), 5200, 12000) * np.sin(np.pi * t / .08) ** 2 * .22

# ---- effects ----
def whoosh(d=.6, lo=300, hi=5000, peak=.6):
    n = noise(d); t = T(d) / d; e = np.where(t < peak, (t / peak) ** 2.2, ((1 - t) / (1 - peak)) ** 1.5); out = np.zeros_like(n); B = 14
    fr = np.geomspace(lo, hi, B); c = np.where(t < peak, t / peak, 1 - .7 * (t - peak) / (1 - peak))
    for i, fq in enumerate(fr): out += filt(n, fq * .8, min(fq * 1.25, 20000), 1) * np.exp(-((i / (B - 1) - c) / .22) ** 2)
    return out * e * .75
def paper(d=.12, br=1.):
    t = T(d); g = np.repeat(rnd.random(int(d * 420) + 1) ** 2.2, SR // 420 + 1)[:len(t)]; return fade(filt(noise(d), 1400 * br, 9000) * g * np.sin(np.pi * np.minimum(1, t / d)) ** .6, .002) * .8
def slap(br=1.):
    t = T(.16); return filt(noise(.16), 500, 4200 * br) * np.exp(-t * 60) * .8 + np.sin(2 * np.pi * (150 * t - 200 * t * t)) * np.exp(-t * 38) * .7
def thud(m, body=1., metal=0.):
    t = T(.5); x = np.sin(2 * np.pi * (f(m) * t + 10 * (1 - np.exp(-t * 50)) / 5)) * np.exp(-t * 15) * body + filt(noise(.5), 150, 1800) * np.exp(-t * 48) * .7
    for k in (5.4, 8.9, 13.3): x += metal * .16 * np.sin(2 * np.pi * f(m) * k * t) * np.exp(-t * 10)
    return fade(x, .001)
def click(p=1., v=1.):
    t = T(.05); return (filt(noise(.05), 1800 * p, 9000) * np.exp(-t * 320) + .4 * np.sin(2 * np.pi * 1150 * p * t) * np.exp(-t * 130)) * v
def bell(m, d=1.4, v=1.):
    t = T(d); w = 2 * np.pi * f(m) * t; return fade(sum(a * np.sin(r * w) * np.exp(-t * k) for r, a, k in ((1, 1, 3.2), (2, .5, 4.5), (3.01, .22, 7), (5.4, .1, 13)))) * .5 * v
def shutter(open_=False):
    t = T(.1); x = filt(noise(.1), 900, 7000) * np.exp(-t * 85) + .6 * np.sin(2 * np.pi * (420 if open_ else 300) * t) * np.exp(-t * 70); y = np.zeros(int(.16 * SR)); y[:len(x)] += x; o = int(.034 * SR); y[o:o + len(x)] += .55 * x; return y
def twang(m):
    d = 1.2; p = int(SR / f(m)); b = rnd.uniform(-1, 1, p); o = np.empty(int(d * SR)); 
    for i in range(0, len(o), p): c = min(p, len(o) - i); o[i:i + c] = b[:c]; b = .5 * (b + np.roll(b, 1)) * .994
    return filt(o, 120) * .5

# ---- music: Dmaj9 | Bm7 | Gmaj9 | A6, two seconds each ----
CH = [([62, 66, 69, 73, 76], 38), ([62, 66, 69, 71, 74], 35), ([59, 62, 66, 67, 69], 31), ([61, 64, 66, 69, 73], 33)]
MOT = [(0, 78), (.75, 81), (1, 78), (1.5, 74), (2, 76), (2.75, 78), (3.5, 73)]   # the tag's tune, in beats
def chord(t0): return CH[int(round(t0 / 2)) % 4]
def tune(t0, tr, g, bars=1, sub=None):
    for q, m in MOT:
        if sub is None or q in sub: put('music', t0 + q * .5, marimba(m + tr), g, .25 * np.sin(q * 2), .35)
# 0-4 s: snaps and marimba alone
for b in (0, 1):
    ch, r = CH[b * 2]; tune(b * 2, 0, .17)
    for i, m in enumerate(ch[:4]): put('music', b * 2 + .02 * i, marimba(m - 12, .8), .15, -.2, .3)
    for q in (1, 3): put('drums', b * 2 + q * .5, snap(), .30, .15, .35)
    put('bass', b * 2, bass(r, .9) * np.exp(-T(.9) * 2.4), .42)
# 4-9.4 s: it piles up, getting busier
for k in range(3):
    t0 = 4 + k * 2; ch, r = CH[(k + 1) % 4]
    for e in range(8):
        t = t0 + e * .25
        if t >= 9.4: break
        put('bass', t, bass(r + (12 if e % 4 == 3 else 0), .16), .42 + .04 * k)
        if k or e % 2: put('music', t, pluck(ch[e * 2 % 5], .22, .5 + .35 * k), .09 + .03 * k, .4 * (-1) ** e, .2)
        if e % 2 == 0 and k: put('kick', t, kick(), .5)
    for e in range(16):
        t = t0 + e * .125
        if t < 9.4 and (e % 2 == 0 or k == 2): put('drums', t, hat(.03), .16 + .10 * k + .06 * (e % 4 == 0), .2)
    for q in (1, 3):
        if t0 + q * .5 < 9.4: put('drums', t0 + q * .5, snap(), .32, 0, .3)
r_ = T(1.9); put('music', 7.55, fade(sum(np.sin(2 * np.pi * np.cumsum(f(50 + s) * 2 ** (r_ / 1.9 * 1.)) / SR) for s in (0, .12, 7)) * (r_ / 1.9) ** 2.5), .11, 0, .4)
# grooves: 10-20 full, 20.5-25 light, 26-30 full with the tune on top
def groove(a, b, full=True, lead=False):
    t0 = a
    while t0 < b - .01:
        ch, r = chord(t0 - a)
        for e in range(8):
            t = t0 + e * .25
            if t >= b: break
            if full:
                if e % 2 == 0: put('kick', t, kick(), .95)
                if e in (0, 3, 4, 6, 7): put('bass', t, bass(r + (12 if e in (3, 7) else 0)), .62)
                if e in (1, 3, 6):
                    for i, m in enumerate(ch): put('music', t, pluck(m, .34, 1.4), .085, -.6 + .3 * i, .22)
            else:
                if e in (0, 5): put('kick', t, kick(), .7)
                if e in (0, 5, 6): put('bass', t, bass(r, .3), .5)
            put('drums', t + .125, hat(.03), .28 if full else .16, .25); put('drums', t, shaker(), .5 if full else .35, -.3)
            if e % 2 and full: put('drums', t, hat(.10), .36, .1)
        for q in (1, 3):
            if t0 + q * .5 < b: put('drums', t0 + q * .5, clap() if full else snap(), .62 if full else .34, 0, .22)
        d = min(2., b - t0); put('music', t0, pad([m - (0 if full else 12) for m in ch[:4]], d), .28 if full else .34, rev=.3)
        if lead: tune(t0, 0, .34); tune(t0, -12, .16)
        elif not full: tune(t0, 0, .17)
        t0 += 2
groove(10, 20); groove(20.5, 25, False); groove(26, 30, True, True)
for t0 in (10, 12, 14, 18): tune(t0, 0, .24, sub=(0, .75, 1, 1.5) if t0 != 10 else None)
for t, g in ((10, .5), (26, .36), (31, .42)): x = filt(noise(1.8), 4500) * np.exp(-T(1.8) * 2.6); put('drums', t, fade(x, .001, .6), g * .32, 0, .3)   # crash
for i, e in enumerate(np.linspace(0, .875, 8)): put('drums', 25 + e, snap(), .10 + .035 * i, 0, .2)
# 31 s: last chord, then the tune once more, slowly
for i, m in enumerate([38, 50, 57, 62, 66, 69, 73]): put('music', 31 + .012 * i, bell(m + 12, 3.6) if i > 2 else pluck(m, 1.6, .8) * 1.4, .15, -.4 + .13 * i, .5)
put('kick', 31, kick(), 1.); put('bass', 31, bass(38, 1.8) * np.exp(-T(1.8) * 1.6), .7); put('music', 31, pad([62, 66, 69, 73], 4.4) * np.linspace(1, 0, int(4.4 * SR))[:, None] ** 1.2, .34, rev=.4)
for q, m in ((2, 78), (3, 81), (4, 78), (5, 74), (7, 86)): put('music', 31 + q * .5, marimba(m), .30, .1, .55)

# ---- effects on picture ----
put('fx', -.05, whoosh(.45, 400, 3500, .7), .35, .5); put('fx', .33, twang(50), .16, .5, .3); put('fx', .55, paper(.1), .3, .5)
for i in range(17): put('fx', 1.45 + i * .082 + rnd.random() * .02, paper(.05 + rnd.random() * .03, 1.6), .20, .45)   # pen on card
put('fx', 3.75, whoosh(.8, 200, 2600, .5), .4)
for t, p, m, b, mt in ((4.5, -.45, 40, 1.1, .3), (5, .4, 52, .7, 1.), (5.5, -.35, 36, 1.3, .2), (6, .65, 57, .5, 1.1), (6.5, -.25, 45, .9, .1), (6.75, .35, 43, 1., .6), (7, .55, 50, .7, .1), (7.25, -.7, 41, 1., .1)):
    put('fx', t, thud(m, b, mt), .62, p, .22); put('fx', t + .03, paper(.09), .2, p)
put('fx', 6.02, sum(bell(m, .5) * (1 + np.sign(np.sin(2 * np.pi * 26 * T(.5)))) for m in (88, 91)), .05, .65, .2)   # the clock lands on its bells
M = 108
for i in range(M): t = 6.9 + 2.45 * (i / M) ** .62; put('fx', t - .03, paper(.07 + .05 * rnd.random(), .8 + rnd.random() * .7), .10 + .16 * i / M, rnd.uniform(-.8, .8), .08)
put('fx', 9.47, slap(1.3), .5, 0, .3); 
for i in range(7): put('fx', 9.66 + i * .045, paper(.03, 1.5), .10 + .02 * i)
put('fx', 9.98, whoosh(.9, 250, 7000, .12), .42, 0, .3); put('fx', 10, thud(29, 1.5), .6, 0, .2)
for i in range(26): put('fx', 10 + .55 * rnd.random() ** 1.6, paper(.12, 1.1), .24, rnd.uniform(-1, 1), .15)
for i in range(4): put('fx', 10.12 + i * i * .055 + i * .06, whoosh(.16, 700, 3500, .5), .22, .1 + .15 * i)
put('fx', 10.95, twang(57), .14, .6, .3); put('fx', 12.25, whoosh(.7, 250, 3500, .7), .34, .2)
for k in range(8): put('fx', 12.55 + k * .07 + .33, slap(1.2), .26, -.2 + .12 * k, .1)
put('fx', 12.96, slap(1.5), .5, -.1, .15)
put('fx', 15, click(), .55, -.1); put('fx', 15.05, whoosh(.8, 300, 1800, .5), .22, .1); put('fx', 15.97, slap(1.1), .62, .3, .15); put('fx', 15.85, whoosh(.7, 200, 2400, .6), .3)
for t, m in ((16.5, 81), (17, 83), (17.5, 86)): put('fx', t, click(1.2), .5, .1); put('fx', t + .02, marimba(m), .34, .1, .3)
put('fx', 17.6, whoosh(.7, 200, 2400, .5), .28); put('fx', 18, click(), .5, .2); put('fx', 18.1, whoosh(.75, 300, 1800, .5), .22, .4); put('fx', 18.97, slap(1.1), .66, .5, .15)
for i, m in enumerate((81, 86)): put('fx', 19.25 + i * .09, bell(m, .9), .24, .5, .35)
put('fx', 19.9, whoosh(.85, 150, 6500, .75), .5, 0, .2); put('fx', 20.42, thud(38, 1.1), .4, 0, .3); put('fx', 20.45, whoosh(.6, 300, 2600, .4), .32, .4)
bz = np.sin(2 * np.pi * 165 * T(.32)) * (.6 + .4 * np.sin(2 * np.pi * 50 * T(.32))); put('fx', 21.47, fade(filt(np.tanh(3 * bz), 120, 1500), .01, .05), .20, .4)
for i, m in enumerate((86, 90, 93)): put('fx', 21.5 + i * .08, bell(m, 1.1), .20, .4, .4)
put('fx', 23, click(.8), .7, .35); 
for i, m in enumerate((74, 78, 81, 86)): put('fx', 23.2 + i * .06, bell(m, 1.2), .24, .35, .4)
put('fx', 24, marimba(83), .3, .45, .3); put('fx', 24.05, marimba(78), .26, .45, .3)
put('fx', 24.9, whoosh(.45, 400, 3800, .5), .5, .5); put('fx', 25.25, whoosh(.55, 200, 6000, .85), .5, .1, .2); put('fx', 25.73, slap(1.), .6, 0, .3); put('fx', 25.95, whoosh(1.0, 250, 4200, .45), .5)
for i in range(8): t = 28 + (i // 2) * .25 + (i % 2) * .125; put('fx', t, paper(.08, 1.3), .28, [-.1, .3, .6][i % 3], .1); put('fx', t + .2, marimba([86, 88, 90, 93][i // 2], .9), .13, [-.1, .3, .6][i % 3], .4)
put('fx', 28, click(.6), .5, 0); put('fx', 28.01, fade(np.sin(2 * np.pi * 988 * T(.16))), .05, 0, .3)     # TV comes on
put('fx', 29.95, whoosh(.85, 200, 5000, .75), .42); w = T(.75); put('fx', 29.95, fade(np.sin(2 * np.pi * np.cumsum(180 + 900 * (w / .75) ** 2) / SR) * (w / .75) ** 2), .07, 0, .3)
put('fx', 30.84, shutter(), 1.25, 0, .25); put('fx', 31.0, shutter(True), .95, 0, .3); put('fx', 31.12, twang(50), .16, .6, .3)

# ---- mix ----
ir_t = T(1.7); ir = np.stack([filt(noise(1.7), 250, 7000) for _ in 'LR'], 1) * np.exp(-ir_t * 4.2)[:, None]; ir[:int(.012 * SR)] = 0; ir /= np.sqrt((ir ** 2).sum(0))
wet = np.stack([fftconvolve(bus['rev'][:, c], ir[:, c])[:len(bus['rev'])] for c in (0, 1)], 1)
env = lambda x, a, r: sosfilt(butter(1, 1 / (2 * np.pi * r), 'lp', fs=SR, output='sos'), np.abs(x).max(1))
kd = np.clip(env(bus['kick'], 0, .05) * 3.2, 0, 1)[:, None]; fd = np.clip(env(bus['fx'], 0, .09) * 3., 0, 1)[:, None]
mus = bus['music'] * (1.75 - .8 * kd) + bus['bass'] * (.62 - .3 * kd)
mix = (mus + bus['drums'] * 2.3 + bus['kick'] * .68) * (1 - .30 * fd) + bus['fx'] * .8 + wet * .55
mix = filt(mix[:N], 28); mix *= np.minimum(1, (N - np.arange(N)) / (1.1 * SR))[:, None]
mix = np.tanh(mix / np.percentile(np.abs(mix), 99.7) * .9) * .74
for a in range(0, 36, 2): s = mix[a * SR:(a + 2) * SR]; print(a, 'rms %.1f dB' % (20 * np.log10(np.sqrt((s ** 2).mean()) + 1e-9)), {k: round(float(np.sqrt((v[a * SR:(a + 2) * SR] ** 2).mean())), 3) for k, v in bus.items()})
bands = [30, 60, 120, 250, 500, 1000, 2000, 4000, 8000, 16000]
for nm, a, b in (('intro', 0, 4), ('pile-up', 4, 9), ('groove', 12, 20), ('light', 21, 25), ('finale', 26, 30)):
    P = np.abs(np.fft.rfft(mix[a * SR:b * SR].mean(1))) ** 2; q = np.fft.rfftfreq((b - a) * SR, 1 / SR); e = [P[(q >= l) & (q < h)].sum() for l, h in zip(bands, bands[1:])]
    print(nm, ' '.join('%d:%.0f' % (l, 10 * np.log10(v / sum(e))) for l, v in zip(bands, e)))
wavfile.write(sys.argv[1], SR, (mix * 32767).astype(np.int16))
