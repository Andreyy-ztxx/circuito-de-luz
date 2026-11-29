'use strict';

// El mundo se dibuja en píxeles de arte. El lienzo visible tiene resolución doble.
const baldosa = 32;
const temas = {
  acueducto: { sombra: '#202f37', roca: '#53605a', veta: '#77826a', cara: '#a09069', borde: '#cfbf89', musgo: '#70a06c', hojas: '#b5cc77', agua: '#236c76' },
  espinas: { sombra: '#261e39', roca: '#51425c', veta: '#71627c', cara: '#93778a', borde: '#d3a4ac', musgo: '#ac668c', hojas: '#efabd0', agua: '#51426e' },
  observatorio: { sombra: '#172b42', roca: '#40526a', veta: '#688196', cara: '#948675', borde: '#dcbe83', musgo: '#67989a', hojas: '#a7c6b4', agua: '#283d68' },
};
const esmaltes = { 1: '#ffbb5f', 2: '#79e2cf', 3: '#f19abe', 4: '#a7b7ff' };

function imagenLocal(ruta) {
  const imagen = new Image();
  imagen.src = ruta;
  return imagen;
}

const zorro = imagenLocal('arte/zorro.webp');
const portal = imagenLocal('arte/portal.webp');

function caja(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function trazo(ctx, puntos, color, ancho = 1) {
  ctx.beginPath();
  ctx.moveTo(...puntos[0]);
  for (const punto of puntos.slice(1)) ctx.lineTo(...punto);
  ctx.lineWidth = ancho;
  ctx.strokeStyle = color;
  ctx.stroke();
}

function forma(ctx, puntos, color) {
  ctx.beginPath();
  ctx.moveTo(...puntos[0]);
  for (const punto of puntos.slice(1)) ctx.lineTo(...punto);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function disco(ctx, x, y, radio, color) {
  ctx.beginPath();
  ctx.arc(x, y, radio, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

function halo(ctx, x, y, radio, color) {
  const gradiente = ctx.createRadialGradient(x, y, 0, x, y, radio);
  gradiente.addColorStop(0, color);
  gradiente.addColorStop(1, 'transparent');
  ctx.fillStyle = gradiente;
  ctx.fillRect(x - radio, y - radio, radio * 2, radio * 2);
}

function estrella(ctx, x, y, radio, color) {
  forma(ctx, [[x, y-radio], [x+1, y-1], [x+radio, y], [x+1, y+1], [x, y+radio], [x-1, y+1], [x-radio, y], [x-1, y-1]], color);
}

function cristal(ctx, x, y, radio, tono = '#78edde') {
  forma(ctx, [[x, y-radio], [x+radio*0.72, y-1], [x, y+radio], [x-radio*0.72, y-1]], '#163637');
  forma(ctx, [[x, y-radio+1], [x+radio*0.57, y-1], [x, y+radio-2], [x-radio*0.57, y-1]], tono);
  forma(ctx, [[x, y-radio+1], [x, y], [x-radio*0.57, y-1]], '#f0fff1');
  forma(ctx, [[x, y], [x+radio*0.57, y-1], [x, y+radio-2]], '#309eab');
}

function insignia(ctx, x, y, letra, color) {
  caja(ctx, x-4, y-5, 9, 10, '#202d32');
  caja(ctx, x-5, y-4, 11, 8, '#29343b');
  caja(ctx, x-3, y-5, 7, 1, color);
  ctx.fillStyle = color;
  ctx.font = 'bold 8px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(letra, x+0.3, y+0.7);
}

function centro(posicion) {
  return [(posicion.x + 0.5) * baldosa, (posicion.y + 0.5) * baldosa];
}

// La semilla mantiene quietos los detalles de piedra y vegetación.
function semilla(inicial) {
  let estado = inicial;
  return () => {
    estado = (Math.imul(1664525, estado) + 1013904223) >>> 0;
    return estado / 4294967296;
  };
}

function soportes(ctx, nivel, x, y, ancho, tema) {
  if (y >= (nivel.mapa.length-1) * baldosa) return;
  ctx.save();
  ctx.globalAlpha = 0.78;
  if (nivel.id === 'acueducto') {
    const arcos = Math.max(1, Math.round(ancho / 67));
    const paso = ancho / arcos;
    for (let i = 0; i < arcos; i++) {
      const cx = x + paso * (i+0.5);
      const radio = paso / 2 - 6;
      const base = y + 26 + radio;
      ctx.beginPath();
      ctx.moveTo(cx-radio, 352);
      ctx.lineTo(cx-radio, base);
      ctx.arc(cx, base, radio, Math.PI, 2*Math.PI);
      ctx.lineTo(cx+radio, 352);
      ctx.strokeStyle = '#334c51';
      ctx.lineWidth = 9;
      ctx.stroke();
      for (const lateral of [-1, 1]) {
        const px = cx + lateral * radio;
        caja(ctx, px-6, base+1, 12, 6, '#69796e');
        caja(ctx, px-4, base+7, 2, 352-base, '#84907c');
        for (let py = base+22; py < 352; py += 20) caja(ctx, px-4, py, 8, 2, '#455d5b');
      }
    }
  } else if (nivel.id === 'espinas') {
    for (const px of [x+12, x+ancho-12]) {
      for (let py = 0; py < y; py += 9) {
        caja(ctx, px, py, 3, 5, '#493846');
        caja(ctx, px+1, py+4, 1, 5, '#a38881');
      }
    }
  } else {
    for (const px of [x+9, x+ancho-9]) {
      trazo(ctx, [[px, y+12], [px, y+43], [x+ancho/2, y+19]], tema.sombra, 4);
      trazo(ctx, [[px+1, y+15], [px+1, y+39]], '#938c73', 1);
    }
  }
  ctx.restore();
}

function plataforma(ctx, nivel, x, y, ancho, tema) {
  const azar = semilla(71 + x * 19 + y * 31);
  const fondo = y >= (nivel.mapa.length-1) * baldosa;
  const alto = fondo ? baldosa + 7 : 22;
  soportes(ctx, nivel, x, y, ancho, tema);
  caja(ctx, x, y, ancho, alto, tema.sombra);
  for (let fila = 0; fila < 3; fila++) {
    const py = y + fila * 10 + 3;
    if (py >= y + alto) break;
    for (let px = x - (fila % 2) * 13; px < x+ancho; px += 27) {
      const inicio = Math.max(x, px);
      const fin = Math.min(px+26, x+ancho);
      const largo = fin - inicio;
      if (largo <= 1) continue;
      const h = Math.min(9, y + alto - py);
      caja(ctx, inicio, py, largo, h, fila === 0 ? tema.cara : tema.roca);
      caja(ctx, inicio+1, py, largo-2, 1, fila === 0 ? tema.borde : tema.veta);
      caja(ctx, inicio+1, py+1, 1, Math.min(3, h-1), tema.veta);
      if (largo > 9) {
        const marca = inicio + 3 + azar() * (largo-8);
        caja(ctx, marca, py+3, 3+azar()*4, 1, tema.veta);
        if (azar() > 0.55) trazo(ctx, [[marca+3, py], [marca+1, py+2], [marca+2, py+4]], tema.sombra);
      }
    }
  }
  caja(ctx, x, y, ancho, 2, tema.musgo);
  for (let px = x; px < x+ancho-2; px += 4 + Math.floor(azar()*6)) {
    const largo = Math.min(3 + Math.floor(azar()*9), x+ancho-px);
    caja(ctx, px, y, largo, 1, tema.hojas);
    if (azar() > 0.65) {
      caja(ctx, px+1, y-2, 1, 3, tema.musgo);
      caja(ctx, px+2, y-3, 2, 1, tema.hojas);
    }
    if (!fondo && azar() > 0.65) {
      const altoLiana = 4 + Math.floor(azar()*12);
      caja(ctx, px, y+alto-1, 1, altoLiana, tema.musgo);
      caja(ctx, px-2, y+alto+2, 3, 2, tema.veta);
      caja(ctx, px+1, y+alto+altoLiana-3, 2, 2, tema.musgo);
    }
  }
}

function mastil(ctx, x, arriba, abajo) {
  caja(ctx, x-3, arriba, 6, abajo-arriba, '#344348');
  caja(ctx, x-2, arriba, 1, abajo-arriba, '#a18b61');
  caja(ctx, x+1, arriba, 1, abajo-arriba, '#596763');
  for (let y = arriba+14; y < abajo-4; y += 26) {
    caja(ctx, x-4, y, 8, 3, '#485450');
    caja(ctx, x-4, y, 8, 1, '#b0a070');
  }
  caja(ctx, x-6, abajo-4, 12, 4, '#4a514a');
}

function crearEscena(nivel) {
  const capa = document.createElement('canvas');
  capa.width = nivel.mapa[0].length * baldosa;
  capa.height = nivel.mapa.length * baldosa;
  const ctx = capa.getContext('2d');
  const tema = temas[nivel.id];
  // Los espejos de una misma columna comparten un soporte del observatorio.
  const columnas = new Map();
  for (const [pieza, posicion] of Object.entries(nivel.posiciones)) {
    if (pieza !== 'E' && !(pieza in nivel.orientacionesIniciales)) continue;
    columnas.set(posicion.x, Math.min(posicion.y, columnas.get(posicion.x) ?? Infinity));
  }
  for (const [col, fila] of columnas) {
    let suelo = fila+1;
    while (suelo < nivel.mapa.length && nivel.mapa[suelo][col] !== '#') suelo++;
    mastil(ctx, (col+0.5)*baldosa, (fila+0.5)*baldosa, suelo*baldosa);
  }
  for (const sensor of ['L', 'R', 'P']) {
    if (!nivel.posiciones[sensor]) continue;
    const [cx, cy] = centro(nivel.posiciones[sensor]);
    let y = cy-13;
    while (y > 0 && contenido(nivel.mapa, Math.floor(cx/baldosa), Math.floor(y/baldosa)) !== '#') {
      caja(ctx, cx-1, y-5, 2, 5, '#454d46');
      caja(ctx, cx-1, y-5, 1, 2, '#c0ad82');
      y -= 5;
    }
  }
  nivel.mapa.forEach((fila, y) => {
    for (const tramo of fila.matchAll(/#+/g)) {
      plataforma(ctx, nivel, tramo.index*baldosa, y*baldosa, tramo[0].length*baldosa, tema);
    }
  });
  const azar = semilla(310 + nivel.posiciones.S.x);
  const motas = Array.from({length: 28}, () => ({ x: azar()*capa.width, y: azar()*capa.height, fase: azar()*7 }));
  const angulos = {};
  for (const [id, orientacion] of Object.entries(nivel.orientacionesIniciales)) {
    angulos[id] = anguloEspejo(orientacion);
  }
  return { capa, fondo: imagenLocal(nivel.fondo), tema, motas, angulos, particulas: [], camara: null };
}

function anguloEspejo(orientacion) {
  return orientacion === 'ascendente' ? -Math.PI/4 : Math.PI/4;
}

function chispear(escena, x, y, color, cantidad = 10) {
  for (let i = 0; i < cantidad; i++) {
    escena.particulas.push({
      x, y, vx: (Math.random()-0.5)*54, vy: -8-Math.random()*34,
      vida: 0.28 + Math.random()*0.35, color,
    });
  }
}

function actualizarEscena(escena, partida, dt) {
  for (const [id, orientacion] of Object.entries(partida.orientaciones)) {
    const meta = anguloEspejo(orientacion);
    escena.angulos[id] += (meta-escena.angulos[id]) * Math.min(1, dt*20);
  }
  for (const p of escena.particulas) {
    p.x += p.vx*dt;
    p.y += p.vy*dt;
    p.vy += 68*dt;
    p.vida -= dt;
  }
  escena.particulas = escena.particulas.filter(p => p.vida > 0);
}

function dibujarFondo(ctx, escena, ancho, alto, t) {
  if (escena.fondo.naturalWidth) {
    ctx.imageSmoothingEnabled = true;
    const fraccion = escena.camara / Math.max(1, escena.capa.width-ancho);
    const extra = 8;
    ctx.drawImage(escena.fondo, -extra-fraccion*extra, -3, ancho+extra*3, alto+6);
  } else {
    caja(ctx, 0, 0, ancho, alto, '#243f4b');
  }
  ctx.imageSmoothingEnabled = false;
  const velo = ctx.createLinearGradient(0, 0, 0, alto);
  velo.addColorStop(0, 'rgba(13,24,34,0.12)');
  velo.addColorStop(0.46, 'rgba(16,28,38,0.16)');
  velo.addColorStop(1, 'rgba(10,30,34,0.39)');
  ctx.fillStyle = velo;
  ctx.fillRect(0, 0, ancho, alto);
  for (const m of escena.motas) {
    const x = (m.x + t*(1+m.fase*0.35)) % (ancho+4);
    const y = m.y + Math.sin(t*0.45 + m.fase)*4;
    ctx.globalAlpha = 0.4 + 0.32*Math.sin(t*1.5 + m.fase);
    caja(ctx, x, y, 1, 1, '#fff0b8');
  }
  ctx.globalAlpha = 1;
}

function dibujarElevador(ctx, partida) {
  const e = partida.elevador;
  const x = e.x*baldosa, y = e.y*baldosa, ancho = e.ancho*baldosa;
  const color = partida.circuito.sensor === 'L' ? '#ffdd85' : '#b99858';
  for (const px of [x+6, x+ancho-6]) {
    const superior = e.arriba*baldosa-12;
    const inferior = e.abajo*baldosa;
    trazo(ctx, [[px, superior], [px, inferior]], '#2d4140', 3);
    for (let py = superior+4; py < inferior; py += 7) caja(ctx, px-1, py, 2, 3, '#99855c');
    disco(ctx, px, superior, 5, '#293639');
    disco(ctx, px, superior, 3, '#ae935e');
    disco(ctx, px, superior, 1, '#3d524b');
  }
  forma(ctx, [[x-2,y], [x+ancho+2,y], [x+ancho,y+8], [x+ancho-10,y+12], [x+10,y+12], [x,y+8]], '#29383b');
  caja(ctx, x, y+1, ancho, 4, '#a87b48');
  caja(ctx, x, y, ancho, 1, '#eed092');
  caja(ctx, x+5, y+6, ancho-10, 3, '#526257');
  for (let px = x+6; px < x+ancho; px += 13) {
    caja(ctx, px, y+1, 3, 7, '#5a5548');
    caja(ctx, px, y+1, 2, 2, '#e5c48b');
  }
  trazo(ctx, [[x+ancho/2-3, y+8], [x+ancho/2, y+5], [x+ancho/2+3, y+8]], color, 2);
}

function peligrosYPuente(ctx, partida, t) {
  const { nivel } = partida;
  for (const {x, y, pieza} of nivel.peligros) {
    const px=x*baldosa, py=y*baldosa;
    if (pieza === '^') {
      for (let i=0; i<4; i++) {
        const base=px+i*8, punta=py+20+(i%2)*3;
        forma(ctx, [[base,py+32], [base+5,punta], [base+9,py+32]], '#3b2447');
        forma(ctx, [[base+1,py+31], [base+5,punta+1], [base+5,py+31]], '#e6a1b4');
        caja(ctx, base+4, punta+1, 2, 2, '#ffe3d0');
      }
    } else {
      const superficie=py+12;
      caja(ctx, px, superficie+1, 32, 20, temas[nivel.id].agua);
      for (let i=0; i<32; i+=4) {
        const ola = Math.sin((px+i)*0.105+t*2);
        caja(ctx, px+i, superficie+ola, 4, 2, '#82c9c0');
        if (Math.sin((px+i)*0.15-t*1.8)>0.45) caja(ctx, px+i, superficie+6+ola, 3, 1, '#5ca3ae');
      }
    }
  }
  const activa = partida.circuito.sensor === 'P';
  nivel.mapa.forEach((fila, y) => {
    for (const puente of fila.matchAll(/=+/g)) {
      const px=puente.index*baldosa, py=y*baldosa, ancho=puente[0].length*baldosa;
      if (activa) {
        caja(ctx, px, py, ancho, 2, '#d5ffed');
        caja(ctx, px, py+2, ancho, 4, '#77cec4');
        for (let dx=0; dx<ancho; dx+=8) {
          trazo(ctx, [[px+dx,py+2], [px+dx+4,py+7], [px+dx+8,py+2]], '#378e99', 1);
        }
      } else {
        for (let dx=0; dx<ancho; dx+=14) caja(ctx, px+dx, py, 3, 1, '#7db7ba');
      }
    }
  });
}

function dibujarRayo(ctx, partida, t) {
  const circuito = partida.circuito;
  const puntos = circuito.camino.map(centro);
  const ultimo = circuito.camino[circuito.camino.length-1];
  if (circuito.repetido) puntos.push(centro(circuito.repetido));
  if (circuito.final === 'límite') {
    const dir = direccionDeSalida(partida.nivel.mapa, partida.orientaciones, ultimo);
    const [dx, dy] = desplazamientos[dir];
    const [x, y] = puntos[puntos.length-1];
    puntos.push([x+dx*baldosa/2, y+dy*baldosa/2]);
  }
  if (puntos.length < 2) return;
  ctx.save();
  ctx.lineJoin = 'round';
  trazo(ctx, puntos, 'rgba(255,155,46,0.17)', 9);
  trazo(ctx, puntos, 'rgba(255,173,45,0.48)', 4);
  trazo(ctx, puntos, '#ffcf62', 2);
  trazo(ctx, puntos, '#fff6ca', 0.9);
  ctx.setLineDash([1.5, 20]);
  ctx.lineDashOffset = -t*28;
  trazo(ctx, puntos, '#ffffff', 2);
  ctx.restore();
  if (circuito.final === 'límite') {
    const [x,y] = puntos[puntos.length-1];
    halo(ctx,x,y,9,'rgba(255,182,69,0.63)');
    estrella(ctx,x,y,2+Math.sin(t*6),'#ffeb9c');
  }
}

function emisor(ctx, x, y, direccion, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(direccion === 'O' ? -1 : 1, 1);
  forma(ctx, [[-16,-8],[-8,-13],[5,-12],[13,-5],[13,6],[3,12],[-9,11],[-16,6]], '#243338');
  forma(ctx, [[-13,-6],[-6,-10],[4,-9],[8,-5],[8,6],[-6,8],[-13,5]], '#9c774a');
  for (const dx of [-10,-5,0]) {
    caja(ctx,dx,-8,2,15,'#4c5e58');
    caja(ctx,dx,-9,2,3,'#dfb873');
  }
  caja(ctx,7,-8,5,16,'#714e32');
  caja(ctx,9,-7,4,14,'#dcb979');
  caja(ctx,12,-4,3,8,'#fff0a2');
  halo(ctx,13,0,11+Math.sin(t*3),'rgba(255,195,84,0.62)');
  ctx.restore();
}

function espejo(ctx, x, y, id, angulo) {
  const color = esmaltes[id];
  disco(ctx,x,y+1,16,'#213638');
  disco(ctx,x,y,14,'#b08b50');
  disco(ctx,x,y,12,'#3e5a57');
  disco(ctx,x,y,9,'#213e40');
  for (const [dx,dy] of [[0,-14],[-14,0],[14,0],[0,14]]) {
    caja(ctx,x+dx-2,y+dy-2,4,4,'#ceac67');
    caja(ctx,x+dx-1,y+dy-2,2,1,'#ffe4a2');
  }
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(angulo);
  caja(ctx,-15,-3,30,7,'#20323b');
  caja(ctx,-14,-2,28,4,'#68adbc');
  caja(ctx,-13,-2,26,1,'#e2ffff');
  caja(ctx,-9,-1,6,1,'#c2eeec');
  caja(ctx,-16,-3,3,6,'#c99b59');
  caja(ctx,13,-3,3,6,'#c99b59');
  ctx.restore();
  insignia(ctx,x+12,y+13,String.fromCharCode(64+Number(id)),color);
}

function palancaDibujada(ctx, x, y, id, orientacion, palancaActiva) {
  const color=esmaltes[palancas[id]];
  const alto=y+9;
  const extremo=orientacion==='ascendente' ? x+6 : x-6;
  if (palancaActiva) halo(ctx,x,y,21,'rgba(255,221,133,0.29)');
  forma(ctx, [[x-13,alto+4],[x-9,alto-1],[x+9,alto-1],[x+13,alto+4],[x+12,alto+7],[x-13,alto+7]], '#233b3b');
  caja(ctx,x-10,alto+2,20,2,'#ac8952');
  trazo(ctx,[[x,alto+1],[extremo,y-7]],'#293639',4);
  trazo(ctx,[[x,alto],[extremo,y-7]],'#e0ba7a',2);
  disco(ctx,extremo,y-8,4,'#303a3c');
  disco(ctx,extremo,y-8,2.7,color);
  disco(ctx,x,alto,3,'#bc9659');
  insignia(ctx,x+11,alto+2,id.toUpperCase(),color);
}

function receptor(ctx,x,y,tipo,activo,t) {
  const color = activo ? '#fff0b1' : '#91b4ae';
  if (activo) halo(ctx,x,y,24,'rgba(255,214,109,0.48)');
  forma(ctx,[[x,y-16],[x+12,y-7],[x+12,y+6],[x,y+17],[x-12,y+6],[x-12,y-7]],'#263b40');
  forma(ctx,[[x,y-14],[x+10,y-6],[x+10,y+5],[x,y+14],[x-10,y+5],[x-10,y-6]],'#bd9a60');
  forma(ctx,[[x,y-11],[x+8,y-5],[x+8,y+4],[x,y+11],[x-8,y+4],[x-8,y-5]],activo?'#a16b35':'#344f50');
  if (tipo === 'L') {
    for (const dy of [-1,3]) trazo(ctx,[[x-4,y+dy],[x,y+dy-4],[x+4,y+dy]],color,1.8);
  } else if (tipo === 'P') {
    trazo(ctx,[[x-5,y+3],[x-5,y-3],[x-2,y],[x+2,y],[x+5,y-3],[x+5,y+3]],color,1.4);
  } else {
    estrella(ctx,x,y,6,color);
  }
  if (activo) estrella(ctx,x+8,y-9,2+Math.sin(t*3),'#fff4cd');
}

function puerta(ctx,x,y,abierta,t) {
  const base = y + baldosa/2;
  const alto = 55, ancho = 38;
  if (abierta) halo(ctx,x,base-23,39,'rgba(118,255,218,0.58)');
  if (portal.naturalWidth) ctx.drawImage(portal,x-ancho/2,base-alto,ancho,alto);
  else caja(ctx,x-15,base-40,30,40,'#37514e');

  // Interior del marco: la misma señal abre el portal y permite la victoria.
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x-9.3,base-3.5);
  ctx.lineTo(x-9.3,base-29);
  ctx.quadraticCurveTo(x-9,base-39,x,base-39);
  ctx.quadraticCurveTo(x+9,base-39,x+9.3,base-29);
  ctx.lineTo(x+9.3,base-3.5);
  ctx.closePath();
  ctx.clip();
  if (abierta) {
    const luz = ctx.createLinearGradient(0,base-40,0,base);
    luz.addColorStop(0,'#214c59'); luz.addColorStop(0.55,'#329985'); luz.addColorStop(1,'#b6ffe6');
    ctx.fillStyle=luz;
    ctx.fillRect(x-11,base-40,22,40);
    for (let i=0;i<9;i++) {
      const py=base-4-(i*5+t*8)%36;
      caja(ctx,x-8+(i*11)%17,py,1,2,'#d9ffdd');
    }
  } else {
    caja(ctx,x-10,base-40,20,38,'#273d3c');
    for (let dx=-8;dx<=8;dx+=4) caja(ctx,x+dx,base-39,1,36,'#46615a');
    trazo(ctx,[[x-9,base-10],[x+9,base-24]],'#697668',2);
    estrella(ctx,x,base-18,4,'#b29e6d');
  }
  ctx.restore();
}

// Apoyo, suspensión, apoyo contrario y suspensión. La fase sigue la distancia recorrida.
const cicloCarrera = [1, 3, 2, 3];

function dibujarJugador(ctx,jugador) {
  const [x] = centro(jugador);
  const base = (jugador.y + pies)*baldosa;
  let fotograma = 0;
  let elevacion = 0;
  if (!jugador.enSuelo) fotograma = 3;
  else if (Math.abs(jugador.velocidadX)>0.4) {
    const fase = Math.floor(jugador.paso * 1.8) % cicloCarrera.length;
    fotograma = cicloCarrera[fase];
    if (fotograma === 3) elevacion = 2;
  }
  ctx.save();
  ctx.translate(Math.round(x*2)/2, Math.round(base*2)/2);
  ctx.scale(jugador.frente,1);
  if (jugador.enSuelo) {
    ctx.fillStyle='rgba(13,27,29,0.45)';
    ctx.beginPath();ctx.ellipse(-1,-0.2,10,2,0,0,Math.PI*2);ctx.fill();
  }
  if (zorro.naturalWidth) {
    const lado = zorro.naturalHeight;
    // Las cuatro celdas de 96 px comparten el pivote (56, 94) bajo el cuerpo.
    const escala = 36 / lado;
    ctx.drawImage(zorro, fotograma*lado, 0, lado, lado, -56*escala, -94*escala-elevacion, 36, 36);
  } else {
    forma(ctx,[[-9,-18],[-10,-29],[-3,-23],[6,-26],[9,-17],[12,-14],[4,-9],[3,0],[-5,0],[-7,-11]],'#e89148');
    caja(ctx,3,-18,2,2,'#263333');
  }
  ctx.restore();
}

function dibujarEscena(ctx, escena, partida, t, ancho) {
  const alto = escena.capa.height;
  const limite = escena.capa.width - ancho;
  const objetivo = Math.max(0, Math.min(limite,(partida.jugador.x+0.5)*baldosa - ancho/2));
  escena.camara = objetivo;
  ctx.setTransform(2,0,0,2,0,0);
  dibujarFondo(ctx,escena,ancho,alto,t);
  ctx.save();
  ctx.translate(-Math.round(objetivo),0);
  ctx.drawImage(escena.capa,0,0);
  peligrosYPuente(ctx,partida,t);
  dibujarElevador(ctx,partida);
  dibujarRayo(ctx,partida,t);
  const cerca = palancaCercana(partida);
  for (const [pieza,posicion] of Object.entries(partida.nivel.posiciones)) {
    const [x,y] = centro(posicion);
    if (pieza in partida.orientaciones) espejo(ctx,x,y,pieza,escena.angulos[pieza]);
    else if (pieza in palancas) palancaDibujada(ctx,x,y,pieza,partida.orientaciones[palancas[pieza]],cerca===pieza);
    else if (sensores.has(pieza)) receptor(ctx,x,y,pieza,partida.circuito.sensor===pieza,t);
    else if (pieza === 'E') emisor(ctx,x,y,partida.nivel.direccionInicial,t);
    else if (pieza === 'G') puerta(ctx,x,y,partida.circuito.sensor==='R',t);
  }
  partida.nivel.fragmentos.forEach((posicion,indice) => {
    if (partida.fragmentos.has(indice)) return;
    const [x,cy] = centro(posicion);
    const y = cy+Math.sin(t*2.8+indice*2)*1.5;
    halo(ctx,x,y,12,'rgba(101,255,222,0.35)');
    cristal(ctx,x,y,7);
    estrella(ctx,x+5,y-6,2+Math.sin(t*4+indice),'#f0ffcc');
  });
  dibujarJugador(ctx,partida.jugador);
  if (cerca && !partida.ganada) {
    const [x,y] = centro(partida.nivel.posiciones[cerca]);
    caja(ctx,x-6,y-25,13,12,'#223538');
    caja(ctx,x-5,y-24,11,10,'#f1d397');
    ctx.fillStyle='#303633';ctx.font='bold 9px monospace';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText('E', x+0.5, y-18.5);
  }
  for (const p of escena.particulas) {
    ctx.globalAlpha = Math.min(1,p.vida*5);
    caja(ctx,p.x,p.y,2,2,p.color);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}
