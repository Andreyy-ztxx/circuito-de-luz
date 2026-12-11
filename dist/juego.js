'use strict';

// ============================================================
//  JUEGO: une todo y lo pone en la pantalla.
// ------------------------------------------------------------
//  Aquí están el teclado y los botones táctiles, los sonidos, los menús
//  (pausa, elegir modo, victoria), los textos de ayuda y el ciclo que
//  se repite en cada cuadro:
//    leer teclas → mover al zorro (fisica.js) → dibujar (escena.js).
//  Este archivo no tiene matemática discreta: solo muestra lo que
//  calculan "rayo.js" y "reglas.js".
// ============================================================

// Atajo para buscar un elemento del HTML por su id.
const porId = id => document.getElementById(id);
const tablero = porId('tablero');
const ctx = tablero.getContext('2d');
const menu = porId('menu');
const movil = matchMedia('(max-width: 600px) and (orientation: portrait)');
const movimientoReducido = matchMedia('(prefers-reduced-motion: reduce)');
const teclas = new Set(); // teclas que están presionadas ahora mismo
// El nivel que se juega, su partida (lo que cambia) y su escena (lo que se dibuja).
let nivel, partida, escena;
let tiempoVisual = 0, anterior = null, acumulado = 0;
let saltar = false, soltarSalto = false;
let aviso = '', duracionAviso = 0;
let audio;
let sonido = true;

// Convierte segundos en texto mm:ss para el reloj de arriba.
function reloj(segundos) {
  const n = Math.floor(segundos);
  return String(Math.floor(n/60)).padStart(2,'0') + ':' + String(n%60).padStart(2,'0');
}

// Dibuja los íconos pequeños de los botones (sol, cristal, reloj, mapa, engranaje, sonido).
function icono(canvas, tipo) {
  canvas.width = canvas.height = 80;
  const c = canvas.getContext('2d');
  c.scale(4,4);
  const oro = '#eacb8a';
  if (tipo === 'sol') {
    for (let i=0;i<8;i++) {
      c.save(); c.translate(10,10); c.rotate(i*Math.PI/4);
      forma(c, [[0,-10],[1.6,-5],[-1.6,-5]], i%2 ? '#b38b50' : oro);
      c.restore();
    }
    disco(c,10,10,6.4,'#bf945c'); disco(c,10,10,5,'#304e4d'); cristal(c,10,10,4.8);
  } else if (tipo === 'cristal') cristal(c,10,10,8);
  else if (tipo === 'reloj') {
    disco(c,10,11,7,oro); disco(c,10,11,5.4,'#283c3d');
    trazo(c,[[10,7],[10,11],[13,12]],oro,1.3); caja(c,8,1,4,2,oro);
  } else if (tipo === 'mapa') {
    trazo(c,[[2,5],[7,3],[13,5],[18,3],[18,15],[13,17],[7,15],[2,17],[2,5]],oro,1.4);
    trazo(c,[[7,4],[7,15]],oro,1); trazo(c,[[13,5],[13,16]],oro,1);
  } else if (tipo === 'engranaje') {
    for(let i=0;i<8;i++){
      c.save();c.translate(10,10);c.rotate(i*Math.PI/4);c.fillStyle=oro;c.fillRect(-1.7,-9,3.4,5);c.restore();
    }
    disco(c,10,10,6.8,oro);disco(c,10,10,3,'#283c3d');
  } else {
    forma(c,[[2,8],[6,8],[11,3],[11,17],[6,12],[2,12]],oro);
    if(sonido) {
      trazo(c,[[13,6],[15,8],[15,12],[13,14]],oro,1.4);
      trazo(c,[[15,3],[18,7],[18,13],[15,17]],oro,1);
    } else {
      trazo(c,[[14,8],[18,12]],oro,1.5); trazo(c,[[18,8],[14,12]],oro,1.5);
    }
  }
}
document.querySelectorAll('[data-icono]').forEach(c => icono(c,c.dataset.icono));

// ---------- Sonido ----------

