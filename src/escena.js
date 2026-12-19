// La cámara baja en espiral por la bajante de la casa, al ritmo del scroll
import * as THREE from 'three';
import { ligero, V, M, clamp, suave, tramo, mix, cil, anillo, tuboVidrio, piezaLogo, ola, reloj } from './piezas.js';
import { terraza, bano, cocina, revision } from './pisos.js';
import { sonda, boquilla, camara } from './herramientas.js';

const Y_HEROE = 10, PISOS = [2, -5, -12, -19], GIRO = Math.PI / 2;
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;

export async function iniciar() {
  const lienzo = document.getElementById('escena');
  const r = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true, powerPreference: 'high-performance' });
  r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.05;
  r.shadowMap.enabled = true;
  const esc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .5, 200);

  // Estudio de luz propio: techo blanco, rebote naranja, borde celeste
  const est = new THREE.Scene(); est.background = new THREE.Color('#b3aaa4');
  const foco = (c, i, w, h, p) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide }));
    m.position.copy(p); m.lookAt(0, 0, 0); est.add(m);
  };
  foco('#ffffff', 7, 8, 8, V(0, 9, 2)); foco('#ffffff', 9, 2, 9, V(-8, 2, 4)); foco('#bfe9ff', 8, 1.6, 9, V(8, 1, -3));
  foco('#ffffff', 5, 3, 6, V(5, 3, 8)); foco('#ff7a20', 1.2, 14, 14, V(0, -9, 0)); foco('#9fdcff', 5, 5, 4, V(-3, 2, -9));
  esc.environment = new THREE.PMREMGenerator(r).fromScene(est, .03).texture; esc.environmentIntensity = .75;

  const sol = new THREE.DirectionalLight('#fff3e6', 2.4); sol.castShadow = true; sol.shadow.mapSize.setScalar(ligero ? 512 : 1024); sol.shadow.bias = -.0006; sol.shadow.normalBias = .03;
  Object.assign(sol.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 40 }); sol.shadow.camera.updateProjectionMatrix(); esc.add(sol, sol.target);

  const pieza = piezaLogo(), agua = ola(), heroe = new THREE.Group(); heroe.add(pieza.g, agua); heroe.position.y = Y_HEROE; esc.add(heroe);

  // Bajante: un solo tubo de arriba hasta la caja de revisión
  const yFin = PISOS[3] - 1.35, baj = new THREE.Group(); esc.add(baj);
  const bajante = tuboVidrio(baj, [V(0, Y_HEROE - 2), V(0, yFin), V(2, yFin - .15)], .42, { codo: .8 });
  baj.add(anillo(bajante.ruta, .999, .52, .25));
  for (let y = Y_HEROE - 2.6; y > yFin + 1; y -= 3.5) if (!PISOS.some(p => Math.abs(y - (p - 2.9)) < 1)) baj.add(cil(.5, .5, .22, M.marino, V(0, y), 48));

  const niveles = [], pendientes = [terraza, bano, cocina, revision].map((hacer, i) => async () => {
    const g = new THREE.Group(); g.rotation.y = GIRO * (i + 1); const mover = hacer(g, PISOS[i]);
    await r.compileAsync(g, cam, esc); niveles.push({ g, mover }); esc.add(g);
  });

  // Herramientas: viven lejos de la casa y entran con su sección
  const X_TALLER = 80, taller = [];
  const armarTaller = () => {
    const tx = new THREE.TextureLoader().load('./img/tapado.webp'); tx.colorSpace = THREE.SRGBColorSpace;
    return [sonda, boquilla, () => camara(tx)].map(hacer => async () => { const h = hacer(); h.g.position.x = X_TALLER; await r.compileAsync(h.g, cam, esc); h.g.visible = false; esc.add(h.g); taller.push(h); });
  };
  // 0: la casa, 1: herramientas, 2: casa completa. El cambio ocurre con el 3D tapado
  const zona = t => t < 4.8 ? 0 : t < 7.8 ? 1 : 2;
  const tapas = [...document.querySelectorAll('.cuerpo')];

  const pasos = [...document.querySelectorAll('[data-paso]')];
  let W = 1, H = 1, marcas = [], cuadros = [];
  const armar = () => {
    W = lienzo.clientWidth; H = lienzo.clientHeight;
    const vertical = W / H < 1 || W <= 820, ancho = vertical ? clamp(W / H, .4, 1) : 1, vh = innerHeight;
    r.setPixelRatio(Math.min(devicePixelRatio, ligero ? 1.5 : 1.7)); r.setSize(W, H, false); cam.aspect = W / H;
    // marcas: posición de scroll -> tiempo. Paso i quieto de i a i+.6, traslado de i+.6 a i+1
    marcas = [];
    pasos.forEach((s, i) => {
      const a = s.getBoundingClientRect().top + scrollY, ultimo = i === pasos.length - 1;
      if (ultimo) marcas.push([Math.min(a, document.documentElement.scrollHeight - vh), i]);
      else {
        const fin = a + Math.max(1, s.offsetHeight - vh), sig = pasos[i + 1].getBoundingClientRect().top + scrollY;
        marcas.push([a, i], [fin, i + .6]);
        if (sig - fin - vh >= vh) marcas.push([fin + vh, i + .7], [sig - vh, i + .9]);
      }
    });
    const dH = vertical ? 9.6 / ancho : 11.5, dN = vertical ? 11.2 / ancho : Math.max(14.2, 21 / (W / H));
    const sx = vertical ? 0 : .19, sy = vertical ? .15 : 0, hy = vertical ? -.035 : -.1;
    cuadros = [
      { t: 0, x: 0, y: Y_HEROE - .1, a: GIRO, az: -.28, el: .1, d: dH, sx: 0, sy: hy },
      { t: .6, x: 0, y: Y_HEROE - .4, a: GIRO, az: .3, el: .2, d: dH, sx: 0, sy: hy },
    ];
    for (let i = 1; i <= 4; i++) {
      const a = GIRO * i, base = { x: i === 4 ? 3.1 : 2.7, y: PISOS[i - 1] + [-.75, -.1, -.1, -.75][i - 1], a, sx, sy };
      cuadros.push({ ...base, t: i, az: a - .42, el: .2, d: dN }, { ...base, t: i + .6, az: a + .36, el: .13, d: dN * .95 });
    }
    for (let i = 5; i <= 7; i++) {
      const b = { x: 0, ox: X_TALLER, y: 0, a: 0, az: 0, el: .17, d: vertical ? 11.5 / ancho : Math.max(12.5, 19 / (W / H)), sx, sy: vertical ? .13 : -.03 };
      cuadros.push({ ...b, t: i }, { ...b, t: i + .6 });
    }
    cuadros.push({ t: 8, x: 0, y: -5.2, a: GIRO * 5, az: GIRO * 5 + .5, el: .2, d: vertical ? 92 : 68, sx: vertical ? 0 : .25, sy: vertical ? .24 : 0 });
  };
  const leer = () => {
    const y = scrollY; if (y <= marcas[0][0]) return 0;
    for (let i = 1; i < marcas.length; i++) if (y < marcas[i][0]) { const [a, ta] = marcas[i - 1], [b, tb] = marcas[i]; return mix(ta, tb, (y - a) / (b - a)); }
    return pasos.length - 1;
  };
  const centro = V(0, 0), dir = V(0, 0);
  const poner = t => {
    t = [clamp(t, 0, 4.6), clamp(t, 5, 7.6), 8][zona(t)];
    let i = 0; while (i < cuadros.length - 2 && t >= cuadros[i + 1].t) i++;
    const A = cuadros[i], B = cuadros[i + 1], q = clamp((t - A.t) / (B.t - A.t)), e = i % 2 ? suave(q) : q, m = k => mix(A[k], B[k], e);
    // el foco gira alrededor de la bajante en vez de atravesarla
    const a = m('a'), x = m('x'), az = m('az') + Math.sin(reloj.value * .3) * .8 * (t === 8), el = m('el');
    centro.set((A.ox || 0) * (t < 8) + Math.cos(a) * x, m('y'), -Math.sin(a) * x);
    dir.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
    cam.position.copy(centro).addScaledVector(dir, m('d')); cam.lookAt(centro);
    cam.setViewOffset(W, H, -m('sx') * W, m('sy') * H, W, H);
    sol.target.position.copy(centro); sol.position.copy(centro).add(V(Math.sin(az - .5) * 12, 12, Math.cos(az - .5) * 12));
  };

  let t = 0, antes = performance.now();
  const en = i => (Y_HEROE - 2 - (PISOS[i - 1] - 2.9)) / bajante.largo;
  const dibujar = ahora => {
    if (ligero && ahora - antes < 30 && Math.abs(leer() - t) < .001) return; // quieto: 30 cuadros en celular
    const dt = Math.min(.05, (ahora - antes) / 1000); antes = ahora;
    if (!quieto) reloj.value += dt;
    const T = reloj.value, meta = leer();
    t = quieto || zona(t) !== zona(meta) || Math.abs(meta - t) > 3 ? meta : t + (meta - t) * (1 - Math.exp(-dt * 7));
    const vh = innerHeight;
    if (tapas.some(e => { const b = e.getBoundingClientRect(); return b.top <= 0 && b.bottom >= vh; })) return;
    poner(t); const z = zona(t);

    // Cada herramienta sube con su sección y da una vuelta completa
    taller.forEach((h, i) => {
      const T0 = 5 + i, q = clamp((t - T0) / .6);
      const s = t < T0 ? (t - T0) / (i ? .4 : .1) : t > T0 + .6 ? (t - T0 - .6) / (i < 2 ? .4 : .1) : 0;
      h.g.visible = z === 1 && Math.abs(s) < 1.1; if (!h.g.visible) return;
      h.g.position.y = s * .536 * cuadros[10].d; h.g.rotation.y = -.55 + q * Math.PI * 2 + Math.sin(T * .7) * .06; h.mover(T);
    });
    baj.visible = z !== 1;

    // La pieza da la vuelta completa, se abre y se vuelve a armar sobre el tubo
    const p = clamp(t / .6);
    heroe.visible = t < 1.2 || z === 2;
    if (heroe.visible) {
      const abre = Math.sin(Math.PI * clamp(p / .9)) * .75;
      heroe.rotation.y = suave(p) * Math.PI * 2 + Math.sin(T * .6) * .12 * (1 - p);
      pieza.der.position.x = 1.75 + abre; pieza.izq.position.x = -1.75 - abre; pieza.aba.position.y = -1.75 - abre * .6;
      agua.mover(T); agua.rotation.z = .12;
    }
    baj.position.y = -7 * (1 - tramo(p, .2, .9));

    // El frente de agua baja con el scroll
    let fin = 1;
    if (t < .6) fin = 0;
    else if (t < 4) { const i = Math.floor(t); fin = mix(i ? en(i) : 0, i === 3 ? 1 : en(i + 1), tramo(t - i, .6, 1)); }
    bajante.fin = fin;
    niveles.forEach((n, i) => {
      n.g.visible = z === 2 || (z === 0 && Math.abs(t - 1.3 - i) < 1.35);
      // cada piso brota de la bajante cuando le toca
      const k = Math.max(.001, tramo(t, i + .6, i + .92)); n.g.scale.set(k, 1, k); if (k < .01) n.g.visible = false;
      if (n.g.visible) n.mover(clamp((t - 1.06 - i) / .46), T);
    });
    r.render(esc, cam);
  };

  armar(); t = leer();
  addEventListener('resize', armar); addEventListener('load', armar); document.fonts?.ready.then(armar);
  pendientes.push(...armarTaller());
  // los materiales se preparan en segundo plano antes de mostrar cada parte
  await r.compileAsync(esc, cam);
  r.setAnimationLoop(dibujar); requestAnimationFrame(() => lienzo.classList.add('lista'));
  for (const hacer of pendientes) { await new Promise(s => setTimeout(s, 60)); await hacer(); }
}
