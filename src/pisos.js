// Cada piso recibe (grupo, altura) y devuelve mover(c, t): c = 0 tapado, c = 1 destapado
import * as THREE from 'three';
import { V, M, fis, clamp, tramo, mix, azar, vidrio, matAgua, malla, caja, cil, Ruta, tubo, anillo, tuboVidrio } from './piezas.js';

function azulejos(w, h, nx, ny, color, junta = '#b8d3e2') {
  const c = document.createElement('canvas'); c.width = nx * 64; c.height = ny * 64; const x = c.getContext('2d');
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    x.globalAlpha = 1; x.fillStyle = junta; x.fillRect(i * 64, j * 64, 64, 64);
    x.globalAlpha = .86 + azar() * .14; x.fillStyle = color; x.fillRect(i * 64 + 2, j * 64 + 2, 60, 60);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return malla(new THREE.PlaneGeometry(w, h), fis('#fff', { map: t, roughness: .25, clearcoat: .5 }));
}

// Losa cortada por delante, como un plano en sección
function losa(g, y, color = '#eaf5fb') {
  g.add(caja(5.2, .26, 3, M.losa, V(3.2, y - .13, -.95), .03), caja(5.2, .2, 3, M.corte, V(3.2, y - .36, -.95), .03));
  const piso = azulejos(5.14, 2.94, 12, 7, color); piso.rotation.x = -Math.PI / 2; piso.position.set(3.2, y + .004, -.95); g.add(piso);
}

