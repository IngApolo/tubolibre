// Materiales y piezas básicas: tubos de vidrio, agua, uniones y la "Y" del logo
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

// En celular: menos puntos y sombras más livianas
export const ligero = matchMedia('(max-width:820px),(pointer:coarse)').matches;
export const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const suave = x => { x = clamp(x); return x * x * (3 - 2 * x); };
export const tramo = (x, a, b) => suave((x - a) / (b - a));
export const mix = (a, b, t) => a + (b - a) * t;
let semilla = 7;
export const azar = () => ((semilla = (semilla * 16807) % 2147483647) / 2147483647);

export const fis = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: .35, ...o });
export const M = {
  marino: fis('#12395f', { roughness: .24, metalness: .25, clearcoat: 1, clearcoatRoughness: .12 }),
  perno: fis('#9fc3da', { metalness: .9, roughness: .25 }),
  losa: fis('#f3f7f9', { roughness: .6 }),
  corte: fis('#16426c', { roughness: .7 }),
  tierra: fis('#a4511f', { roughness: .95 }),
  loza: fis('#ffffff', { roughness: .12, clearcoat: 1, side: THREE.DoubleSide }),
  acero: fis('#c9d6de', { metalness: 1, roughness: .22, side: THREE.DoubleSide }),
  hormigon: fis('#b9c6cf', { roughness: .9 }),
  naranja: fis('#ff7a12', { roughness: .3, clearcoat: .8 }),
  grasa: fis('#4b2b16', { roughness: .5, clearcoat: .5 }),
  hoja: fis('#1f7a6b', { roughness: .6 }),
  agua: fis('#22b4e8', { roughness: .06, clearcoat: 1, emissive: '#0a6fa8', emissiveIntensity: .35 }),
  charco: fis('#22b4e8', { roughness: .05, transparent: true, opacity: .82, emissive: '#0a6fa8', emissiveIntensity: .3 }),
};

export const vidrio = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false,
  vertexShader: `varying vec3 n,v; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); n=normalize(normalMatrix*normal); v=normalize(-p.xyz); gl_Position=projectionMatrix*p; }`,
  fragmentShader: `varying vec3 n,v; void main(){ vec3 N=normalize(n); float f=pow(1.-abs(dot(N,normalize(v))),2.4);
    float b=smoothstep(.90,.985,dot(N,normalize(vec3(-.55,.35,.75))));
    gl_FragColor=vec4(mix(vec3(.80,.93,1.),vec3(1.),b), clamp(.10+f*.75+b*.6,0.,.95)); }`,
});

export const reloj = { value: 0 };
export const matAgua = largo => new THREE.ShaderMaterial({
  uniforms: { uT: reloj, uFin: { value: 1 }, uL: { value: largo } }, side: THREE.DoubleSide,
  vertexShader: `uniform float uT,uL; varying vec2 u; varying vec3 n,v;
    void main(){ u=uv; float s=uv.x*uL; vec3 q=position+normal*(.025*sin(s*5.-uT*7.+uv.y*6.283)+.018*sin(s*11.-uT*11.-uv.y*12.566));
    vec4 p=modelViewMatrix*vec4(q,1.); n=normalize(normalMatrix*normal); v=normalize(-p.xyz); gl_Position=projectionMatrix*p; }`,
  fragmentShader: `uniform float uT,uL,uFin; varying vec2 u; varying vec3 n,v;
    void main(){ float s=u.x*uL; float a=u.y*6.2832;
      if(s>uFin*uL+.10*sin(a*3.+uT*6.)) discard;
      float o=sin(s*3.2-uT*6.+2.*sin(a+s*.7))+.6*sin(s*7.-uT*9.+sin(a*2.)*2.);
      vec3 c=mix(vec3(.03,.42,.72),vec3(.10,.69,.93),smoothstep(-1.2,1.,o));
      c=mix(c,vec3(.88,.98,1.),smoothstep(1.05,1.45,o)*.85);
      float esp=1.-smoothstep(0.,.35,uFin*uL-s); c=mix(c,vec3(.95,1.,1.),esp*.8*step(uFin,.995));
      vec3 N=normalize(n); c+=.35*pow(max(dot(N,normalize(vec3(-.5,.5,.7))),0.),14.);
      c*=.72+.28*abs(dot(N,normalize(v)));
      gl_FragColor=vec4(c,1.); }`,
});

