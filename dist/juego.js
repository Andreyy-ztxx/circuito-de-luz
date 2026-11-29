'use strict';

const porId = id => document.getElementById(id);
const tablero = porId('tablero');
const ctx = tablero.getContext('2d');
const menu = porId('menu');
const movil = matchMedia('(max-width: 600px) and (orientation: portrait)');
const movimientoReducido = matchMedia('(prefers-reduced-motion: reduce)');
const teclas = new Set();
let nivel, partida, escena;
let tiempoVisual = 0, anterior = null, acumulado = 0;
let saltar = false, soltarSalto = false;
let aviso = '', duracionAviso = 0;
let audio;
let sonido = true;

function reloj(segundos) {
  const n = Math.floor(segundos);
  return String(Math.floor(n/60)).padStart(2,'0') + ':' + String(n%60).padStart(2,'0');
}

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

function habilitarAudio() {
  if (!sonido) return;
  const Contexto = window.AudioContext || window.webkitAudioContext;
  if (!Contexto) return;
  audio ??= new Contexto();
  if (audio.state === 'suspended') audio.resume().catch(() => {});
}
const notas = { salto:[230], palanca:[320,480], fragmento:[660,880], caída:[160,95], victoria:[392,494,587,784] };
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

function limpiarEntrada() {
  teclas.clear(); saltar = false; soltarSalto = false; acumulado = 0;
}
function decir(mensaje) {
  aviso = mensaje; duracionAviso = 2.4;
}
function cargarSala(sala) {
  limpiarEntrada();
  nivel = sala; partida = iniciarPartida(nivel); escena = crearEscena(nivel);
  tiempoVisual = 0; duracionAviso = 0;
  document.body.dataset.sala = nivel.id;
  porId('numero-sala').textContent = 'Sala 0'+(niveles.indexOf(nivel)+1)+' / 03';
  porId('nombre-sala').textContent = nivel.nombre;
  tablero.setAttribute('aria-label',nivel.nombre+' · plataformas y espejos');
  if (menu.open) menu.close();
  tablero.focus({preventScroll:true});
}
function mostrarPanel(vista) {
  limpiarEntrada();
  for (const nombre of ['pausa','salas','victoria']) porId('vista-'+nombre).hidden = vista!==nombre;
  menu.dataset.vista = vista;
  porId('detalle-panel').textContent = vista==='salas' ? 'Circuito de Luz' : nivel.nombre;
  porId('titulo-panel').textContent = {pausa:'Pausa',salas:'Elegir sala',victoria:nivel===niveles.at(-1)?'¡Templo completado!':'¡Sala completada!'}[vista];
  porId('volver-control').hidden = partida.reaparicion === nivel.posiciones.S;
  porId('cerrar').hidden = vista==='victoria';
  if(vista==='salas') document.querySelectorAll('.carta').forEach((b,i)=>b.setAttribute('aria-current',String(niveles[i]===nivel)));
  if(vista==='victoria'){
    porId('fin-fragmentos').textContent = partida.fragmentos.size+'/'+nivel.fragmentos.length;
    porId('fin-tiempo').textContent = reloj(partida.tiempo);
    porId('fin-caidas').textContent = partida.caidas;
    porId('siguiente').textContent = nivel===niveles.at(-1)?'Elegir sala':'Siguiente sala';
  }
  if(!menu.open) menu.showModal();
  const foco = vista==='pausa'? porId('continuar') : vista==='victoria'? porId('siguiente') : document.querySelector('.carta[aria-current="true"]');
  foco.focus();
}
function cerrarPanel() {
  if (partida.ganada) mostrarPanel('victoria');
  else {menu.close();tablero.focus();}
}
menu.addEventListener('cancel',e=>{e.preventDefault();cerrarPanel();});
porId('ajustes').onclick = ()=>mostrarPanel('pausa');
porId('salas').onclick = porId('elegir').onclick = ()=>mostrarPanel('salas');
porId('cerrar').onclick = porId('continuar').onclick = cerrarPanel;
porId('reiniciar').onclick = porId('repetir').onclick = ()=>cargarSala(nivel);
porId('volver-control').onclick = ()=>{reaparecer(partida);cerrarPanel();decir('De vuelta al punto de control.');};
porId('siguiente').onclick = ()=>{
  const siguiente=niveles[niveles.indexOf(nivel)+1];
  if(siguiente) cargarSala(siguiente); else mostrarPanel('salas');
};
niveles.forEach((sala,i)=>{
  const boton=document.createElement('button');
  boton.type='button';boton.className='carta';
  const fondo=document.createElement('img');fondo.src=sala.fondo;fondo.alt='';
  const datos=document.createElement('span');datos.className='datos-carta';
  const numero=document.createElement('span');numero.className='detalle';numero.textContent='Sala 0'+(i+1);
  const nombre=document.createElement('strong');nombre.textContent=sala.nombre;
  const descripcion=document.createElement('small');descripcion.textContent=sala.descripcion;
  datos.append(numero,nombre,descripcion);boton.append(fondo,datos);boton.onclick=()=>cargarSala(sala);
  porId('lista-salas').append(boton);
});

