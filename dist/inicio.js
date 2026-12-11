'use strict';

// El juego inicia su primer nivel en cuanto se ejecuta juego.js.
document.getElementById('jugar').addEventListener('click', function () {
  this.disabled = true;
  const script = document.createElement('script');
  script.src = 'juego.js';
  script.onload = () => {
    document.getElementById('inicio').hidden = true;
    document.querySelector('.juego').hidden = false;
    document.getElementById('tablero').focus({ preventScroll: true });
  };
  script.onerror = () => {
    script.remove();
    this.disabled = false;
    this.textContent = 'REINTENTAR';
    this.focus();
  };
  document.head.append(script);
});
