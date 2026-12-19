// Capturas de prueba: node pruebas/foto.mjs <url> <carpeta>
import { chromium } from 'playwright-core';
const [, , url, out] = process.argv;
const b = await chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const abrir = async ([n, w, h]) => {
  const c = await b.newContext({ viewport: { width: w, height: h }, isMobile: n === 'cel', hasTouch: n === 'cel' });
  const p = await c.newPage();
  p.on('console', m => ['error', 'warning'].includes(m.type()) && console.log(n, m.text().slice(0, 400)));
  p.on('pageerror', e => console.log('ERROR', n, e.message));
  await p.goto(url); await p.waitForSelector('#escena.lista', { timeout: 15000 }).catch(() => console.log('ERROR', n, 'el 3D no arrancó'));
  await p.waitForTimeout(900);
  const tops = await p.evaluate(() => [...document.querySelectorAll('[data-paso]')].map(s => [s.getBoundingClientRect().top + scrollY, s.offsetHeight - innerHeight]));
  const ys = [0, tops[0][1] * .5, ...tops.slice(1, 5).flatMap(([a, l]) => [a + l * .08, a + l * .75]), tops[5][0] - h * .5, 1e6];
  for (let i = 0; i < ys.length; i++) {
    await p.evaluate(y => scrollTo({ top: y, behavior: 'instant' }), ys[i]); await p.waitForTimeout(1000);
    await p.screenshot({ path: `${out}/${n}-${String(i).padStart(2, '0')}.png` });
  }
  return [n, p];
};
const paginas = await Promise.all([['pc', 1440, 810], ['cel', 390, 844]].map(abrir));
for (const [n, p] of paginas) { // los fps se miden de uno en uno
  await p.bringToFront();
  console.log(n, await p.evaluate(async () => {
    let k = 0; const t = performance.now(); while (performance.now() - t < 2000) { await new Promise(requestAnimationFrame); k++; }
    return `${k / 2} fps, desborde ${document.documentElement.scrollWidth - innerWidth}px`;
  }));
}
await b.close();
