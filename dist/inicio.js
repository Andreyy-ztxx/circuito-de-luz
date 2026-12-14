'use strict';

// ============================================================
//  INICIO Y MAPA: la portada, el mapa de niveles y el progreso.
// ------------------------------------------------------------
//  El mapa de niveles también es un GRAFO DIRIGIDO:
//    Vértice = un nivel (15 en total).
//    Arista  = un camino del mapa que va de un nivel a otro.
//              Cada nivel guarda sus aristas en "salidas".
//  No tiene ciclos (siempre se avanza hacia arriba), tiene 20 aristas
//  y desde el nivel 1 se puede llegar a todos los demás. Hay 8 rutas
//  distintas del nivel 1 al 15, y cada una pasa por 7 niveles.
//
//  Regla de desbloqueo: un nivel está abierto si es el nivel 1, o si
//  ya ganamos algún nivel que tiene una arista hacia él.
//
//  Los cristales que ganamos se guardan en el navegador (localStorage),
//  así no se pierden al cerrar la página.
//  Este archivo no toca la luz: solo decide qué niveles se pueden jugar.
// ============================================================

// Las partes del HTML que usamos: la pantalla del mapa, la capa de los
// botones, el zorro de abajo (punto de partida) y el canvas de los caminos.
const mapa = porId('mapa');
const rutas = porId('rutas');
const origen = porId('origen');
const caminos = porId('caminos');

// Los 15 vértices del mapa, en orden. Cada uno lleva:
//   id:      el nivel que abre (de "niveles.js").
//   x, y:    dónde se dibuja, en porcentaje del ancho y alto del mapa.
//   salidas: sus aristas, es decir, a qué números del mapa lleva.
// El número en el mapa es la posición en el recorrido. El id de la sala
// sigue siendo el original para conservar el progreso de cada nivel.
// Las coordenadas son porcentajes del espacio disponible para los caminos.
const recorrido = [
  { id: 'n1',  x: 50, y: 73, salidas: [2, 3] },
  { id: 'n2',  x: 31, y: 79, salidas: [4] },
  { id: 'n3',  x: 69, y: 79, salidas: [5] },
  { id: 'n4',  x: 24, y: 56, salidas: [6, 7] },
  { id: 'n5',  x: 76, y: 56, salidas: [7, 8] },
  { id: 'n6',  x: 10, y: 43, salidas: [9, 10] },
  { id: 'n11', x: 50, y: 47, salidas: [10, 11] },
  { id: 'n7',  x: 90, y: 43, salidas: [11, 12] },
  { id: 'n12', x: 17, y: 22, salidas: [13] },
  { id: 'n8',  x: 34, y: 34, salidas: [13] },
  { id: 'n13', x: 66, y: 34, salidas: [14] },
  { id: 'n9',  x: 83, y: 22, salidas: [14] },
  { id: 'n10', x: 34, y: 13, salidas: [15] },
  { id: 'n14', x: 66, y: 13, salidas: [15] },
  { id: 'n15', x: 50, y:  7, salidas: [] }
];

// Lee del navegador cuántos cristales (0 a 3) se han ganado en un nivel.
function mejoresCristales(sala) {
  try {
    const valor = Number(localStorage.getItem('circuito.cristales.' + sala.id));
    if ([1, 2, 3].includes(valor)) return valor;
  } catch {
    // Algunos navegadores bloquean el almacenamiento al abrir el HTML local.
  }
  return 0;
}

// "progreso" guarda, para cada nivel, los mejores cristales ganados (0 = no ganado).
const progreso = new Map(niveles.map(sala => [sala, mejoresCristales(sala)]));

// Guarda el resultado de un nivel, pero solo si mejora el que ya había.
function guardarCristales(sala, cantidad) {
  const mejor = Math.max(cantidad, progreso.get(sala), mejoresCristales(sala));
  progreso.set(sala, mejor);
  try {
    localStorage.setItem('circuito.cristales.' + sala.id, String(mejor));
  } catch {
    // El mapa conserva el resultado en memoria durante esta sesión.
  }
}

