// Genera public/img/tapado.png y limpio.png con vite dev abierto: node pruebas/interior.mjs <url> <carpeta>
import { chromium } from 'playwright-core';
const [, , url, out] = process.argv;
const b = await chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });
await Promise.all([['tapado', '?sucio=1'], ['limpio', '']].map(async ([n, q]) => {
  const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
  p.on('pageerror', e => console.log(n, e.message)); p.on('console', m => m.type() === 'error' && console.log(n, m.text()));
  await p.goto(url + 'pruebas/interior.html' + q); await p.waitForFunction(() => document.title === 'listo', null, { timeout: 30000 });
  await p.screenshot({ path: `${out}/${n}.png` });
}));
await b.close();