export const malla = (g, m, p, o = {}) => {
  const x = new THREE.Mesh(g, m); if (p) x.position.copy(p);
  x.castShadow = o.sombra !== false; x.receiveShadow = true; return x;
};
export const caja = (w, h, d, m, p, r = .04) => malla(new RoundedBoxGeometry(w, h, d, 3, r), m, p);
export const cil = (r1, r2, h, m, p, s = 40) => malla(new THREE.CylinderGeometry(r1, r2, h, s), m, p);

// Une las mallas fijas de un grupo que comparten material: menos trabajo por cuadro
export function fundir(g) {
  const por = new Map();
  g.children.forEach(m => { m.updateMatrix(); por.set(m.material, [...(por.get(m.material) || []), m.geometry.clone().applyMatrix4(m.matrix)]); });
  g.clear(); por.forEach((geos, mat) => g.add(malla(mergeGeometries(geos), mat)));
}

// Recorrido de rectas con codos redondeados
export class Ruta extends THREE.CurvePath {
  constructor(pts, r = .38) {
    super(); let a = pts[0];
    for (let i = 1; i < pts.length; i++) {
      const b = pts[i], c = pts[i + 1];
      if (!c) { this.add(new THREE.LineCurve3(a, b)); break; }
      const d1 = b.clone().sub(a), d2 = c.clone().sub(b);
      const k = Math.min(r, d1.length() * .95, d2.length() * .48);
      const p = b.clone().addScaledVector(d1.normalize(), -k), q = b.clone().addScaledVector(d2.normalize(), k);
      this.add(new THREE.LineCurve3(a, p)); this.add(new THREE.QuadraticBezierCurve3(p, b, q)); a = q;
    }
  }
}
export const tubo = (ruta, r, mat, lados = 28) => {
  const m = new THREE.Mesh(new THREE.TubeGeometry(ruta, Math.ceil(ruta.getLength() * (ligero ? 9 : 14)), r, lados), mat);
  m.frustumCulled = false; return m;
};
export const anillo = (ruta, u, r, h = .2, mat = M.marino) => {
  const m = cil(r, r, h, mat, ruta.getPointAt(u));
  m.quaternion.setFromUnitVectors(V(0, 1), ruta.getTangentAt(u)); return m;
};
export function tuboVidrio(g, pts, r, o = {}) {
  const ruta = new Ruta(pts, o.codo), largo = ruta.getLength();
  const agua = tubo(ruta, r * .8, matAgua(largo)), v = tubo(ruta, r, vidrio); v.renderOrder = 3;
  g.add(agua, v);
  return { ruta, largo, agua, set fin(x) { agua.material.uniforms.uFin.value = x; agua.visible = x > .002; } };
}

/* La "Y" del logo, con bridas, pernos y la flecha */
export function piezaLogo() {
  const g = new THREE.Group(), r = .62;
  const brazo = s => new Ruta([V(s * 1.75, .75), V(0, .75), V(0, -1.75)], 1.05);
  [-1, 1].forEach(s => { const t = tubo(brazo(s), r, M.marino, 56); t.castShadow = t.receiveShadow = true; g.add(t); });
  const oscuro = fis('#061627', { roughness: 1 });
  const brida = (p, rz) => {
    const b = new THREE.Group(); b.position.copy(p); b.rotation.z = rz;
    b.add(cil(.62, .62, 1, M.marino, V(0, -.45), 56));
    b.add(cil(.9, .9, .2, M.marino, V(0, 0), 64), cil(.9, .9, .2, M.marino, V(0, .26), 64), cil(.8, .8, .07, M.naranja, V(0, .13), 64));
    b.add(malla(new THREE.TorusGeometry(.5, .13, 20, 60).rotateX(Math.PI / 2), M.marino, V(0, .36)));
    b.add(cil(.47, .47, .05, oscuro, V(0, .35), 48));
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * 6.283, x = Math.cos(a) * .76, z = Math.sin(a) * .76;
      b.add(cil(.065, .065, .12, M.perno, V(x, .42, z), 6), cil(.065, .065, .12, M.perno, V(x, -.15, z), 6));
    }
    fundir(b); g.add(b); return b;
  };
  const der = brida(V(1.75, .75), -Math.PI / 2), izq = brida(V(-1.75, .75), Math.PI / 2), aba = brida(V(0, -1.75), Math.PI);
  const P2 = (x, y) => new THREE.Vector2(x, y);
  const c = new THREE.CubicBezierCurve(P2(-.02, -1.25), P2(-.05, .1), P2(.1, .72), P2(.82, .76));
  const forma = e => {
    const A = [], B = [], n = 30;
    for (let i = 0; i <= n; i++) {
      const p = c.getPoint(i / n), t = c.getTangent(i / n), w = mix(.12, .19, i / n) + e;
      A.push(P2(p.x - t.y * w, p.y + t.x * w)); B.unshift(P2(p.x + t.y * w, p.y - t.x * w));
    }
    A[0].y -= e; B[B.length - 1].y -= e;
    return new THREE.Shape([...A, P2(.82 - e * .4, 1.16 + e * 1.6), P2(1.42 + e * 1.8, .77), P2(.82 - e * .4, .38 - e * 1.6), ...B]);
  };
  const flecha = (e, m, z) => malla(new THREE.ExtrudeGeometry(forma(e), { depth: .07, bevelSize: .025, bevelThickness: .03, bevelSegments: 4 }), m, V(0, 0, z));
  // canal celeste detrás de la flecha
  const k = new THREE.CubicBezierCurve(P2(-.2, -1.3), P2(-.22, .3), P2(.1, .84), P2(1.72, .84)), sup = [], inf = [];
  for (let i = 0; i <= 36; i++) { const p = k.getPoint(i / 36), t = k.getTangent(i / 36); sup.push(P2(p.x - t.y * .3, p.y + t.x * .3)); inf.unshift(P2(p.x + t.y * .3, p.y - t.x * .3)); }
  const canal = malla(new THREE.ExtrudeGeometry(new THREE.Shape([...sup, ...inf]), { depth: .16, bevelSize: .03, bevelThickness: .03, bevelSegments: 4 }), M.agua, V(0, 0, .44));
  const cara = new THREE.Group(); cara.add(canal, flecha(.055, M.loza, .6), flecha(0, M.naranja, .68)); g.add(cara);
  const dorso = cara.clone(); dorso.rotation.y = Math.PI; g.add(dorso);
  return { g, der, izq, aba };
}

