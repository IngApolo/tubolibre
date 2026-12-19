// Las tres herramientas que giran con el scroll. Cada una devuelve { g, mover(t) }
import * as THREE from 'three';
import { V, M, fis, mix, azar, caja, cil, malla, tubo, Ruta, matAgua, reloj } from './piezas.js';

const negro = fis('#0c1a29', { roughness: .55 });
const laton = fis('#f0b45c', { metalness: 1, roughness: .22 });
const goma = fis('#ff6a00', { roughness: .45, clearcoat: .4 });
const curva = pts => new THREE.CatmullRomCurve3(pts, false, 'centripetal');
const girado = (m, x, y = 0, z = 0) => { m.rotation.set(x, y, z); return m; };
const toro = (R, r, m, p, s = 72) => malla(new THREE.TorusGeometry(R, r, 16, s), m, p);

// Resorte de acero que sigue una curva
class Resorte extends THREE.Curve {
  constructor(c, r, vueltas) { super(); Object.assign(this, { c, r, vueltas }); this.f = c.computeFrenetFrames(300); }
  getPoint(t, o = V(0, 0)) {
    const i = Math.min(300, Math.round(t * 300)), a = t * this.vueltas * 6.2832;
    return this.c.getPointAt(Math.min(1, t), o).addScaledVector(this.f.normals[i], Math.cos(a) * this.r).addScaledVector(this.f.binormals[i], Math.sin(a) * this.r);
  }
}
const resorte = (c, r, vueltas, grosor = .022, mat = M.acero) => {
  const m = new THREE.Mesh(new THREE.TubeGeometry(new Resorte(c, r, vueltas), vueltas * 14, grosor, 6), mat); m.castShadow = true; m.frustumCulled = false; return m;
};

export function sonda() {
  const g = new THREE.Group(), rueda = new THREE.Group();
  // tambor abierto con la guaya enrollada
  const perfil = [[.42, .42], [1.16, .42], [1.22, .36], [1.22, -.36], [1.16, -.42], [0, -.42]].map(([a, b]) => new THREE.Vector2(a, b));
  const mt = M.marino.clone(); mt.side = THREE.DoubleSide;
  rueda.add(girado(malla(new THREE.LatheGeometry(perfil, 80), mt), Math.PI / 2));
  rueda.add(girado(cil(.42, .42, .06, M.naranja, V(0, 0, .42), 48), Math.PI / 2), girado(cil(.2, .26, .3, laton, V(0, 0, .55), 40), Math.PI / 2));
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283, b = caja(.1, .56, .06, M.naranja, V(Math.cos(a) * .78, Math.sin(a) * .78, .45), .02); b.rotation.z = a - Math.PI / 2; rueda.add(b); }
  rueda.add(toro(1.17, .07, M.naranja, V(0, 0, .42)), toro(1.17, .07, M.naranja, V(0, 0, -.42)));
  rueda.position.set(-.45, .35, 0); g.add(rueda);
  // bastidor
  [-1, 1].forEach(s => g.add(sombra(tubo(new Ruta([V(-1.75, -1.3, s * .72), V(1.05, -1.3, s * .72), V(1.05, -.1, s * .5), V(-1.2, 1.95, s * .5), V(-2.05, 1.95, s * .5)], .3), .075, M.perno, 18))));
  g.add(cilX(.075, 1.0, M.perno, V(-2.02, 1.95, 0)), cilX(.11, .62, negro, V(-2.02, 1.95, 0)), cilX(.06, 1.44, M.perno, V(.75, -1.3, 0)));
  [-.85, .85].forEach(z => g.add(girado(cil(.46, .46, .2, negro, V(-1.5, -1.25, z), 48), Math.PI / 2), girado(cil(.24, .24, .23, M.naranja, V(-1.5, -1.25, z), 32), Math.PI / 2)));
  // motor
  g.add(girado(cil(.42, .42, .95, M.naranja, V(-.45, .35, -1.0), 48), Math.PI / 2), girado(cil(.3, .36, .16, negro, V(-.45, .35, -1.54), 48), Math.PI / 2), caja(.5, .34, .4, negro, V(-.45, .86, -1.0), .06));
  // guía, guaya y punta
  g.add(girado(cil(.15, .22, .75, M.marino, V(1.2, .12, .5), 36), 0, 0, Math.PI / 2 - .12), girado(cil(.19, .19, .1, M.naranja, V(1.52, .16, .5), 36), 0, 0, Math.PI / 2 - .12));
  const c = curva([V(-.2, .3, .6), V(.5, .05, .62), V(1.2, .12, .5), V(2.05, .25, .45), V(2.7, -.35, .5), V(2.55, -1.1, .9), V(1.95, -1.15, 1.2), V(2.2, -.72, 1.6), V(3.0, -.9, 1.5)]);
  g.add(resorte(c, .055, 150, .026));
  const punta = new THREE.Group(); punta.add(resorte(new THREE.LineCurve3(V(0, 0), V(.5, 0)), .13, 5, .035, laton)); punta.position.set(3.0, -.9, 1.5); g.add(punta);
  g.position.set(-.6, .1, 0);
  const fuera = new THREE.Group(); fuera.add(g);
  return { g: fuera, mover: t => { rueda.rotation.z = -t * 2.2; punta.rotation.x = t * 9; } };
}
const sombra = m => { m.castShadow = m.receiveShadow = true; return m; };
const cilX = (r, l, m, p) => girado(cil(r, r, l, m, p, 28), Math.PI / 2);

