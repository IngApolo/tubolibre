// Comprueba enlaces, menú, comparador y formulario: node pruebas/uso.mjs <url>
import { chromium } from 'playwright-core';
const b = await chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] }), url = process.argv[2];
const ok = (n, v) => { console.log(v ? 'bien ' : 'FALLA', n); if (!v) process.exitCode = 1; };
const pc = await b.newPage({ viewport: { width: 1200, height: 630 } }); pc.setDefaultTimeout(8000); await pc.goto(url); await pc.waitForSelector('#escena.lista'); await pc.waitForTimeout(1200);
await pc.screenshot({ path: 'public/compartir.jpg', type: 'jpeg', quality: 86 });
const wa = await pc.$$eval('[data-donde],[data-mensaje]', a => a.map(x => x.href)); ok('enlaces de WhatsApp: ' + wa.length, wa.length > 10 && wa.every(h => h.startsWith('https://wa.me/593988275501?text=Hola')));
ok('anclas', await pc.$$eval('a[href^="#"]', a => a.every(x => document.querySelector(x.hash))));
await pc.locator('#comparar').evaluate(e => e.scrollIntoView({ behavior: 'instant' })); await pc.mouse.click(300, 400); await pc.waitForTimeout(200);
const c = parseFloat(await pc.$eval('#comparar', e => e.style.getPropertyValue('--c'))); ok('comparador al hacer clic: ' + c, Math.abs(c - 25) < 4);
await pc.locator('input[value="la caja de revisión"]').click(); await pc.locator('input[value="los valles"]').click();
ok('mensaje del formulario', (await pc.textContent('#mensaje')) === 'Hola TuboLibre, tengo un problema en la caja de revisión. Estoy en los valles.');
const cel = await b.newPage({ viewport: { width: 390, height: 844 } }); await cel.goto(url); await cel.click('#abrir'); ok('menú abre', await cel.isVisible('#menu a'));
await cel.click('#menu a[href="#zonas"]'); await cel.waitForTimeout(2500); ok('menú lleva a zonas y se cierra', !(await cel.isVisible('#menu a')) && Math.abs(await cel.$eval('#zonas', e => e.getBoundingClientRect().top)) < 5);
await b.close();
