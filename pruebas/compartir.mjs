// Genera public/compartir.jpg (vista previa del enlace): node pruebas/compartir.mjs <url>
import { chromium } from 'playwright-core';
const b = await chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
await p.goto(process.argv[2]); await p.waitForSelector('#escena.lista'); await p.waitForTimeout(1500);
console.log((await p.$$eval('a[href*="wa.me"]', a => a.map(x => decodeURIComponent(x.href)))).join('\n'));
await p.screenshot({ path: 'public/compartir.jpg', type: 'jpeg', quality: 86 });
await b.close();