function accionar() {
  habilitarAudio();
  if(menu.open || partida.ganada) return;
  const controlPrevio=partida.reaparicion;
  const id=accionarPalanca(partida);
  if(!id) {decir('Acércate a una palanca para girar su espejo.');return;}
  sonar('palanca');
  const [x,y]=centro(nivel.posiciones[id]);
  chispear(escena,x,y,esmaltes[id]);
  duracionAviso=0;
  if(partida.reaparicion!==controlPrevio) decir('Punto de control encendido.');
}

const direcciones={ArrowLeft:'izquierda',KeyA:'izquierda',ArrowRight:'derecha',KeyD:'derecha',Space:'salto',ArrowUp:'salto',KeyW:'salto'};
function pulsar(clave,tipo){
  habilitarAudio();
  if(tipo==='salto' && !teclas.has(clave)) saltar=true;
  teclas.add(clave);
}
function soltar(clave,tipo){
  if(teclas.delete(clave) && tipo==='salto') soltarSalto=true;
}
document.addEventListener('keydown',e=>{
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
document.querySelectorAll('[data-control]').forEach(boton=>{
  const tipo=boton.dataset.control;
  boton.addEventListener('pointerdown',e=>{
    e.preventDefault();boton.setPointerCapture(e.pointerId);pulsar(tipo,tipo);
  });
  boton.addEventListener('lostpointercapture',()=>soltar(tipo,tipo));
});
porId('accion').onclick=accionar;
window.addEventListener('blur',limpiarEntrada);
document.addEventListener('visibilitychange',()=>{
  limpiarEntrada();anterior=null;
  if(document.hidden && partida.iniciada && !partida.ganada && !menu.open) mostrarPanel('pausa');
});
function mantenerTexto(id,texto){
  const elemento=porId(id);
  if(elemento.textContent!==texto) elemento.textContent=texto;
}
function pistaActual(){
  if(duracionAviso>0) return aviso;
  if(partida.ganada) return 'Portal atravesado.';
  const palanca=palancaCercana(partida);
  if(palanca) return 'Acciona la palanca '+palanca.toUpperCase()+' para girar su espejo.';
  if(partida.circuito.sensor==='R') return 'El portal está abierto.';
  if(partida.circuito.sensor==='P') return 'Cruza el puente de luz.';
  if(partida.circuito.sensor==='L') return 'Elevador activo. Alcanza la cornisa.';
  return partida.iniciada?'Dirige la luz hacia un sensor.':'Busca la palanca junto al elevador.';
}
function eventoJuego(evento){
  sonar(evento);
  const [x,y]=centro(partida.jugador);
  if(evento==='fragmento'){
    chispear(escena,x,y,'#adffdf',14); decir('Fragmento de luz recogido.');
  }else if(evento==='caída'){
    chispear(escena,x,y,'#f0ca90'); decir('De vuelta al punto de control.');
  }else if(evento==='aterrizaje') chispear(escena,x,y+14,'#bfb990',3);
  else if(evento==='victoria') mostrarPanel('victoria');
}
function cuadro(ahora){
  const dt=anterior===null?0:Math.min((ahora-anterior)/1000,0.06);
  anterior=ahora;
  if(!menu.open){
    tiempoVisual+=dt;
    duracionAviso-=dt;
    acumulado+=dt;
    const izq=teclas.has('ArrowLeft') || teclas.has('KeyA') || teclas.has('izquierda');
    const der=teclas.has('ArrowRight') || teclas.has('KeyD') || teclas.has('derecha');
    const paso=1/120;
    while(acumulado>=paso && !menu.open){
      acumulado-=paso;
      const eventos=avanzarFisica(partida,{horizontal:Number(der)-Number(izq),saltar,soltarSalto},paso);
      saltar=false;soltarSalto=false;
      eventos.forEach(eventoJuego);
    }
    actualizarEscena(escena,partida,dt);
  }
  const ancho=movil.matches?448:640;
  if(tablero.width!==ancho*2) tablero.width=ancho*2;
  dibujarEscena(ctx,escena,partida,movimientoReducido.matches?0:tiempoVisual,ancho);
  mantenerTexto('contador',partida.fragmentos.size+'/'+nivel.fragmentos.length);
  mantenerTexto('tiempo',reloj(partida.tiempo));
  mantenerTexto('pista',pistaActual());
  requestAnimationFrame(cuadro);
}
cargarSala(niveles[0]);
requestAnimationFrame(cuadro);