// Crea el botón de un vértice del mapa: la gema con su número, los
// cristales ganados y el nombre que aparece al pasar el ratón.
function crearNodo({ id, x, y, salidas }, indice) {
  const sala = niveles.find(n => n.id === id);
  const numero = indice + 1;
  const boton = document.createElement('button');
  boton.type = 'button';
  boton.className = 'nodo ' + sala.modo;
  boton.style.left = x + '%';
  boton.style.top = y + '%';
  if (x < 30) boton.classList.add('izquierda');
  if (x > 70) boton.classList.add('derecha');
  if (!salidas.length) boton.classList.add('meta');

  const gema = document.createElement('span');
  gema.className = 'gema';
  gema.textContent = numero;
  const premio = document.createElement('span');
  premio.className = 'premio';
  const nombre = document.createElement('span');
  nombre.className = 'nombre-nodo';
  nombre.textContent = sala.nombreModo + ' · ' + sala.nombre;
  boton.append(gema, premio, nombre);
  boton.onclick = () => transicion(() => entrarEnNivel(sala));
  rutas.append(boton);
  return { numero, sala, salidas, boton, premio };
}

// Creamos los 15 vértices y una forma rápida de encontrar el vértice de cada nivel.
const nodos = recorrido.map(crearNodo);
const nodoPorSala = new Map(nodos.map(nodo => [nodo.sala, nodo]));

// Un nivel está disponible si es el primero o si ya ganaste un nivel que
// tiene una arista hacia él en el mapa (sus vértices vecinos se desbloquean).
function disponible(sala) {
  const { numero } = nodoPorSala.get(sala);
  return numero === 1 || nodos.some(nodo => progreso.get(nodo.sala) > 0 && nodo.salidas.includes(numero));
}

// Los vecinos de un nivel: los vértices a los que llegan sus aristas.
function destinosDe(sala) {
  return nodoPorSala.get(sala).salidas.map(numero => nodos[numero - 1]);
}

// Dibuja una arista del mapa como un camino curvo entre dos botones.
// Si el nivel de origen ya se ganó, el camino se ve encendido (dorado).
function trazarCamino(c, desde, hasta, encendido, grosor) {
  const x = desde.offsetLeft, y = desde.offsetTop;
  const destinoX = hasta.offsetLeft, destinoY = hasta.offsetTop;
  const medio = (x + destinoX) / 2;
  c.beginPath();
  c.moveTo(x, y);
  if (Math.abs(destinoY - y) > Math.abs(destinoX - x)) {
    const medioY = (y + destinoY) / 2;
    c.bezierCurveTo(x, medioY, destinoX, medioY, destinoX, destinoY);
  } else {
    c.bezierCurveTo(medio, y, medio, destinoY, destinoX, destinoY);
  }
  c.strokeStyle = '#603618';
  c.lineWidth = grosor;
  c.stroke();
  c.strokeStyle = encendido ? '#ffda56' : '#bf8445';
  c.lineWidth = grosor * .55;
  c.stroke();
  if (encendido) {
    c.strokeStyle = '#fffbb8';
    c.lineWidth = grosor * .23;
    c.stroke();
  }
}

// Los botones y el zorro comparten el mismo contenedor. Trazamos los
// caminos entre sus centros para que sigan las posiciones al girar el móvil.
function dibujarCaminos() {
  if (mapa.hidden) return;
  const escala = window.devicePixelRatio || 1;
  caminos.width = rutas.clientWidth * escala;
  caminos.height = rutas.clientHeight * escala;
  const c = caminos.getContext('2d');
  c.scale(escala, escala);
  c.lineCap = 'round';
  const grosor = Math.max(5, Math.min(10, rutas.clientHeight / 65));
  trazarCamino(c, origen, nodos[0].boton, true, grosor);
  for (const { sala, boton } of nodos) {
    for (const destino of destinosDe(sala)) {
      trazarCamino(c, boton, destino.boton, progreso.get(sala) > 0, grosor);
    }
  }
}
new ResizeObserver(dibujarCaminos).observe(rutas);