function tapon(g, ramal, u0, n = 16) {
  const geo = new THREE.IcosahedronGeometry(.12, 2), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const v = V(p.getX(i), p.getY(i), p.getZ(i)); v.multiplyScalar(1 + .22 * Math.sin(v.x * 40) * Math.cos(v.y * 33 + v.z * 27)); p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  const m = new THREE.InstancedMesh(geo, M.grasa, n); m.frustumCulled = false; g.add(m);
  const d = Array.from({ length: n }, () => ({ du: (azar() - .5) * .5 / ramal.largo, a: azar() * 6.28, r: azar() * .11, s: .7 + azar() * .6, v: .7 + azar() * .6 }));
  const o = new THREE.Object3D();
  return c => {
    d.forEach((q, i) => {
      const av = tramo(c, 0, .95) * q.v * 2.4, u = u0 + q.du + av * (1 - u0), P = ramal.ruta.getPointAt(clamp(u));
      if (u > 1) P.y -= (u - 1) * 4;
      o.position.set(P.x, P.y + Math.cos(q.a) * q.r, P.z + Math.sin(q.a) * q.r); o.rotation.set(q.a + av * 6, av * 5, q.a);
      o.scale.setScalar(q.s * (1 - tramo(u, 1.02, 1.4))); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true; m.visible = c < .99;
  };
}

function union(g, y) {
  g.add(cil(.52, .52, 1.15, M.marino, V(0, y + .05), 48), cil(.6, .6, .16, M.marino, V(0, y + .62), 48), cil(.6, .6, .16, M.marino, V(0, y - .52), 48));
  const m = cil(.31, .31, .75, M.marino, V(.55, y + .28)); m.rotation.z = -Math.PI / 2 + .38; g.add(m);
}

function ramal(g, pts, u0, anillos) {
  const t = tuboVidrio(g, pts, .23); anillos.forEach(u => g.add(anillo(t.ruta, u, .3, .17)));
  const bola = tapon(g, t, u0);
  return c => { t.fin = mix(u0 - .02, 1, tramo(c, .05, .6)); bola(c); };
}

function lluvia(g, n, [x0, ax, z0, az], alto, r = .012, l = .34) {
  const m = new THREE.InstancedMesh(new THREE.CapsuleGeometry(r, l, 3, 6), M.agua, n); m.frustumCulled = false; g.add(m);
  const d = Array.from({ length: n }, () => [x0 + azar() * ax, z0 + azar() * az, azar(), .8 + azar() * .5]), o = new THREE.Object3D();
  return (t, base) => {
    d.forEach(([x, z, f, v], i) => { o.position.set(x, base + alto * (1 - ((f + t * v) % 1)), z); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
    m.instanceMatrix.needsUpdate = true;
  };
}

export function terraza(g, y) {
  losa(g, y, '#f7e3d3');
  g.add(caja(5.2, .85, .2, M.losa, V(3.2, y + .42, -2.36)), caja(.2, .85, 2.9, M.losa, V(5.7, y + .42, -.95)),
    caja(5.4, .1, .32, M.corte, V(3.2, y + .88, -2.36)), caja(.32, .1, 3, M.corte, V(5.7, y + .88, -.95)));
  g.add(cil(.42, .42, .05, M.acero, V(2.8, y + .03, -.1)));
  for (let i = -2; i <= 2; i++) g.add(caja(.05, .03, .62 - Math.abs(i) * .1, M.marino, V(2.8 + i * .13, y + .065, -.1), .01));
  [[5, -1.7, 1], [4.3, -1.95, .7]].forEach(([x, z, s]) => {
    g.add(cil(.34 * s, .24 * s, .55 * s, M.naranja, V(x, y + .28 * s, z)));
    const hoja = new THREE.SphereGeometry(.5, 14, 8).translate(0, .5, 0);
    for (let i = 0; i < 13; i++) {
      const h = malla(hoja, M.hoja, V(x, y + .5 * s, z)); h.scale.set(.2 * s, (1 + (i % 3) * .15) * s, .07 * s);
      h.rotation.order = 'YXZ'; h.rotation.set(.2 + (i % 4) * .2, i * 2.4, 0); g.add(h);
    }
  });
  const charco = caja(4.9, .2, 2.6, M.charco, V(0, 0), .09); charco.castShadow = false; g.add(charco);
  const r = ramal(g, [V(2.8, y, -.1), V(2.8, y - 1.75, -.1), V(.1, y - 2.75)], .62, [.16, .4, .86]);
  const ll = lluvia(g, 70, [.8, 4.7, -2.2, 2.6], 4.4); union(g, y - 2.9);
  return (c, t) => {
    r(c); ll(t * 1.3, y); const k = 1 - tramo(c, .2, .9);
    charco.scale.set(mix(.25, 1, k), Math.max(.02, k), mix(.3, 1, k)); charco.position.set(mix(2.8, 3.15, k), y + .1 * k, mix(-.1, -.85, k)); charco.visible = k > .02;
  };
}

export function bano(g, y) {
  losa(g, y);
  const pared = azulejos(5.2, 2.9, 12, 7, '#ffffff', '#8fc4e0'); pared.position.set(3.2, y + 1.45, -2.3);
  g.add(pared, caja(5.2, 2.9, .16, M.corte, V(3.2, y + 1.45, -2.4)));
  const X = 2.5, Z = -.75;
  const perfil = [[0, 0], [.42, 0], [.42, .05], [.32, .16], [.29, .4], [.4, .64], [.6, .88], [.66, 1], [.64, 1.04], [.52, 1.03], [.46, .92], [.3, .68], [.14, .6], [0, .6]];
  const taza = malla(new THREE.LatheGeometry(perfil.map(([a, b]) => new THREE.Vector2(a, b)), 64), M.loza, V(X, y, Z)); taza.scale.z = 1.22; g.add(taza);
  const aro = malla(new THREE.TorusGeometry(.56, .085, 18, 64).rotateX(Math.PI / 2), M.loza, V(X, y + 1.07, Z)); aro.scale.set(1, .6, 1.22); g.add(aro);
  const tapa = malla(new THREE.CylinderGeometry(.62, .62, .06, 60), M.loza, V(X, y + 1.72, Z - .78)); tapa.rotation.x = Math.PI / 2 - .16; tapa.scale.z = 1.12; g.add(tapa);
  g.add(caja(1.25, 1, .46, M.loza, V(X, y + 1.5, -2.02), .12), caja(1.33, .12, .54, M.loza, V(X, y + 2.04, -2.02), .05),
    cil(.09, .09, .05, M.acero, V(X, y + 2.12, -2.02)), caja(.6, .9, .7, M.loza, V(X, y + .5, -1.6), .12));
  const agua = cil(.5, .5, .04, M.agua, V(X, y, Z)); g.add(agua);
  g.add(tubo(new Ruta([V(4.75, y + .9, -2.2), V(4.75, y + 2.7, -2.2), V(4.75, y + 2.7, -1.35), V(4.75, y + 2.45, -1.35)], .2), .04, M.acero, 12),
    cil(.1, .34, .12, M.acero, V(4.75, y + 2.4, -1.35)), cil(.24, .24, .04, M.acero, V(4.75, y + .03, -1.1)));
  const mampara = malla(new THREE.BoxGeometry(.05, 2.4, 1.9), vidrio, V(3.75, y + 1.2, -1.3), { sombra: false }); mampara.renderOrder = 4; g.add(mampara);
  const rollo = cil(.15, .15, .3, M.loza, V(1.2, y + 1.15, -2.1)); rollo.rotation.z = Math.PI / 2; g.add(rollo);
  const ch = lluvia(g, 26, [4.52, .46, -1.56, .42], 2.3, .011, .2);
  tuboVidrio(g, [V(4.75, y, -1.1), V(4.75, y - 1, -1.1), V(2.5, y - 1.5, -.75)], .15);
  const r = ramal(g, [V(X, y, Z), V(X, y - 1.75, Z), V(.1, y - 2.75)], .66, [.14, .4, .87]); union(g, y - 2.9);
  return (c, t) => {
    r(c); ch(t * 1.6, y); const k = 1 - tramo(c, .15, .8), s = mix(.45, .98, k);
    agua.position.y = y + mix(.7, 1, k); agua.scale.set(s, 1, s * 1.2);
  };
}

export function cocina(g, y) {
  losa(g, y);
  const pared = azulejos(5.2, 2.9, 14, 8, '#ff9a4d', '#ffd9bd'); pared.position.set(3.2, y + 1.45, -2.3);
  g.add(pared, caja(5.2, 2.9, .16, M.corte, V(3.2, y + 1.45, -2.4)));
  const H = 1.75, y1 = y + H, w0 = 1.95, w1 = 4.15, z0 = -2.2, z1 = .1;
  const mesa = (a, b, c, d) => g.add(caja(b - a, .13, d - c, M.losa, V((a + b) / 2, y1, (c + d) / 2), .03));
  mesa(.75, w0, z0, z1); mesa(w1, 5.75, z0, z1); mesa(w0, w1, z0, -1.75); mesa(w0, w1, -.2, z1);
  g.add(caja(.12, H, 2.1, M.corte, V(.85, y + H / 2, -1.15)), caja(.12, H, 2.1, M.corte, V(5.65, y + H / 2, -1.15)), caja(1, H - .15, 1.9, M.marino, V(5, y + H / 2, -1.2)));
  [.55, 1.1].forEach(h => g.add(caja(.5, .05, .06, M.acero, V(5, y + h, -.2), .02)));
  const cx = (w0 + w1) / 2, cz = -.97, W = w1 - w0, D = 1.55, A = .66, ym = y1 - A / 2 + .07;
  g.add(caja(W, .04, D, M.acero, V(cx, y1 - A, cz), .015), caja(.04, A, D, M.acero, V(w0 + .02, ym, cz), .015),
    caja(.04, A, D, M.acero, V(w1 - .02, ym, cz), .015), caja(W, A, .04, M.acero, V(cx, ym, cz - D / 2), .015));
  const frente = malla(new THREE.BoxGeometry(W, A, .04), vidrio, V(cx, ym, cz + D / 2), { sombra: false }); frente.renderOrder = 4; g.add(frente);
  g.add(tubo(new Ruta([V(cx, y1, -1.95), V(cx, y1 + 1.2, -1.95), V(cx, y1 + 1.2, -1.15), V(cx, y1 + .85, -1.15)], .36), .065, M.acero, 18),
    cil(.13, .15, .12, M.acero, V(cx, y1 + .1, -1.95)), tubo(new Ruta([V(cx, y1 + .85, -1.15), V(cx, y1 - A, -1.15)]), .045, matAgua(1.5), 12));
  const plato = new THREE.LatheGeometry([[0, 0], [.24, 0], [.42, .07], [.43, .085], [.24, .03], [0, .03]].map(([a, b]) => new THREE.Vector2(a, b)), 48);
  for (let i = 0; i < 5; i++) g.add(malla(plato, M.loza, V(1.35, y1 + .07 + i * .055, -1.3)));
  const agua = caja(W - .1, .5, D - .1, M.charco, V(cx, y1, cz), .03); agua.castShadow = false; g.add(agua);
  const yb = y1 - A;
  const r = ramal(g, [V(cx + .35, yb, cz + .3), V(cx + .35, y + .3, cz + .5), V(cx - .45, y + .3, cz + .7), V(cx - .45, y + .82, cz + .7), V(1.55, y + .82, cz + .75), V(1.55, y - 1.9, -.2), V(.1, y - 2.75)], .76, [.07, .33, .47, .9]);
  union(g, y - 2.9);
  return c => { r(c); agua.scale.y = Math.max(.04, 1 - tramo(c, .15, .9)); agua.position.y = yb + .03 + .25 * agua.scale.y; };
}

export function revision(g, y) {
  const f = y - 2.7;
  g.add(caja(1.15, .16, 3.4, M.hoja, V(.95, y - .08, -1), .05), caja(2.3, .16, 3.4, M.hoja, V(5.75, y - .08, -1), .05), caja(2.9, .16, .8, M.hoja, V(3.1, y - .08, -2.3), .05));
  g.add(caja(1, 2.5, 1.9, M.tierra, V(.95, y - 1.42, -1.7), .05), caja(2.2, 3.3, 1.9, M.tierra, V(5.75, y - 1.8, -1.7), .05), caja(7, .6, 2.9, M.tierra, V(3.3, f - .45, -1.2), .05));
  g.add(caja(.2, 2.6, 2.2, M.hormigon, V(1.65, y - 1.35, -.95)), caja(.2, 2.6, 2.2, M.hormigon, V(4.55, y - 1.35, -.95)),
    caja(3.1, 2.6, .2, M.hormigon, V(3.1, y - 1.35, -1.95)), caja(3.1, .2, 2.2, M.hormigon, V(3.1, f + .02, -.95)), caja(1.3, .28, 2, M.hormigon, V(2.4, f + .2, -1.35), .1));
  const tapa = new THREE.Group(); tapa.add(caja(2.9, .2, 2.1, M.hormigon), caja(2.96, .08, 2.16, M.naranja, V(0, -.1)));
  [-.8, .8].forEach(x => tapa.add(malla(new THREE.TorusGeometry(.17, .035, 10, 24, Math.PI), M.acero, V(x, .1)))); g.add(tapa);
  const agua = caja(2.68, 1.9, 1.95, M.charco, V(3.1, f, -.87), .05); agua.castShadow = false; g.add(agua);
  const sale = tuboVidrio(g, [V(4.2, f + .55, -.6), V(8.2, f + .3, -.6)], .36); g.add(anillo(sale.ruta, .1, .46), anillo(sale.ruta, .95, .46));
  const trozos = Array.from({ length: 22 }, () => {
    const m = malla(new THREE.IcosahedronGeometry(.1 + azar() * .13, 1), M.grasa);
    m.userData = { x: 2 + azar() * 2.2, z: -1.5 + azar() * 1.4, v: .7 + azar() * .3, a: azar() * 6 }; g.add(m); return m;
  });
  return (c, t) => {
    const k = mix(.14, 1, 1 - tramo(c, .25, .95)), sup = f + .12 + 1.9 * k, l = tramo(c, 0, .3);
    agua.scale.y = k; agua.position.y = f + .12 + .95 * k;
    tapa.position.set(3.1 + l * .5, y + .06 + l * 1.5, -1.05 - l * .5); tapa.rotation.set(l * .4, 0, -l * .28);
    sale.fin = tramo(c, .3, .75);
    trozos.forEach(m => {
      const { x, z, v, a } = m.userData, s = tramo(c * v, .2, .65);
      m.position.set(mix(x, 5.6, s), mix(sup + .03 * Math.sin(t * 2 + a), f + .5, s), mix(z, -.6, s));
      m.rotation.set(a + s * 5, a, s * 6); m.scale.setScalar(1 - tramo(s, .55, 1)); m.visible = s < .99;
    });
  };
}
