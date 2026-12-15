# Circuito de Luz

Juego de plataformas y acertijos con láseres, hecho para **Matemáticas Discretas I (2025963)** de la **Universidad Nacional de Colombia** (2026-02). Un zorro recorre cada nivel y acciona palancas que giran espejos. Los espejos desvían un rayo de luz, y cuando el rayo cumple la regla del nivel se abre el portal de salida.

El motor del juego es la teoría de grafos. El recorrido de la luz es un camino en un grafo dirigido, y cada modo de juego pone en práctica un tema distinto: **BFS**, **Dijkstra** y **caminos de Hamilton**.

**Integrantes:** Juan Sebastian Celis Medina, Jhon Carlos Rodríguez, Santiago Cedeño Sabogal y Andreysty Peña Pérez.

### ▶ [Jugar en línea](https://creative-sorbet-ecfa0a.netlify.app)

Funciona en computador y en celular, sin instalar nada.

| | |
|---|---|
| 🎬 **Video** | [Ver en YouTube](https://youtu.be/nhzUhCTrGp8) (3:58) |
| 📄 **Documento matemático** | [documento-matematico.pdf](docs/documento-matematico.pdf) |
| 🔗 **Todo en un lugar** | [ubiquitous-daffodil-890e79.netlify.app](https://ubiquitous-daffodil-890e79.netlify.app) |

<img src="docs/qr-enlaces.png" alt="QR a la página de enlaces" width="160">

---

## Cómo jugar

La forma más fácil es el [enlace de arriba](https://creative-sorbet-ecfa0a.netlify.app). Para jugar sin internet, basta con abrir `dist/index.html` en el navegador, y también funciona en celular.

Si el navegador bloquea las imágenes al abrir el archivo directamente, se puede servir la carpeta con un servidor local:

```bash
python3 -m http.server 8000 --directory dist
# y abrir http://localhost:8000
```

### Controles

| Acción | Teclado | Celular |
|---|---|---|
| Moverse | ← → o A / D | botones ◀ ▶ |
| Saltar (si lo mantienes, salta más alto) | Espacio, ↑ o W | Saltar |
| Girar el espejo de la palanca cercana | E | Accionar |
| Pausa | Esc | botón ⚙ |
| Volver al mapa | botón **Mapa** o, en la pausa, **Volver al mapa** | botón del mapa |
| Volver a la portada (desde el mapa) | Esc o **‹ Inicio** | **‹ Inicio** |

El juego abre en una portada con el botón **JUGAR**, que lleva al mapa de niveles. Al terminar un nivel aparecen dos opciones: **Volver a jugar**, que reinicia el mismo nivel, y **Continuar**, que vuelve al mapa. Los cambios de pantalla usan un fundido a oscuro.

Cada palanca tiene una letra y gira el espejo que lleva esa misma letra (`/` ↔ `\`). Si el zorro cae al agua o a las espinas, vuelve al inicio del nivel.

### Calificación

Al ganar, el juego da de 1 a 3 cristales ◆, según qué tan cerca quedó tu solución de la mejor posible. El juego calcula ese óptimo al cargar cada nivel; nadie lo escribe a mano.

- **Láseres y Circuitos:** se compara cuántas veces giraste espejos con el mínimo que calcula BFS.
- **Energía:** se compara cuánta energía gastó la luz con la ruta más barata que calcula Dijkstra.

---

## Mapa de niveles

Los 15 niveles forman un camino con bifurcaciones que mezcla los tres modos. Cada gema muestra el número del nivel en el mapa, y su color indica el modo: turquesa para Láseres, naranja para Energía y morado para Circuitos. Ese mismo número aparece en el juego, por ejemplo "Nivel 9 · Circuitos".

**Desbloqueo.** Al empezar solo está abierto el nivel 1, y los demás tienen un candado. Ganar un nivel desbloquea los niveles a los que llegan sus caminos. Los niveles recién abiertos brillan, y debajo de cada nivel ganado se ven sus cristales.

**Progreso.** Los cristales de cada nivel se guardan en el navegador (`localStorage`), así que se conservan al cerrar la página. El botón **Reiniciar progreso** de la portada los borra. Hay que tocarlo dos veces para evitar borrarlos por accidente.

**El mapa también es un grafo.** Es un grafo dirigido acíclico con 15 vértices y 20 aristas, y desde el nivel 1 se puede llegar a todos los demás. Hay 8 caminos distintos del nivel 1 al 15, y todos tienen 6 aristas, es decir, cada ruta completa pasa por 7 niveles. Un nivel está desbloqueado si es el 1 o si ya ganaste un nivel con una arista hacia él.

---

## Los tres modos

| Modo | Qué pide el nivel | Tema de grafos |
|---|---|---|
| 1 · Láseres | Llevar la luz al receptor final. | Grafo dirigido, BFS |
| 2 · Energía | Llegar al receptor sin gastar más energía de la que hay. | Grafo con pesos, Dijkstra |
| 3 · Circuitos | Pasar por todos los receptores de paso, una vez cada uno, y terminar en el receptor final. | Camino de Hamilton |

### Modelo matemático

**El grafo del rayo (motor común).** Cada nivel es una rejilla de 20 × 12 casillas. Sea *C* el conjunto de casillas y *D* = {N, E, S, O} el de direcciones. La luz es un camino en el grafo dirigido

> *G* = (*V*, *A*), con *V* = *C* × *D*

donde el vértice (*c*, *d*) significa "la luz está en la casilla *c* y avanza en la dirección *d*".

- **Espejos.** Cada espejo es una función biyectiva σ : *D* → *D*. Los espejos `/` y `\` son funciones distintas, y cada una es su propia inversa: σ(σ(*d*)) = *d*.
- **Aristas.** De cada vértice sale a lo sumo una arista, así que el recorrido de la luz queda completamente determinado.
- **Palancas.** Una palanca cambia la función de un espejo, es decir, cambia las aristas del grafo. Jugar consiste en elegir aristas.

**Láseres: configuraciones y BFS.** Si un nivel tiene *k* espejos de palanca, por la regla del producto hay 2^*k* posiciones posibles. Cada posición se guarda como un número binario, en el que el bit *i* indica si el espejo *i* está girado. Dos posiciones son vecinas si difieren en un solo espejo, así que el grafo de posiciones es el hipercubo *Q_k*. El mínimo de giros es la distancia en *Q_k* desde la posición inicial hasta la posición ganadora más cercana, y la calcula una búsqueda en anchura (BFS).

**Energía: grafo con pesos y Dijkstra.** Los vértices son el emisor, los espejos y el receptor. Cada tramo recto entre dos de ellos es una arista, y su peso es el número de casillas que recorre. El nivel da un presupuesto de energía *P*. Dijkstra calcula la ruta más barata *d*, que el juego muestra como "Mejor ruta: gasta *d*", y los pesos se dibujan sobre el mapa.

**Circuitos: camino de Hamilton.** Sea *Q* el conjunto de receptores de paso. El nivel se gana si la luz llega al receptor final después de pasar por cada receptor de *Q* exactamente una vez. Si la luz repite un receptor, se corta.

---

## Los 15 niveles

Para comprobar cada nivel, un programa probó con el motor real del juego todas las 2^*k* posiciones de los espejos y contó cuántas ganan. En los cinco niveles de Energía, el valor de Dijkstra coincide con la ruta ganadora más barata encontrada al probar todas las posiciones. Además, cada nivel se jugó de principio a fin en el navegador, con teclado y entrando desde el mapa, en tamaño computador y en tamaño celular.

| Modo | Nivel | En el mapa | *k* | Posiciones 2^*k* | Ganan | Óptimo |
|---|---|---|---|---|---|---|
| Láseres | 1 · Primer reflejo | 1 | 1 | 2 | 1 | 1 giro |
| | 2 · Dos caminos | 2 | 2 | 4 | 3 | 1 giro |
| | 3 · El rodeo | 3 | 4 | 16 | 6 | 2 giros |
| | 4 · Columnas | 4 | 4 | 16 | 3 | 2 giros |
| | 5 · El templo de espejos | 5 | 5 | 32 | 3 | 4 giros |
| Energía | 1 · Corto o largo (*P* = 20) | 6 | 1 | 2 | 1 | gasta 18 |
| | 2 · Tres rutas (*P* = 22) | 8 | 3 | 8 | 6 | gasta 19 |
| | 3 · El puente (*P* = 24) | 10 | 3 | 8 | 3 | gasta 20 |
| | 4 · Dos puentes (*P* = 31) | 12 | 4 | 16 | 4 | gasta 23 |
| | 5 · Tres puentes (*P* = 33) | 13 | 6 | 64 | 5 | gasta 25 |
| Circuitos | 1 · Tres receptores (\|*Q*\| = 3) | 7 | 2 | 4 | 2 | 1 giro |
| | 2 · El desvío (\|*Q*\| = 4) | 9 | 3 | 8 | 2 | 2 giros |
| | 3 · Doble vuelta (\|*Q*\| = 6) | 11 | 4 | 16 | 4 | 2 giros |
| | 4 · El atajo (\|*Q*\| = 7) | 14 | 4 | 16 | 1 | 4 giros |
| | 5 · El circuito final (\|*Q*\| = 7) | 15 | 4 | 16 | 1 | 4 giros |

En cada modo la dificultad sube nivel a nivel. Hay más espejos y menos posiciones que ganan, y las estructuras se complican: agua y espinas más anchas, columnas y plataformas que hay que escalar, y palancas en lo alto.

---

## Lo que demostramos

Cada modo tiene una propiedad que se demuestra a partir del modelo. Las tres usan el mismo hecho del grafo del rayo: **de cada vértice sale a lo sumo una arista**, así que cada rayo sigue un único camino.

1. **Láseres: BFS da el mínimo de giros.** El mínimo de giros de un nivel es la menor cantidad de espejos que hay que cambiar para llegar a una posición ganadora, y BFS encuentra ese número.
   - *La luz solo depende de cómo quedaron los espejos.* De cada vértice sale a lo sumo una arista, así que el orden de los giros no importa.
   - *Girar un espejo dos veces es como no girarlo* (`/` → `\` → `/`). Al final, un espejo queda cambiado solo si se giró un número impar de veces.
   - *Cuenta mínima.* Si una posición ganadora cambia *d* espejos, cada uno se giró al menos una vez: hacen falta al menos *d* giros, y girar cada uno una vez da exactamente *d*.
   - *BFS lo encuentra.* BFS revisa primero las posiciones a 1 giro, luego a 2, y así; la primera que gana está a la menor distancia.

   Ejemplo: en "Columnas" hay 4 espejos y 16 posiciones; ganan 3, y la más cercana cambia 2 espejos, así que el mínimo es 2 giros. Además, nunca hacen falta más giros que espejos.

2. **Energía: los 3 cristales piden justo el mínimo.** El valor que calcula Dijkstra es exactamente la menor energía posible. *Existe:* Dijkstra encuentra un camino real del emisor al receptor, y si se ponen los espejos como lo usa ese camino, la luz lo sigue. *Ninguno cuesta menos:* Dijkstra siempre saca el vértice pendiente más cercano, y como todos los pesos son positivos, cualquier otro camino pasa por un vértice que ya está igual o más lejos y después solo suma más. La energía que da cada nivel (*P*) y el margen para 2 o 1 cristal son reglas de diseño que elegimos nosotros; eso no se demuestra.

3. **Circuitos: un receptor de paso con una sola entrada va en un extremo.** En un camino de Hamilton, todo receptor que queda en el medio necesita dos conexiones, una para entrar y otra para salir. Si a un receptor de paso solo se puede llegar por un lado, tiene que ser el primero o el último del recorrido. Como un camino tiene un solo primero y un solo último, **un nivel con 3 o más receptores así no tiene solución**. Con esto revisamos que nuestros niveles sí se puedan ganar.

---

## Estructura del repositorio

```
dist/
├── index.html    Página del juego (portada, mapa, tablero, menús y controles táctiles)
├── estilos.css   Estilos del juego y de la portada, y versión para celular
├── mapa.css      Estilos del mapa de niveles, candados y transiciones
├── rayo.js       Motor (core): grafo del rayo, espejos como funciones y recorrido de la luz
├── reglas.js     Cuándo se gana, BFS de giros mínimos, grafo con pesos y Dijkstra
├── niveles.js    Los 15 niveles escritos como mapas de casillas
├── partida.js    Estado de una partida (espejos, giros, tiempo)
├── fisica.js     Movimiento del zorro: correr, saltar, gravedad, agua y espinas
├── escena.js     Dibujo del nivel en el canvas
├── juego.js      Teclado, botones, sonidos, menús y ciclo del juego
├── inicio.js     Portada y mapa de niveles: el mapa es un grafo dirigido de 15 vértices; desbloqueo, progreso y transiciones
└── arte/         Fondos de cada nivel, portada, pergamino del mapa, zorro, portal y créditos
```

Está hecho en HTML, CSS y JavaScript, sin librerías.

### Cómo se escribe un nivel

Cada nivel es un objeto en `datosNiveles` (`dist/niveles.js`). El "cielo" son 9 filas de 20 caracteres, y el suelo se arma solo a partir de las palancas, los bloques y los peligros:

| Símbolo | Pieza |
|---|---|
| `E` | Emisor (de ahí sale la luz hacia la derecha) |
| `R` | Receptor final (abre el portal) |
| `o` | Receptor de paso (modo Circuitos) |
| `/` `\` | Espejo fijo |
| `1`–`9` | Espejo de palanca (la palanca `a` gira el espejo `1`, la `b` el `2`, …) |
| `#` | Piedra: plataforma para el zorro y obstáculo para la luz |

```js
{
  nombre: 'Primer reflejo', modo: 'laser', fondo: 'acueducto',
  cielo: [ /* 9 filas de 20 caracteres */ ],
  espejos:  { 1: '/' },             // posición inicial de cada espejo de palanca
  palancas: { a: 10 },              // columna en el suelo, o [columna, fila] sobre una plataforma
  bloques:  [5, 6],                 // (opcional) piedras a ras del suelo, sirven de escalón
  peligros: { 9: '~', 10: '^' },    // agua (~) o espinas (^) en el suelo
  energia:  20,                     // solo en modo Energía: presupuesto P
}
```

El óptimo del nivel (BFS o Dijkstra) se calcula solo al cargarlo.
