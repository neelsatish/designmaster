// node render.mjs still <t,t,...> [samples] [scale]   → out/still-*.jpg
// node render.mjs film [from] [to] [out.mp4] [samples] → silent video
import http from 'http'; import fs from 'fs'; import path from 'path'; import { spawn, execSync } from 'child_process'; import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
const [, , mode, ...a] = process.argv, entry = process.env.ENTRY || 'film', root = import.meta.dirname, FPS = +(process.env.FPS || 30);
execSync(`npx esbuild src/${entry}.js --bundle --outfile=dist/${entry}.js --loader:.woff2=dataurl --log-level=error`, { cwd: root, stdio: 'inherit' });
const types = { '.js': 'text/javascript', '.html': 'text/html', '.jpg': 'image/jpeg', '.png': 'image/png', '.gltf': 'application/json' };
const srv = http.createServer((q, s) => { const p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') { s.setHeader('content-type', 'text/html'); return s.end(`<canvas></canvas><script>FILM_FPS=${FPS}</script><script src="dist/${entry}.js"></script>`); }
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f)) { s.statusCode = 404; return s.end(); } s.setHeader('content-type', types[path.extname(f)] || 'application/octet-stream'); fs.createReadStream(f).pipe(s); }).listen(0);
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const pg = await b.newPage(); pg.on('console', m => console.log('page:', m.text())); pg.on('pageerror', e => console.log('ERR', e.message));
const scale = mode === 'still' ? +(a[2] || .5) : +(process.env.SCALE || 1);
await pg.goto(`http://localhost:${srv.address().port}/`); await pg.evaluate(s => boot(s), scale);
const grab = async (i, n) => Buffer.from((await pg.evaluate(([i, n]) => shot(i, n), [i, n])).split(',')[1], 'base64');
fs.mkdirSync(root + '/out', { recursive: true });
if (mode === 'still') for (const t of a[0].split(',')) { const s = Date.now(); fs.writeFileSync(`${root}/out/still-${(+t).toFixed(2).padStart(5, '0')}.jpg`, await grab(Math.round(t * FPS), +(a[1] || 6))); console.log(t, Date.now() - s, 'ms'); }
else { const from = +(a[0] || 0), to = +a[1], out = a[2] || 'out/silent.mp4', n = +(a[3] || 0);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', FPS, '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-crf', '15', '-preset', 'medium', '-vf', 'scale=in_range=pc:out_range=tv:out_color_matrix=bt709', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', out], { cwd: root, stdio: ['pipe', 'inherit', 'inherit'] });
  const s = Date.now(); for (let i = Math.round(from * FPS); i < Math.round(to * FPS); i++) { const f = await grab(i, n); if (!ff.stdin.write(f)) await new Promise(r => ff.stdin.once('drain', r)); if (i % 60 === 0) console.log(i, ((Date.now() - s) / 1000).toFixed(0) + 's'); }
  ff.stdin.end(); await new Promise(r => ff.on('close', r)); }
await b.close(); srv.close();
