# Circuito de Luz

Juego de plataformas y acertijos con láseres, hecho para **Matemáticas Discretas I (2025963)** de la **Universidad Nacional de Colombia** (2026-02). Un zorro recorre cada nivel y acciona palancas que giran espejos. Los espejos desvían un rayo de luz, y cuando el rayo cumple la regla del nivel se abre el portal de salida.

El motor del juego es la teoría de grafos. El recorrido de la luz es un camino en un grafo dirigido, y cada modo de juego pone en práctica un tema distinto: **BFS**, **Dijkstra** y **caminos de Hamilton**.

**Integrantes:** Juan Sebastian Celis Medina, Jhon Carlos Rodríguez, Santiago Cedeño Sabogal y Andreysty Peña Pérez.

---

## Cómo jugar

No hay que instalar nada. Basta con abrir `dist/index.html` en el navegador, y también funciona en celular.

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
| Elegir nivel | botón **Niveles** | botón del mapa |

Cada palanca tiene una letra y gira el espejo que lleva esa misma letra (`/` ↔ `\`). Si el zorro cae al agua o a las espinas, vuelve al inicio del nivel.

### Calificación

Al ganar, el juego da de 1 a 3 cristales ◆, según qué tan cerca quedó tu solución de la mejor posible. El juego calcula ese óptimo al cargar cada nivel; nadie lo escribe a mano.

- **Láseres y Circuitos:** se compara cuántas veces giraste espejos con el mínimo que calcula BFS.
- **Energía:** se compara cuánta energía gastó la luz con la ruta más barata que calcula Dijkstra.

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

Para comprobar cada nivel, un programa probó con el motor real del juego todas las 2^*k* posiciones de los espejos y contó cuántas ganan. En los cinco niveles de Energía, el valor de Dijkstra coincide con la ruta ganadora más barata encontrada al probar todas las posiciones. Además, cada nivel se jugó de principio a fin en el navegador, con teclado, en tamaño computador y en tamaño celular.

| Modo | Nivel | *k* | Posiciones 2^*k* | Ganan | Óptimo |
|---|---|---|---|---|---|
| Láseres | 1 · Primer reflejo | 1 | 2 | 1 | 1 giro |
| | 2 · Dos caminos | 2 | 4 | 3 | 1 giro |
| | 3 · El rodeo | 4 | 16 | 6 | 2 giros |
| | 4 · Columnas | 4 | 16 | 3 | 2 giros |
| | 5 · El templo de espejos | 5 | 32 | 3 | 4 giros |
| Energía | 1 · Corto o largo (*P* = 20) | 1 | 2 | 1 | gasta 18 |
| | 2 · Tres rutas (*P* = 22) | 3 | 8 | 6 | gasta 19 |
| | 3 · El puente (*P* = 24) | 3 | 8 | 3 | gasta 20 |
| | 4 · Dos puentes (*P* = 31) | 4 | 16 | 4 | gasta 23 |
| | 5 · Tres puentes (*P* = 33) | 6 | 64 | 5 | gasta 25 |
| Circuitos | 1 · Tres receptores (\|*Q*\| = 3) | 2 | 4 | 2 | 1 giro |
| | 2 · El desvío (\|*Q*\| = 4) | 3 | 8 | 2 | 2 giros |
| | 3 · Doble vuelta (\|*Q*\| = 6) | 4 | 16 | 4 | 2 giros |
| | 4 · El atajo (\|*Q*\| = 7) | 4 | 16 | 1 | 4 giros |
| | 5 · El circuito final (\|*Q*\| = 7) | 4 | 16 | 1 | 4 giros |

En cada modo la dificultad sube nivel a nivel. Hay más espejos y menos posiciones que ganan, y las estructuras se complican: agua y espinas más anchas, columnas y plataformas que hay que escalar, y palancas en lo alto.

---

## Estructura del repositorio

```
dist/
├── index.html    Página del juego (barra, tablero, menús y controles táctiles)
├── estilos.css   Estilos y versión para celular
├── rayo.js       Motor (core): grafo del rayo, espejos como funciones y recorrido de la luz
├── reglas.js     Cuándo se gana, BFS de giros mínimos, grafo con pesos y Dijkstra
├── niveles.js    Los 15 niveles escritos como mapas de casillas
├── partida.js    Estado de una partida (espejos, giros, tiempo)
├── fisica.js     Movimiento del zorro: correr, saltar, gravedad, agua y espinas
├── escena.js     Dibujo del nivel en el canvas
├── juego.js      Teclado, botones, sonidos, menús y ciclo del juego
└── arte/         Fondos de cada nivel, zorro, portal y créditos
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

---

## Estado del proyecto

- [x] Motor de rayos y los tres modos de juego
- [x] Los 15 niveles (5 por modo), verificados y jugados en el navegador
- [x] Fondo propio en cada nivel y versión para celular
- [ ] Mapa de niveles
- [ ] Demostraciones de los tres enunciados (entrega final: 14 de diciembre de 2026)