// El navegador solo deja sonar audio después de que el jugador toca algo; aquí lo activamos.
function habilitarAudio() {
  if (!sonido) return;
  const Contexto = window.AudioContext || window.webkitAudioContext;
  if (!Contexto) return;
  audio ??= new Contexto();
  if (audio.state === 'suspended') audio.resume().catch(() => {});
}
// Las notas (en Hz) de cada efecto. No hay archivos de audio: los sonidos se generan aquí.
const notas = { salto:[230], palanca:[320,480], caída:[160,95], victoria:[392,494,587,784] };
// Toca las notas de un evento, una tras otra.
function sonar(evento) {
  if (!sonido || audio?.state !== 'running' || !notas[evento]) return;
  notas[evento].forEach((frecuencia,i) => {
    const oscilador = audio.createOscillator(), volumen = audio.createGain();
    const inicio = audio.currentTime + i*0.085;
    oscilador.type='sine'; oscilador.frequency.setValueAtTime(frecuencia,inicio);
    volumen.gain.setValueAtTime(0.001,inicio);
    volumen.gain.exponentialRampToValueAtTime(0.055,inicio+0.012);
    volumen.gain.exponentialRampToValueAtTime(0.001,inicio+0.17);
    oscilador.connect(volumen).connect(audio.destination);
    oscilador.start(inicio); oscilador.stop(inicio+0.18);
  });
}
// Botón de sonido: prende o apaga los efectos y cambia su ícono.
porId('sonido').onclick = () => {
  sonido = !sonido;
  const boton = porId('sonido');
  boton.setAttribute('aria-pressed',String(sonido));
  boton.title = sonido ? 'Silenciar efectos' : 'Activar efectos';
  boton.setAttribute('aria-label',boton.title);
  icono(boton.querySelector('canvas'),'sonido');
  habilitarAudio();
  sonar('palanca');
  tablero.focus();
};

// ---------- Niveles y menús ----------

// Olvida las teclas presionadas (al abrir un menú o cambiar de nivel), para que el zorro no siga corriendo solo.
function limpiarEntrada() {
  teclas.clear(); saltar = false; soltarSalto = false; acumulado = 0;
}
// Muestra un aviso en el letrero de abajo durante 2.4 segundos.
function decir(mensaje) {
  aviso = mensaje; duracionAviso = 2.4;
}
// Cristales en texto: por ejemplo 2 de 3 se ve como ◆◆◇.
const textoCristales = n => '◆'.repeat(n) + '◇'.repeat(3 - n);

// Empieza a jugar un nivel desde cero: nueva partida, nueva escena y nuevos textos arriba.
function cargarSala(sala) {
  limpiarEntrada();
  nivel = sala; partida = iniciarPartida(nivel); escena = crearEscena(nivel);
  tiempoVisual = 0; duracionAviso = 0;
  document.body.dataset.sala = nivel.tema;
  porId('numero-sala').textContent = etiquetaNivel(nivel);
  porId('nombre-sala').textContent = nivel.nombre;
  tablero.setAttribute('aria-label', nivel.nombre + ' · plataformas y espejos');
  if (menu.open) menu.close();
  tablero.focus({preventScroll: true});
}

// Texto corto que ubica un nivel: "Modo 1 · Láseres · Nivel 2".
function etiquetaNivel(sala) {
  return 'Modo ' + sala.numeroModo + ' · ' + sala.nombreModo + ' · Nivel ' + sala.numeroEnModo;
}

// ---------- Selector de niveles: una carta por cada nivel, agrupadas por modo ----------
// Cada carta muestra el fondo del nivel, su nombre y el tema del curso; al tocarla se carga el nivel.
niveles.forEach(sala => {
  // Antes del primer nivel de cada modo ponemos un título con el nombre del modo.
  if (sala.numeroEnModo === 1) {
    const titulo = document.createElement('h3'); titulo.className = 'titulo-modo';
    titulo.textContent = 'Modo ' + sala.numeroModo + ' · ' + sala.nombreModo + ' — ' + sala.descripcion;
    porId('lista-salas').append(titulo);
  }
  const boton = document.createElement('button');
  boton.type = 'button'; boton.className = 'carta';
  const fondo = document.createElement('img'); fondo.src = sala.fondo; fondo.alt = '';
  const datos = document.createElement('span'); datos.className = 'datos-carta';
  const numero = document.createElement('span'); numero.className = 'detalle'; numero.textContent = 'Nivel ' + sala.numeroEnModo;
  const nombre = document.createElement('strong'); nombre.textContent = sala.nombre;
  const descripcion = document.createElement('small'); descripcion.textContent = sala.descripcion;
  datos.append(numero, nombre, descripcion); boton.append(fondo, datos);
  boton.onclick = () => cargarSala(sala);
  porId('lista-salas').append(boton);
});

