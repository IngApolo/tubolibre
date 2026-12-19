// Capturas de prueba: node pruebas/foto.mjs <url> <carpeta>
import { chromium } from 'playwright-core';
const [, , url, out] = process.argv;
const b = await chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });
// puntos: [selector, fracción del alto de la sección]
const puntos = [['#inicio', 0], ['#inicio', .3], ['#servicios', .05], ['#banos', .3], ['#cocina', .05], ['#cajas', .1], ['#comparar', 0], ['#pasos', .1],
  ['#herramientas', .04], ['#herramientas', .25], ['#herramientas+section', .12], ['#herramientas+section+section', .1], ['#zonas', 0], ['#senales', 0], ['#contacto', 0], ['.pie', 0]];
const abrir = async ([n, w, h]) => {
  const c = await b.newContext({ viewport: { width: w, height: h }, isMobile: n === 'cel', hasTouch: n === 'cel' });
  const p = await c.newPage();
  p.on('console', m => ['error', 'warning'].includes(m.type()) && console.log(n, m.text().slice(0, 400)));
  p.on('pageerror', e => console.log('ERROR', n, e.message));
  p.on('response', r => r.status() >= 400 && console.log(n, r.status(), r.url()));
  await p.goto(url); await p.waitForSelector('#escena.lista', { timeout: 15000 }).catch(() => console.log('ERROR', n, 'el 3D no arrancó'));
  await p.waitForTimeout(900);
  for (let i = 0; i < puntos.length; i++) {
    await p.evaluate(([s, f]) => { const e = document.querySelector(s), r = e.getBoundingClientRect(); scrollTo({ top: r.top + scrollY + r.height * f, behavior: 'instant' }); }, puntos[i]);
    await p.waitForTimeout(900); await p.screenshot({ path: `${out}/${n}-${String(i).padStart(2, '0')}.png` });
  }
  return [n, p];
};
const paginas = await Promise.all([['pc', 1440, 810], ['cel', 390, 844]].map(abrir));
for (const [n, p] of paginas) { // los fps se miden de uno en uno
  await p.bringToFront(); await p.evaluate(() => document.querySelector('#cocina').scrollIntoView({ behavior: 'instant' }));
  console.log(n, await p.evaluate(async () => {
    let k = 0; const t = performance.now(); while (performance.now() - t < 2000) { await new Promise(requestAnimationFrame); k++; }
    return `${k / 2} fps, desborde ${document.documentElement.scrollWidth - innerWidth}px`;
  }));
}
await b.close();