/* Ola que rodea la pieza, como en el logo */
export function ola() {
  const N = ligero ? 96 : 220, K = ligero ? 9 : 16, pos = new Float32Array((N + 1) * (K + 1) * 3), idx = [];
  for (let i = 0; i < N; i++) for (let j = 0; j < K; j++) { const a = i * (K + 1) + j, b = a + K + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setIndex(idx);
  const mat = M.agua.clone(); mat.side = THREE.DoubleSide;
  const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.castShadow = true;
  const gotas = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), M.agua, 46); gotas.frustumCulled = false;
  const dat = Array.from({ length: 46 }, () => [azar() * 6.28, 1.25 + azar() * 1.3, azar() * 2 - 1, .02 + azar() ** 3 * .11, .5 + azar()]);
  const o = new THREE.Object3D(), g = new THREE.Group(); g.add(m, gotas);
  let ultimo = -1;
  g.mover = t => {
    if (ligero && t - ultimo < .03 && t >= ultimo) return; // la ola va a 30 cuadros en celular
    ultimo = t;
    for (let i = 0; i <= N; i++) {
      const f = i / N, a = f * 6.9 - t * .55, R = 1.32 + .13 * Math.sin(a * 3 - t * 1.6);
      const x = Math.cos(a) * R, y = -.62 + .3 * Math.sin(a - .5) + .13 * Math.sin(a * 4 - t * 2.2), z = Math.sin(a) * R * .95;
      const ca = Math.cos(a), sa = Math.sin(a), punta = Math.max(0, Math.sin(Math.PI * f)) ** .55;
      const alto = punta * (.3 + .1 * Math.sin(a * 5 - t * 3)), ancho = punta * (.12 + .03 * Math.sin(a * 7 + t * 2));
      for (let j = 0; j <= K; j++) {
        const b = j / K * 6.2832, cb = Math.cos(b) * ancho * (1 + .25 * Math.sin(b * 2 + a * 6 - t * 2)), sb = Math.sin(b) * alto;
        const rizo = cb + Math.max(0, Math.sin(b)) ** 3 * .2 * punta;
        const q = (i * (K + 1) + j) * 3; pos[q] = x + ca * rizo; pos[q + 1] = y + sb + f * .25; pos[q + 2] = z + sa * rizo;
      }
    }
    geo.attributes.position.needsUpdate = true; geo.computeVertexNormals();
    dat.forEach(([a, r, h, s, v], i) => {
      const w = a - t * .5 * v, k = Math.sin(((t * .35 * v + a) % 1) * Math.PI);
      o.position.set(Math.cos(w) * r, -.5 + h * .5 + k * .7, Math.sin(w) * r); o.scale.setScalar(s * k); o.updateMatrix(); gotas.setMatrixAt(i, o.matrix);
    });
    gotas.instanceMatrix.needsUpdate = true;
  };
  return g;
}