// Abre el menú en una de sus tres vistas: 'pausa', 'salas' (elegir modo) o 'victoria'.
function mostrarPanel(vista) {
  limpiarEntrada();
  for (const nombre of ['pausa','salas','victoria']) porId('vista-'+nombre).hidden = vista!==nombre;
  menu.dataset.vista = vista;
  porId('detalle-panel').textContent = vista==='salas' ? 'Circuito de Luz' : nivel.nombreModo + ' · ' + nivel.nombre;
  porId('titulo-panel').textContent = {pausa:'Pausa', salas:'Elegir nivel', victoria:'¡Nivel completado!'}[vista];
  porId('cerrar').hidden = vista==='victoria';
  if (vista==='salas') document.querySelectorAll('.carta').forEach((b,i) => b.setAttribute('aria-current', String(niveles[i]===nivel)));
  if (vista==='victoria') llenarVictoria();
  if (!menu.open) menu.showModal();
  const foco = vista==='pausa' ? porId('continuar') : vista==='victoria' ? porId('siguiente') : document.querySelector('.carta[aria-current="true"]');
  foco.focus();
}

// Llena la ventana de victoria: tus cristales, tu resultado y el mejor resultado posible.
// Cristales: 3 si tu ruta iguala la mejor ruta que calculó el algoritmo.
function llenarVictoria() {
  const cristales = calificar(nivel, partida);
  porId('fin-cristales').textContent = textoCristales(cristales);
  if (nivel.modo === 'energia') {
    porId('fin-etiqueta').textContent = 'Energía gastada';
    porId('fin-ruta').textContent = partida.recorrido.gasto;
    porId('fin-mejor').textContent = nivel.minimo;
    porId('fin-nota').textContent = 'La mejor ruta la calcula Dijkstra: el camino de menor peso en el grafo de tramos.';
  } else {
    porId('fin-etiqueta').textContent = 'Tus giros de espejo';
    porId('fin-ruta').textContent = partida.giros;
    porId('fin-mejor').textContent = nivel.minimo;
    porId('fin-nota').textContent = nivel.modo === 'hamilton'
      ? 'La luz encendió cada receptor una sola vez: un camino de Hamilton. El mínimo de giros lo calcula BFS.'
      : 'El mínimo de giros de espejo lo calcula BFS sobre todas las posiciones de los espejos.';
  }
  const siguiente = niveles[nivel.numero];
  porId('siguiente').textContent = !siguiente ? 'Elegir nivel'
    : siguiente.modo === nivel.modo ? 'Siguiente nivel' : 'Siguiente modo';
}
// Cierra el menú y vuelve al juego (si ya ganaste, vuelve a la ventana de victoria).
function cerrarPanel() {
  if (partida.ganada) mostrarPanel('victoria');
  else { menu.close(); tablero.focus(); }
}
// Qué hace cada botón del menú y de la barra de arriba.
menu.addEventListener('cancel', e => { e.preventDefault(); cerrarPanel(); });
porId('ajustes').onclick = () => mostrarPanel('pausa');
porId('salas').onclick = porId('elegir').onclick = () => mostrarPanel('salas');
porId('cerrar').onclick = porId('continuar').onclick = cerrarPanel;
porId('reiniciar').onclick = porId('repetir').onclick = () => cargarSala(nivel);
porId('siguiente').onclick = () => {
  const siguiente = niveles[nivel.numero];
  if (siguiente) cargarSala(siguiente); else mostrarPanel('salas');
};

// ---------- Controles ----------

// Tecla E o botón "Accionar": gira el espejo de la palanca cercana y lanza chispas de su color.
function accionar() {
  habilitarAudio();
  if (menu.open || partida.ganada) return;
  const espejo = accionarPalanca(partida);
  if (!espejo) { decir('Acércate a una palanca.'); return; }
  sonar('palanca');
  const [x, y] = centro(nivel.posiciones[espejo]);
  chispear(escena, x, y, esmaltes[espejo]);
  duracionAviso = 0;
}