// Muestra el mapa: revisa qué niveles están abiertos con la regla de
// desbloqueo, pone candados a los demás y suma los cristales ganados.
function mostrarMapa() {
  cancelAnimationFrame(animacion);
  limpiarEntrada();
  if (menu.open) menu.close();
  juego.hidden = true;
  porId('inicio').hidden = true;
  mapa.hidden = false;

  let total = 0;
  for (const { sala, boton, premio } of nodos) {
    const cantidad = progreso.get(sala);
    total += cantidad;
    const abierto = disponible(sala);
    boton.disabled = !abierto;
    boton.classList.toggle('bloqueado', !abierto);
    boton.classList.toggle('nuevo', abierto && !cantidad);
    premio.textContent = cantidad ? textoCristales(cantidad) : '';
    boton.setAttribute('aria-label', etiquetaNivel(sala) + (abierto
      ? ' · ' + sala.nombre + ' · ' + cantidad + ' de 3 cristales'
      : ' · bloqueado'));
    boton.setAttribute('aria-current', String(nivel === sala));
  }
  porId('total-cristales').textContent = total + ' / ' + niveles.length * 3;
  dibujarCaminos();
  const actual = rutas.querySelector('[aria-current="true"]');
  (actual || porId('titulo-mapa')).focus({ preventScroll: true });
}

// Entra a un nivel desde el mapa (solo si está desbloqueado).
function entrarEnNivel(sala) {
  if (!disponible(sala)) return;
  mapa.hidden = true;
  juego.hidden = false;
  anterior = null;
  // Al consultar el mapa se puede regresar al mismo nivel sin perder la partida.
  if (sala === nivel && !partida.ganada) tablero.focus({ preventScroll: true });
  else cargarSala(sala);
  animacion = requestAnimationFrame(cuadro);
}

// Transición entre pantallas: la pantalla se oscurece, cambia y vuelve a aclararse.
// Mientras dura, el telón tapa los clics y el juego ignora el teclado,
// así un doble toque no abre dos cosas a la vez.
const telon = porId('telon');
let enTransicion = false;
const esperar = ms => new Promise(listo => setTimeout(listo, ms));
async function transicion(cambio) {
  if (enTransicion) return;
  enTransicion = true;
  limpiarEntrada();
  const rapido = movimientoReducido.matches;
  document.body.classList.add('en-transicion');
  telon.classList.add('activo');
  if (menu.open) menu.classList.add('saliendo');
  await esperar(rapido ? 120 : 380);
  if (menu.open) menu.close();
  menu.classList.remove('saliendo');
  cambio();
  await esperar(rapido ? 40 : 120);
  telon.classList.remove('activo');
  await esperar(rapido ? 120 : 420);
  document.body.classList.remove('en-transicion');
  enTransicion = false;
}

// Todos los botones que llevan al mapa: JUGAR, el botón Mapa, el de la pausa y el de victoria.
porId('jugar').onclick = porId('salas').onclick = porId('elegir').onclick =
  porId('fin-mapa').onclick = () => transicion(mostrarMapa);
// Esc en el mapa regresa a la pantalla de inicio, igual que el botón ‹ Inicio.
document.addEventListener('keydown', e => {
  if (e.code === 'Escape' && !mapa.hidden && !enTransicion) porId('volver-inicio').click();
});
// Borra los cristales guardados y vuelve a bloquear todo menos el nivel 1.
// Pide un segundo toque para no borrar el progreso por accidente.
let confirmarBorrado;
porId('reiniciar-progreso').onclick = function () {
  if (!confirmarBorrado) {
    this.textContent = '¿Borrar todo? Toca otra vez';
    confirmarBorrado = setTimeout(() => {
      confirmarBorrado = null;
      this.textContent = 'Reiniciar progreso';
    }, 3000);
    return;
  }
  clearTimeout(confirmarBorrado);
  confirmarBorrado = null;
  for (const sala of niveles) {
    progreso.set(sala, 0);
    try { localStorage.removeItem('circuito.cristales.' + sala.id); } catch {}
  }
  this.textContent = 'Progreso reiniciado';
  setTimeout(() => { this.textContent = 'Reiniciar progreso'; }, 1500);
};
// El botón ‹ Inicio vuelve a la portada.
porId('volver-inicio').onclick = () => transicion(() => {
  mapa.hidden = true;
  porId('inicio').hidden = false;
  porId('jugar').focus({ preventScroll: true });
});