export function boquilla() {
  const g = new THREE.Group(), cabeza = new THREE.Group();
  const P = [[0, 1.5], [.16, 1.46], [.42, 1.18], [.6, .8], [.66, .35], [.66, .1], [.58, .04], [.58, -.04], [.66, -.1], [.66, -.3], [.5, -.52], [.5, -.62]].map(([a, b]) => new THREE.Vector2(a, b)).reverse();
  cabeza.add(malla(new THREE.LatheGeometry(P, 96), laton), cil(.56, .56, .34, M.acero, V(0, -.76), 6), cil(.44, .44, .3, M.acero, V(0, -1.05), 48));
  for (let i = 0; i < 5; i++) cabeza.add(girado(toro(.455, .03, M.perno, V(0, -1.2 - i * .12)), Math.PI / 2));
  cabeza.add(cil(.42, .42, .7, M.perno, V(0, -1.45), 48));
  // chorros hacia atrás: empujan la manguera y arrastran la grasa
  const chorros = new THREE.Group();
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * 6.283, d = V(Math.cos(a), 0, Math.sin(a)), p = d.clone().multiplyScalar(.6).setY(.06), q = d.clone().multiplyScalar(1.9).setY(-2.1);
    const geo = new THREE.TubeGeometry(new THREE.LineCurve3(p, q), 60, 1, 14), at = geo.attributes, eje = q.clone().sub(p);
    for (let k = 0; k < at.position.count; k++) { const u = at.uv.getX(k), n = V(at.normal.getX(k), at.normal.getY(k), at.normal.getZ(k)), r = .035 + u * .12; at.position.setXYZ(k, ...p.clone().addScaledVector(eje, u).addScaledVector(n, r).toArray()); }
    const m = new THREE.Mesh(geo, matAgua(2.5)); m.material.uniforms.uFin.value = .9 + .06 * (i % 3) - .06; chorros.add(m);
    cabeza.add(Object.assign(malla(new THREE.SphereGeometry(.07, 14, 10), negro, d.clone().multiplyScalar(.6).setY(.06))));
  }
  cabeza.add(chorros);
  const gotas = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), M.agua, 60); gotas.frustumCulled = false; cabeza.add(gotas);
  const dat = Array.from({ length: 60 }, () => [azar() * 6.28, azar(), .02 + azar() ** 2 * .07, azar() * .5]), o = new THREE.Object3D();
  cabeza.rotation.z = -Math.PI / 2 + .35; cabeza.position.set(.95, .55, 0); g.add(cabeza);
  const s = V(-.6, -.02), manga = curva([s, V(-1.15, -.22), V(-1.9, -.75, .2), V(-1.7, -1.6, .8), V(-.4, -1.85, .9), V(.9, -1.7, .2), V(.6, -1.6, -.9), V(-.9, -1.55, -1.1), V(-2.2, -1.5, -.5), V(-2.3, -1.35, .7), V(-.7, -1.3, 1.5), V(1.2, -1.75, 1.1), V(2.4, -1.9, .4)]);
  g.add(sombra(tubo(manga, .3, M.marino, 24)), sombra(tubo(manga, .301, goma, 4)));
  return { g, mover: t => {
    chorros.rotation.y = t * 1.2;
    dat.forEach(([a, f, r, e], i) => { const u = (f + t * 1.5) % 1, R = .6 + 1.9 * u + e; o.position.set(Math.cos(a + t * 1.2) * R, .06 - 2.5 * u, Math.sin(a + t * 1.2) * R); o.scale.setScalar(r * Math.sin(u * 3.14)); o.updateMatrix(); gotas.setMatrixAt(i, o.matrix); });
    gotas.instanceMatrix.needsUpdate = true;
  } };
}

