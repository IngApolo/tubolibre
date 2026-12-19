import '@fontsource-variable/archivo/standard.css';

const NUMERO = '593988275501';
const $ = s => document.querySelector(s), todos = s => [...document.querySelectorAll(s)];
const enlace = t => `https://wa.me/${NUMERO}?text=${encodeURIComponent(t)}`;
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const limitar = x => Math.min(1, Math.max(0, x));

/* Enlaces de WhatsApp con el mensaje ya escrito */
todos('[data-donde],[data-mensaje]').forEach(a => {
  const { donde, mensaje } = a.dataset;
  a.href = enlace(mensaje || (donde ? `Hola TuboLibre, necesito un destape en ${donde}.` : 'Hola TuboLibre, necesito un destape.'));
  a.target = '_blank'; a.rel = 'noopener';
});
const form = $('#pedido');
const texto = () => {
  const f = new FormData(form);
  return `Hola TuboLibre, tengo un problema en ${f.get('lugar')}. Estoy en ${f.get('zona')}.`;
};
const pintar = () => { $('#mensaje').textContent = texto(); };
form.addEventListener('change', pintar); pintar();
form.addEventListener('submit', e => { e.preventDefault(); window.open(enlace(texto()), '_blank', 'noopener'); });

// En celular la píldora se esconde cuando el formulario ya muestra el contacto
new IntersectionObserver(([e]) => $('#telefono').classList.toggle('oculto', e.isIntersecting), { rootMargin: '0px 0px -30% 0px' }).observe(form);

/* Menú */
const menu = $('#menu'), abrir = $('#abrir');
const ver = si => { menu.classList.toggle('abierto', si); abrir.setAttribute('aria-expanded', si); };
abrir.addEventListener('click', () => ver(!menu.classList.contains('abierto')));
menu.addEventListener('click', () => ver(false));
addEventListener('keydown', e => { if (e.key === 'Escape') ver(false); });

/* Palabra que cambia en el inicio */
const palabras = ['cocinas', 'baños', 'cajas de revisión', 'terrazas'], rueda = $('#rueda');
let n = 0;
if (!quieto) setInterval(() => {
  if (document.hidden || scrollY > innerHeight * 2) return;
  const b = document.createElement('b'), vieja = rueda.lastElementChild; b.textContent = palabras[++n % palabras.length];
  vieja.className = 'sale'; b.className = 'entra'; rueda.append(b); setTimeout(() => vieja.remove(), 450);
}, 2200);

/* Antes y después: lo mueve el scroll hasta que la persona lo toca */
const comp = $('#comparar'), rango = comp.querySelector('input');
let tocado = false;
const cortar = v => comp.style.setProperty('--c', v + '%');
rango.addEventListener('input', () => { tocado = true; cortar(rango.value); });

/* Todo lo que depende del scroll */
const barra = $('#barra'), pasos = $('#pasos'), riel = $('#riel'), niveles = ['#servicios', '#banos', '#cocina', '#cajas'].map($);
const enlaces = [...menu.children], metas = enlaces.map(a => $(a.hash)), marcasRiel = [...riel.querySelectorAll('li')];
let pedido = false;
const mover = () => {
  pedido = false; const vh = innerHeight, y = scrollY;
  barra.style.setProperty('--a', limitar(y / (document.documentElement.scrollHeight - vh)));
  if (!tocado) { const v = Math.round(88 - 48 * limitar((vh * .65 - comp.getBoundingClientRect().top) / (vh * .8))); rango.value = v; cortar(v); }
  const p = pasos.getBoundingClientRect(); pasos.style.setProperty('--p', limitar((vh * .75 - p.top) / Math.max(p.height * .75, vh * .5)));
  const cajas = niveles.map(s => s.getBoundingClientRect()), medio = vh / 2;
  riel.classList.toggle('visible', cajas[0].top < vh * .4 && cajas[3].bottom > vh * .7);
  const k = cajas.findIndex(c => c.top <= medio && c.bottom > medio);
  if (k >= 0) { riel.style.setProperty('--r', (k + limitar((medio - cajas[k].top) / cajas[k].height)) / 4); marcasRiel.forEach((li, i) => li.classList.toggle('aqui', i === k)); }
  let activa = -1; metas.forEach((m, i) => { if (m.getBoundingClientRect().top < medio) activa = i; });
  if (form.getBoundingClientRect().top < medio) activa = -1;
  enlaces.forEach((a, i) => i === activa ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
};
const pedir = () => { if (!pedido) { pedido = true; requestAnimationFrame(mover); } };
addEventListener('scroll', pedir, { passive: true }); addEventListener('resize', pedir); mover();

import('./escena.js').then(m => m.iniciar()).catch(e => console.warn('Sin 3D:', e));