// Qué hace cada tecla: flechas o A/D para moverse; Espacio, ↑ o W para saltar.
const direcciones={ArrowLeft:'izquierda',KeyA:'izquierda',ArrowRight:'derecha',KeyD:'derecha',Space:'salto',ArrowUp:'salto',KeyW:'salto'};
// Anota una tecla presionada. El salto se marca solo una vez por pulsación.
function pulsar(clave,tipo){
  habilitarAudio();
  if(tipo==='salto' && !teclas.has(clave)) saltar=true;
  teclas.add(clave);
}
// Borra una tecla soltada. Soltar el salto antes de tiempo hace un salto más bajo.
function soltar(clave,tipo){
  if(teclas.delete(clave) && tipo==='salto') soltarSalto=true;
}
// Teclado: Esc abre la pausa, E acciona, y las demás teclas mueven al zorro.
document.addEventListener('keydown',e=>{
  // En la pantalla de inicio solo cuentan Enter y Espacio, que equivalen a JUGAR.
  if(!inicio.hidden){
    if(e.code==='Enter' || e.code==='Space'){e.preventDefault();empezar();}
    return;
  }
  if(menu.open || e.ctrlKey || e.altKey || e.metaKey) return;
  if(e.code==='Escape'){e.preventDefault();mostrarPanel('pausa');return;}
  if(e.code==='Space' && e.target.closest?.('button')) return;
  if(e.code==='KeyE' && !e.repeat) accionar();
  if(direcciones[e.code]){
    e.preventDefault();
    if(!e.repeat) pulsar(e.code,direcciones[e.code]);
  }
});
document.addEventListener('keyup',e=>soltar(e.code,direcciones[e.code]));
// Botones táctiles (celular): funcionan igual que mantener presionada una tecla.
document.querySelectorAll('[data-control]').forEach(boton=>{
  const tipo=boton.dataset.control;
  boton.addEventListener('pointerdown',e=>{
    e.preventDefault();boton.setPointerCapture(e.pointerId);pulsar(tipo,tipo);
  });
  boton.addEventListener('lostpointercapture',()=>soltar(tipo,tipo));
});
porId('accion').onclick=accionar;
// Si el jugador cambia de ventana o de pestaña, soltamos todo y pausamos el juego.
window.addEventListener('blur',limpiarEntrada);
document.addEventListener('visibilitychange',()=>{
  limpiarEntrada();anterior=null;
  if(document.hidden && partida.iniciada && !partida.ganada && !menu.open) mostrarPanel('pausa');
});
// ---------- Textos de la pantalla ----------