export function camara(textura) {
  const g = new THREE.Group();
  // carrete
  const car = new THREE.Group(); car.position.set(-.75, -.1, 0);
  [-.42, .42].forEach(z => { car.add(toro(1.35, .09, M.naranja, V(0, 0, z))); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283, r = cil(.04, .04, 1.1, M.perno, V(Math.cos(a) * .8, Math.sin(a) * .8, z), 14); r.rotation.z = a - Math.PI / 2; car.add(r); } });
  for (let c = 0; c < 3; c++) for (let i = 0; i < 6; i++) car.add(toro(.86 + c * .11, .06, c % 2 ? M.perno : M.agua, V(0, 0, -.3 + i * .12), 60));
  car.add(girado(cil(.26, .26, 1.1, M.perno, V(0, 0), 36), Math.PI / 2)); g.add(car);
  [-.6, .6].forEach(z => g.add(sombra(tubo(new Ruta([V(-1.9, -1.75, z), V(-.75, -.1, z), V(.4, -1.75, z)], .2), .07, M.perno, 14)), sombra(tubo(new Ruta([V(-2.2, -1.75, z), V(.75, -1.75, z)]), .08, negro, 14))));
  // monitor
  const mon = new THREE.Group(); mon.add(caja(2.1, 1.45, .2, M.naranja, V(0, 0), .12), caja(1.95, 1.3, .06, negro, V(0, 0, .1), .04));
  const pan = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 1.1), new THREE.MeshBasicMaterial({ map: textura, toneMapped: false })); pan.position.z = .135; mon.add(pan, caja(.5, .6, .14, negro, V(0, -.85, -.1), .03));
  mon.position.set(-.5, 1.75, .35); mon.rotation.x = -.16; g.add(mon);
  // cable y cabezal con luces
  const cab = curva([V(-.75, -1.0, .1), V(.3, -1.1, .3), V(1.1, -.5, .6), V(1.5, .25, .6), V(1.95, .35, .7)]);
  g.add(sombra(tubo(cab, .07, M.agua, 14)), resorte(curva([V(1.45, .2, .6), V(1.7, .35, .64), V(2.05, .36, .72)]), .12, 12, .03));
  const ojo = new THREE.Group(); ojo.position.set(2.35, .36, .8); ojo.rotation.set(0, -.22, 0);
  const eje = (r1, r2, l, m, x) => girado(cil(r1, r2, l, m, V(x, 0), 48), 0, 0, -Math.PI / 2);
  const luz = new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff').multiplyScalar(1.5), toneMapped: false });
  ojo.add(eje(.3, .3, .62, M.acero, 0), eje(.33, .33, .12, M.naranja, .26), eje(.31, .33, .05, negro, .345), eje(.14, .16, .05, fis('#143a7a', { roughness: .02, clearcoat: 1, metalness: .4 }), .37));
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; ojo.add(malla(new THREE.SphereGeometry(.035, 12, 8), luz, V(.375, Math.cos(a) * .235, Math.sin(a) * .235), { sombra: false })); }
  const haz = new THREE.Mesh(new THREE.ConeGeometry(.75, 2.1, 48, 1, true).translate(0, -1.05, 0), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec2 u; void main(){ gl_FragColor=vec4(vec3(.75,.92,1.)*.28*u.y*u.y,0.); }',
  })); haz.rotation.z = Math.PI / 2; haz.position.x = .38; ojo.add(haz); g.add(ojo);
  g.position.set(-.1, -.25, 0);
  const fuera = new THREE.Group(); fuera.add(g);
  return { g: fuera, mover: t => { ojo.position.y = .36 + Math.sin(t * 1.4) * .05; ojo.rotation.z = Math.sin(t * 1.1) * .12; } };
}
