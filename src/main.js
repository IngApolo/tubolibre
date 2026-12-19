import '@fontsource-variable/archivo/standard.css';

const NUMERO = '593988275501';
const enlace = t => `https://wa.me/${NUMERO}?text=${encodeURIComponent(t)}`;

document.querySelectorAll('[data-donde]').forEach(a => {
  const d = a.dataset.donde;
  a.href = enlace(d ? `Hola TuboLibre, necesito un destape en ${d}.` : 'Hola TuboLibre, necesito un destape.');
  a.target = '_blank'; a.rel = 'noopener';
});

const form = document.getElementById('pedido');
const texto = () => {
  const f = new FormData(form);
  return `Hola TuboLibre, tengo un problema en ${f.get('lugar')}. Estoy en ${f.get('zona')}.`;
};
const pintar = () => { document.getElementById('mensaje').textContent = texto(); };
form.addEventListener('change', pintar); pintar();
form.addEventListener('submit', e => { e.preventDefault(); window.open(enlace(texto()), '_blank', 'noopener'); });

// La píldora se esconde cuando el formulario ya muestra el contacto
new IntersectionObserver(([e]) => document.getElementById('telefono').classList.toggle('oculto', e.isIntersecting), { rootMargin: '0px 0px -30% 0px' })
  .observe(form);

import('./escena.js').then(m => m.iniciar()).catch(e => console.warn('Sin 3D:', e));