// Cambia el texto de un elemento solo si cambió (así no se redibuja de más en cada cuadro).
function mantenerTexto(id,texto){
  const elemento=porId(id);
  if(elemento.textContent!==texto) elemento.textContent=texto;
}
// Lo que dice el letrero de abajo: la regla del nivel y qué pasó con la luz.
function pistaActual() {
  if (duracionAviso > 0) return aviso;
  if (partida.ganada) return 'Portal atravesado.';
  const r = partida.recorrido;
  const palanca = palancaCercana(partida);
  if (partida.abiertas.portal) return 'El portal está abierto: llega hasta él.';
  if (palanca) return 'Pulsa E: la palanca ' + palanca.toUpperCase() + ' gira el espejo ' + palanca.toUpperCase() + ' ( / ↔ \\ ).';
  if (r.final === 'sin energía') return 'Se acabó la energía: esta ruta es muy larga. Busca una más corta.';
  if (r.final === 'repite') return 'La luz pasó dos veces por el mismo receptor. Cada uno, una sola vez.';
  if (nivel.modo === 'hamilton' && r.final === 'receptor') return 'Llegó al receptor final, pero faltan receptores de paso por encender.';
  if (nivel.modo === 'energia') return 'El número de cada tramo es lo que cuesta. Lleva la luz al receptor gastando lo menos posible.';
  if (nivel.modo === 'hamilton') return 'Enciende todos los receptores de paso, una vez cada uno, y luego llega al receptor final.';
  return 'Gira los espejos con las palancas y lleva la luz al receptor.';
}
// El marcador de arriba: tu ruta comparada con la mejor.
function marcador() {
  const r = partida.recorrido;
  if (nivel.modo === 'energia') return 'Mejor ruta: gasta ' + nivel.minimo;
  if (nivel.modo === 'hamilton') return 'Receptores ' + r.pasos.length + '/' + nivel.totalPaso + ' · giros ' + partida.giros;
  return 'Giros de espejo ' + partida.giros + ' · mínimo ' + nivel.minimo;
}
// Contador de energía (solo en el modo energía): cuánta queda de la total.
// Aquí irá el cristal con rayo de los assets.
function mostrarEnergia() {
  const caja = porId('energia');
  caja.hidden = nivel.modo !== 'energia';
  if (caja.hidden) return;
  const restante = nivel.energia - partida.recorrido.gasto;
  mantenerTexto('energia-texto', restante + '/' + nivel.energia);
  porId('energia-relleno').style.width = (100 * restante / nivel.energia) + '%';
  caja.classList.toggle('agotada', partida.recorrido.final === 'sin energía');
}
// Qué hacer con cada cosa que avisa "fisica.js": sonar, lanzar chispas o mostrar la victoria.
function eventoJuego(evento) {
  sonar(evento);
  const [x, y] = centro(partida.jugador);
  if (evento === 'caída') { chispear(escena, x, y, '#f0ca90'); decir('¡Cuidado! De vuelta al inicio.'); }
  else if (evento === 'aterrizaje') chispear(escena, x, y+14, '#bfb990', 3);
  else if (evento === 'victoria') mostrarPanel('victoria');
}
// ---------- El ciclo del juego ----------

// Se ejecuta en cada cuadro (unas 60 veces por segundo).
// "dt" es cuánto tiempo pasó desde el cuadro anterior, en segundos.
function cuadro(ahora){
  const dt=anterior===null?0:Math.min((ahora-anterior)/1000,0.06);
  anterior=ahora;
  if(!menu.open){
    tiempoVisual+=dt;
    duracionAviso-=dt;
    acumulado+=dt;
    const izq=teclas.has('ArrowLeft') || teclas.has('KeyA') || teclas.has('izquierda');
    const der=teclas.has('ArrowRight') || teclas.has('KeyD') || teclas.has('derecha');
    // La física avanza en pasos fijos de 1/120 s: así el zorro salta igual en cualquier computador.
    const paso=1/120;
    while(acumulado>=paso && !menu.open){
      acumulado-=paso;
      const eventos=avanzarFisica(partida,{horizontal:Number(der)-Number(izq),saltar,soltarSalto},paso);
      saltar=false;soltarSalto=false;
      eventos.forEach(eventoJuego);
    }
    actualizarEscena(escena,partida,dt);
  }
  // En celular vertical se ve una parte más angosta del mapa.
  const ancho=movil.matches?448:640;
  if(tablero.width!==ancho*2) tablero.width=ancho*2;
  dibujarEscena(ctx,escena,partida,movimientoReducido.matches?0:tiempoVisual,ancho);
  mantenerTexto('contador',marcador());
  mostrarEnergia();
  mantenerTexto('tiempo',reloj(partida.tiempo));
  mantenerTexto('pista',pistaActual());
  requestAnimationFrame(cuadro);
}
// ---------- Pantalla de inicio ----------
// El nivel 1 se carga detrás; JUGAR quita la pantalla de inicio y deja jugar.
// (Más adelante JUGAR llevará al mapa de niveles.)
const inicio = porId('inicio');
function empezar() {
  if (inicio.hidden) return;
  habilitarAudio();
  sonar('victoria');
  inicio.hidden = true;
  document.body.classList.remove('en-inicio');
  limpiarEntrada();
  tablero.focus({preventScroll: true});
}
porId('jugar').onclick = empezar;

// Cargamos el primer nivel, empezamos el ciclo y dejamos el foco en JUGAR.
cargarSala(niveles[0]);
requestAnimationFrame(cuadro);
porId('jugar').focus({preventScroll: true});
