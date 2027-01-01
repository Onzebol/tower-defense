# Arquitectura del motor

Diseño del motor de tower defense: qué piezas tiene, cómo se configuran los juegos y cómo se añaden mecánicas sin tocar el núcleo. Parte de las conclusiones del [análisis del género](analisis-del-genero.md).

## Objetivos

1. **Un juego nuevo es una carpeta de datos**, no código: `game.json` (reglas) y uno o varios paquetes de arte.
2. **Las mecánicas se activan o desactivan por juego.** Añadir una mecánica es añadir un fichero; el núcleo no cambia.
3. **El arte es intercambiable.** El mismo juego funciona con dibujos distintos, y también sin ninguno.
4. **Todo lo que es regla se puede probar sin pantalla.** La simulación no depende del navegador y es determinista. Se desarrolla con TDD.
5. **Funciona en web y en móvil** con el mismo código: entrada táctil y pantalla adaptable desde el primer hito.

## Capas

![Capas del motor](img/arquitectura-capas.png)

| Capa | Carpeta | Qué hace | Depende de |
|---|---|---|---|
| **Datos** | `public/games/<juego>/` | `game.json`, un fichero por nivel y paquetes de arte | — |
| **Núcleo** | `src/engine/core/` | Simula la partida: mapa, enemigos, torres, dinero, vidas, oleadas | Solo de los datos |
| **Mecánicas** | `src/engine/core/mechanics/` | Reglas opcionales, enganchadas al núcleo | Núcleo |
| **Dibujo** | `src/engine/render/` | Pinta el estado en un lienzo con el paquete de arte | Núcleo (solo lectura) |
| **Interfaz** | `src/engine/ui/` | Menú, marcadores, construir, acciones de torre | Núcleo y dibujo |

Dos reglas mantienen las capas separadas:

- El **núcleo no importa nada** del dibujo ni de la interfaz, ni usa el DOM. Se ejecuta igual en Node, que es donde corren las pruebas.
- El **dibujo solo lee** el estado de la partida. Las órdenes del jugador entran por la interfaz y llegan al núcleo como llamadas (`build`, `startNextWave`, acciones de torre).

## Tecnología

| Decisión | Elección | Por qué |
|---|---|---|
| Lenguaje | TypeScript estricto | Los formatos de datos quedan descritos como tipos |
| Herramientas | Vite y Vitest | Arranque rápido y pruebas sin configuración |
| Dibujo | Canvas 2D propio, sin biblioteca de juegos | El motor es pequeño y así no arrastra las ideas de otro motor |
| Datos | JSON cargado en tiempo de ejecución | Añadir un juego no exige recompilar |
| Dependencias de ejecución | Ninguna | Menos que mantener |

Alternativas descartadas:

- **Phaser o PixiJS.** Resuelven dibujo y sonido, pero lo difícil aquí son las reglas configurables, no pintar. Se puede cambiar la capa de dibujo más adelante sin tocar el núcleo.
- **Entidad-componente-sistema (ECS).** Aporta flexibilidad para miles de entidades distintas. Aquí hay tres tipos (torre, enemigo, proyectil) y unos cientos de objetos: objetos sencillos y ganchos bastan.
- **Juegos definidos en TypeScript.** Daría comprobación de tipos, pero obliga a recompilar y a saber programar para crear un juego. A cambio, el JSON se valida al cargar con mensajes claros.

## Los datos de un juego

Unidades: las distancias van en **casillas** y los tiempos en **segundos**. Así los datos no dependen del tamaño de pantalla.

```jsonc
{
  "id": "almenas",
  "name": "Almenas",
  "rules": { "startingMoney": 170, "startingLives": 20, "timeBetweenWaves": 20 },

  // Qué mecánicas tiene este juego: true, false o su configuración.
  "mechanics": {
    "upgrades": true,
    "selling": { "refund": 0.7 },
    "areaDamage": true,
    "flying": false
  },

  "towers": {
    "bombarda": {
      "name": "Bombarda",
      "cost": 100, "range": 2.3, "cooldown": 1.7,
      "attack": { "damage": 22, "splash": 1.0, "projectile": "bala" },
      "upgrades": [{ "cost": 80, "attack": { "damage": 36 } }]
    }
  },

  "enemies": {
    "peon": { "name": "Lancero", "health": 34, "speed": 1.05, "reward": 6 }
  },

  "levels": [{
    "id": "camino-real",
    "name": "El camino real",
    "map": {
      "cols": 16, "rows": 9,
      // Opcional: adornos y casillas no edificables, una letra por casilla.
      "layout": ["..T.....P....T..", "…"],
      "legend": { "T": { "terrain": "ground", "prop": "arbol" } },
      // Tramos rectos entre casillas. Puede empezar fuera del mapa.
      "paths": { "camino": [[-1, 1], [3, 1], [3, 5], [7, 5], [14, 5]] }
    },
    "waves": [
      { "reward": 20, "groups": [{ "enemy": "peon", "count": 8, "interval": 1.2 }] }
    ]
  }]
}
```

Los campos que pertenecen a una mecánica (`upgrades`, `splash`, `effects`, `resist`, `flying`…) **se ignoran si la mecánica está apagada**. Un mismo fichero sirve para probar el juego con y sin ella.

### Un fichero por nivel

Un nivel se puede escribir dentro de `game.json`, como arriba, o en su propio fichero. En ese caso, en `levels` va solo su id, y el orden de la lista es el del menú:

```jsonc
"levels": ["la-aldea", "la-colina"]   // levels/la-aldea.json y levels/la-colina.json
```

El fichero lleva lo mismo que un nivel escrito dentro, y su `id` es su nombre. `readGame` (`src/engine/core/levels.ts`) los junta al cargar: el resto del motor recibe el juego completo y no sabe de dónde ha salido cada nivel. Los errores dicen de qué fichero son: `levels/la-aldea.json · waves[0].groups[0].enemy: …`.

### Campaña

Con `campaign: true`, un nivel está abierto si es el primero, si se ha superado el anterior o si ya se superó él. `src/engine/ui/progress.ts` guarda en `localStorage`, por juego y con versión, los ids superados y no por qué número se va: así se pueden añadir o reordenar niveles sin estropear lo guardado. Manda lo que hay en memoria: si el navegador no deja guardar, se avanza igual hasta cerrar la página. `difficulty` es el texto que se enseña en cada nivel. Junto a los ids va la mejor marca de estrellas de cada uno (`stars` en `game.json`, calculada en `src/engine/core/stars.ts`); a lo guardado antes de que las hubiera le cuenta una. Los superados son comunes a todas las dificultades (`difficulties`), y las marcas van aparte: las de la de por defecto en `stars`, y las demás en `difficulties`. `src/engine/core/difficulty.ts` da el juego ya cambiado, y el resto del motor no sabe que existen. Las mejoras permanentes (`perks`) van igual: `src/engine/core/perks.ts` da el juego cambiado, después de la dificultad. Las compradas se guardan en otra clave, solo con su nivel; lo gastado sale de los precios del juego, y si no alcanza se quitan las últimas. `&libre` abre todos, y `&medir` también, sin apuntar nada.

### Modo infinito

`src/engine/core/endless.ts` da el juego con otras oleadas en los mismos mapas, antes de aplicar la dificultad y las mejoras: la partida es una normal con 300 oleadas, a las que nadie llega. Se hacen todas al empezar, con el generador de las automáticas y una semilla que sale del id del nivel. La vida total crece siempre igual. Hasta `crowd` son más enemigos; después, los mismos con `strength`, que multiplica su vida. Como el dinero de cada oleada deja de crecer y la vida no, siempre se acaba. El récord (`Records`, en `progress.ts`) se guarda al salir cada oleada, en su propia clave; con las mecánicas cambiadas no se guarda, y con `&libre` va aparte.

### Mecánicas cambiadas desde el menú

`src/engine/ui/mechanicsChoice.ts` compara lo que se pide, en el menú o con `on` y `off` en la dirección, con el `mechanics` del juego, y le pasa a `Game` solo las diferencias: lo que un nivel configura por su cuenta se respeta si no se toca. Una mecánica que se enciende conserva la configuración que tuviera. Con cambios, la victoria no se apunta en la campaña. `mechanicsMenu: false` esconde la lista, salvo con `libre`.

### Reglas de un nivel

Cada nivel puede cambiar las reglas del juego. Todos estos campos son opcionales, y lo que no se pone es lo del juego:

| Campo | Qué cambia |
|---|---|
| `startingMoney`, `startingLives`, `timeBetweenWaves` | Las mismas reglas de `rules` |
| `towers` | Qué torres se pueden construir: `["arqueros", "mago"]` |
| `mechanics` | Mecánicas que enciende, apaga o configura: `{ "selling": false, "upgrades": { "maxLevel": 1 } }` |

Los enemigos los dicen las oleadas. Las mecánicas se deciden en este orden: juego, nivel y opciones de la partida. Un objeto cambia solo los campos que trae.

`gameInLevel` (`src/engine/core/levelRules.ts`) da el juego tal como es en un nivel, y eso es `game.def`: la interfaz, el dibujo y el bot no saben que hay reglas por nivel.

### Oleadas automáticas

En `waves` va una lista, escrita a mano, o un objeto con unos pocos números. Con el objeto, el motor genera las oleadas:

| Campo | Qué es | Por defecto |
|---|---|---|
| `count` | Cuántas oleadas, hasta 200 | Obligatorio |
| `budget` | Vida total de los enemigos de la primera | Obligatorio |
| `growth` | Por cuánto se multiplica en cada oleada | 1,25 |
| `reward` | Dinero al superar cada una | Nada |
| `enemies` | Qué enemigos salen, en el orden en que se estrenan | Todos los del juego |
| `seed` | Otro número da otra combinación | 1 |

Los mismos números dan siempre las mismas oleadas. Los enemigos se estrenan de uno en uno, y uno muy duro espera a una oleada en la que quepa. Si el mapa tiene varios caminos, los grupos se reparten entre ellos.

`autoWaves` (`src/engine/core/autoWaves.ts`) las convierte en una lista normal al cargar, así que el resto del motor no las distingue.

### Mapa automático

El mapa también se puede escribir a mano (`paths`, `layout`, `legend`) o generar, con `auto` en su lugar. Mapa y oleadas son independientes: se combina uno escrito con otras automáticas, o al revés.

| Campo de `map.auto` | Qué es | Por defecto |
|---|---|---|
| `length` | Casillas de camino, aproximadas. Un camino más largo es más fácil | La cuarta parte del mapa |
| `props` | Adornos que se reparten, por su id en el paquete de arte | Ninguno |
| `propCount` | Cuántos adornos. Nunca ocupan más de la mitad de lo que deja libre el camino | Uno por cada veinte casillas |
| `goalMargin` | Casillas sin construir alrededor de la meta, de 0 a 3, para un dibujo grande | 0 |
| `seed` | Otro número da otro mapa | 1 |

`cols` y `rows` se ponen siempre, hasta 40. Con `"auto": {}` ya hay mapa. Si no cabe un camino de la longitud pedida, el error dice cuántas casillas tiene el que sale. Tiene un solo camino, llamado `camino`, que entra por la izquierda y no se cruza ni se toca. Solo es para mapas rectangulares.

`autoMap` (`src/engine/core/autoMap.ts`) lo convierte en un mapa normal, y `expandLevels` (`autoLevels.ts`) aplica las dos cosas al cargar.

### Validación

Los datos los escribe una persona, así que se comprueban al cargar. Cada problema dice dónde está y qué se esperaba:

```
El juego «almenas» tiene 2 errores:
  · towers.bombarda.cooldown: debe ser un número mayor que 0.
  · levels[0].waves[3].groups[1].enemy: no existe el enemigo «jinette».
```

Hay topes para que un cero de más no cuelgue el juego: 1000 enemigos por oleada, 100 casillas de lado y caminos que empiezan como mucho a 100 casillas del mapa.

Hay dos niveles: **error** (el juego no arranca) y **nota** (datos que no se usan porque su mecánica está apagada).

`validateGame(datos, extensiones)` comprueba los campos del núcleo. Los de las mecánicas los añade la extensión `mechanicsCheck()`: avisa de las que no existen, deja que cada una encendida compruebe lo suyo (`validate`) y anota los datos de las apagadas (los que cada una declara en `data`).

## El núcleo

El núcleo es una clase `Game` con el estado de la partida y un método `step(dt)` que la avanza un paso fijo de 1/60 s.

| Estado | Contenido |
|---|---|
| `money`, `lives`, `time` | Marcadores |
| `phase` | `build` (entre oleadas), `wave`, `won`, `lost` |
| `wave`, `countdown` | Oleada en curso y segundos para que salga la siguiente |
| `towers`, `enemies`, `projectiles` | Lo que hay en el mapa |

| Orden del jugador | Efecto |
|---|---|
| `canBuild(torre, col, fila)` | Dice si se puede construir y, si no, por qué |
| `build(torre, col, fila)` | Construye y cobra |
| `startNextWave()` | Lanza la siguiente oleada |
| `towerActions[i].run(torre)` | Acciones que añaden las mecánicas (mejorar, vender…) |

Cada paso hace, en este orden: cuenta atrás → aparecen enemigos → se mueven → las torres apuntan y disparan → avanzan los proyectiles → se retiran los muertos → se comprueba fin de oleada y de partida.

**Determinismo.** No se usa el reloj ni números al azar dentro del núcleo. La misma partida con las mismas órdenes en los mismos pasos da el mismo resultado, y eso es lo que permite probarla.

## Ganchos: cómo se enchufa una mecánica

El núcleo ofrece dos tipos de punto de extensión:

- **Eventos**: avisan de que algo ha pasado. Una mecánica reacciona.
- **Filtros**: dejan modificar un valor antes de que el núcleo lo use.

Si nadie escucha un evento ni un filtro, el núcleo se comporta como el juego más básico.

![Recorrido de un impacto por los filtros](img/impacto-filtros.png)

| Evento | Cuándo |
|---|---|
| `tick` | Al empezar cada paso: para lo que se recarga o dura |
| `waveStarted`, `waveCleared` | Empieza o se supera una oleada |
| `enemySpawned`, `enemyTick`, `enemyKilled`, `enemyLeaked` | Vida de un enemigo |
| `towerBuilt`, `towerChanged`, `towerRemoved`, `towerFired` | Vida de una torre |
| `impact`, `hit` | Un ataque llega; un enemigo recibe daño |
| `gameWon`, `gameLost` | Fin de partida |

| Filtro | Qué valor deja cambiar | Quién lo usa hoy |
|---|---|---|
| `towerStats` | Estadísticas efectivas de una torre | `upgrades` |
| `canBuild` | Si se puede construir en una casilla | — |
| `canTarget` | Si una torre puede disparar a un enemigo | `flying` |
| `pickTarget` | A cuál dispara de los que tiene a tiro | `targeting` |
| `hitVictims` | A quién alcanza un impacto | `areaDamage` |
| `damage` | Cuánto daño hace | `areaDamage`, `resistances` |
| `enemySpeed` | A qué velocidad avanza un enemigo | `statusEffects` |
| `reward` | Cuánto dinero da una baja | — |
| `earlyBonus` | Dinero por adelantar la oleada | `earlyCall` |
| `statsInfo` | Líneas de la ficha de una torre | Casi todas |
| `enemyInfo` | Líneas de la ficha de un enemigo | Resistencias, voladores |

Además, una mecánica puede añadir **acciones de torre** (`towerActions`): la interfaz las pinta como botones sin saber qué hacen.

### Una mecánica completa

Así es `resistances` entera. No hay ninguna línea suya en el núcleo:

```ts
export const resistances: Mechanic = {
  id: 'resistances',
  name: 'Tipos de daño y resistencias',
  description: 'Cada ataque tiene un tipo de daño y cada enemigo puede resistir algunos.',
  defaults: {},
  install(game) {
    game.hooks.filter('damage', (amount, hit, victim) => {
      const type = hit.attack.damageType;
      if (!type) return amount;
      return amount * (1 - (victim.def.resist?.[type] ?? 0));
    });
  },
};
```

Añadir una mecánica es: escribir sus pruebas y crear su fichero en `mechanics/`. El catálogo descubre solo los ficheros de esa carpeta, así que dos personas pueden añadir mecánicas a la vez sin pisarse. Si necesita un punto de extensión que no existe, se añade el gancho al núcleo en una issue aparte.

El catálogo de mecánicas, hechas y candidatas, está en [mecánicas](mecanicas.md).

## Paquetes de arte

Un paquete de arte es una carpeta con `art.json` y sus imágenes. Dice cómo se ve cada cosa del juego, por su id:

```jsonc
{
  "id": "dibujos",
  "name": "Dibujos",
  "terrain": { "ground": { "colors": ["#7cc254", "#74b94d"] } },
  "path": { "color": "#e2c58c", "edge": "#9b7a45", "width": 0.72 },
  "towers": {
    "bombarda": { "image": "bombarda.png", "size": 1.2, "anchor": [0.5, 0.8] }
  },
  "enemies": {
    "peon": { "image": "peon.png", "size": 0.8, "anchor": [0.5, 0.9], "flip": true, "bob": 0.06 }
  },
  "projectiles": { "bala": { "image": "bala.png", "size": 0.25 } },
  "goal": { "image": "castillo.png", "size": 2.4, "anchor": [0.5, 0.85] },
  // Un paquete también puede cambiar los nombres: mismo juego, otra ambientación.
  "texts": { "towers": { "bombarda": { "name": "Cañón de plasma" } } }
}
```

| Capacidad | Cómo |
|---|---|
| Imágenes sueltas o **hojas de sprites** | `frame: [x, y, ancho, alto]` recorta dentro de una imagen |
| **Vista 3/4 o de perfil** (dibujos que no giran) | `flip`: se voltea al ir a la izquierda; `bob`: balanceo al andar |
| **Una vista por dirección** (enemigos) | `up` y `down`: de espaldas al subir por la pantalla y de frente al bajar. A los lados, el de perfil |
| **Vista cenital** (dibujos que giran) | `rotate` y `facing`; las torres pueden llevar una pieza `turret` que apunta al objetivo |
| **Un dibujo por ángulo** (piezas que apuntan en vista 3/4) | `angles`, y `frames` con `shot` para la animación de disparo |
| Terreno | Color, damero de dos colores o imagen por casilla |
| Camino | Banda con color y borde, o con textura |
| Interfaz | Colores y tipografía |
| **Sin arte** | Lo que el paquete no define se pinta con una forma y la inicial del nombre |

El último punto es importante: un juego recién creado, sin una sola imagen, ya se puede jugar y equilibrar. El arte llega después.

### Referencia de `art.json`

Solo `id` y `name` son obligatorios. Las medidas van en casillas y los colores son los de CSS. Los tipos están en `src/engine/render/art.ts`.

| Campo | Qué es |
|---|---|
| `credits` | Autoría y licencia de las imágenes |
| `background` | Color de fuera del mapa |
| `terrain.<id>` | Terreno de la leyenda: `color`, `colors` (damero de dos) o `image`, con `frame` opcional; `span` es cuántas casillas de lado cubre la imagen antes de repetirse. Donde se junta con el terreno de debajo: `shore` y `edge` (colores de la orilla y de la línea que la remata), `shoreWidth`, `edgeWidth` y `corners`: `square`, `bevel`, `round` o `wavy` (irregular). En lugar de todo eso, `border` con `image` (y `frame`) usa un borde dibujado. `*` vale para los no listados |
| `path` | `color`, `edge` (borde), `edgeWidth`, `width` (hasta 1), `corners` (`square`, `bevel` o `round`) e `image` con `frame` y `span` (textura) |
| `towers.<id>` | Un dibujo, y además `muzzle` (la boca del arma, de donde salen los proyectiles: `height` sobre el suelo y `reach` hacia donde apunta, en casillas), `turret` (pieza que apunta al objetivo y, mientras no lo hay, al próximo enemigo que va a llegar a tiro) y `levels` (un dibujo por nivel de mejora; el primero es sin mejoras) |
| `enemies.<id>` | Un dibujo, de perfil, y además `up` (de espaldas, al subir por la pantalla) y `down` (de frente, al bajar). Son dibujos completos: no heredan nada del de perfil, que se usa si falta alguno. `altitude` es lo que se eleva del suelo si vuela, en casillas (0,6 si no se dice) |
| `props.<id>` | Un dibujo por adorno de la leyenda |
| `statuses.<tipo>` | El color con el que se tiñe un enemigo que lleva ese efecto. `*` vale para los no listados |
| `projectiles.<id>` | Un dibujo por clave `attack.projectile`, y además `blast`, la explosión de los ataques con área: una tira de fotogramas cuyo `size` es respecto al diámetro del área. Sin ella se pinta un anillo. `hit` es el impacto de los que no dañan en área: un color para el destello o un dibujo. `*` vale para los no listados |
| `effects` | Lo que se ve un momento cuando pasa algo: `hit` (el destello de un impacto), `beam` (el rayo de un ataque `instant`), `kill` (lo que se cobra por una baja), `leak` (las vidas que se pierden) e `incoming` (entre oleadas, las flechas en las entradas por las que viene la siguiente, si el mapa tiene varias). Cada uno es un color, o `false` para quitarlo. Sin decir nada salen todos |
| `sounds` | Cómo suena la partida: `shots` y `blasts` por proyectil, y un sonido por suceso. `src/engine/audio/cues.ts` decide qué suena a partir de los eventos, `sounds.ts`, con qué capas y cuántos caben a la vez, y `player.ts` los hace sonar |
| `goal`, `spawn` | Un dibujo al final y al principio de cada camino |
| `ui` | `font`, `fontFile` (un fichero de letra del paquete), `radius` (esquinas, en píxeles), `icons` (`lives`, `money` y `wave`, con `image` y `frame`) y `colors`, en hexadecimal: `panel`, `text`, `accent`, `highlight` (precios y foco), `good`, `danger` y `border`. Los demás tonos salen de estos. Un color mal escrito se avisa y se usa el de siempre |
| `texts` | `name`, `description`, y `towers.<id>`, `enemies.<id>`, `levels.<id>` y `mechanics.<id>` con los suyos. En `ui`, los textos de la interfaz (ver `src/engine/strings.ts`), que mandan sobre los de `app.json` |

Cada **dibujo** lleva `image` o `shape`:

| Campo | Por defecto | Qué es |
|---|---|---|
| `image` | — | Fichero dentro de la carpeta del paquete |
| `frame` | Imagen entera | Recorte `[x, y, ancho, alto]`, en píxeles de la imagen |
| `size` | 1 | Ancho; el alto sale de la proporción de la imagen o del recorte |
| `anchor` | `[0.5, 0.5]` | Punto de la imagen (0–1) que se apoya en la posición |
| `flip` | `false` | Se voltea al ir hacia la izquierda |
| `rotate` | `false` | Gira con la dirección |
| `facing` | 0 | Hacia dónde mira la imagen original, en grados: 0 derecha, −90 arriba |
| `frames`, `stride` | 1, 1 | La imagen es una tira de tantos fotogramas iguales; se recorre entera cada `stride` casillas andadas |
| `angles` | — | La imagen es una tabla con una fila por ángulo, de arriba a abajo por la derecha, y una columna por fotograma. La izquierda se pinta en espejo: con 5 hay 8 direcciones. La pieza ya no gira, aunque lleve `rotate` |
| `shot` | — | Animación de disparo de una `turret`: segundos en los que acaba cada fotograma a partir del segundo. El primero es el de reposo. Se acelera si la torre recarga antes |
| `offset` | `[0, 0]` | Desplazamiento que no gira con el dibujo: dónde va una torreta sobre su torre |
| `bob` | 0 | Balanceo al andar |
| `shadow` | `false` | Sombra en el suelo |
| `over` | — | Segundo dibujo encima, con la misma colocación |
| `shape`, `color` | — | Forma sin imagen: `circle`, `square`, `diamond`, `triangle` o `hexagon` |

**Bordes dibujados.** La imagen de `border` es un marco de 3×3 casillas con el hueco en la del centro, y solo lleva el borde: el relleno lo pone la textura. De sus lados y esquinas salen todas las uniones, así que cada superficie necesita una sola imagen, valga lo que valga el terreno de debajo. Se prepara con `scripts/preparar-bordes.mjs` a partir de una hoja sobre magenta. Vale también para `path`; el camino pasa a ocupar la casilla entera.

**Dónde va.** El paquete `dibujos` de «Almenas» está en `public/games/almenas/art/dibujos/`, y `public/games/index.json` lo nombra: `{ "id": "almenas", "art": ["dibujos"] }`. El primero de la lista es el que se usa si no se elige otro. El jugador lo cambia en el menú o con la dirección: `?game=almenas&level=la-aldea&art=dibujos`. Las formas siempre se pueden elegir, con `art=formas`.

**Si algo falla, se juega igual.** Con un `art.json` que no se descarga o tiene errores se usa el aspecto de formas, y una imagen que falta deja ese dibujo en su forma. Un id que el juego no tiene es solo una nota.

## Interfaz

La interfaz no conoce las mecánicas. Pinta lo que el núcleo le ofrece:

- Al pulsar la **oleada que viene** se ven sus enemigos con las líneas de `describeEnemy` (cada mecánica añade las suyas).
- La **ficha de una torre** son las líneas que devuelve `describeStats` (cada mecánica añade las suyas).
- Los **botones de una torre** son las `towerActions` registradas.
- El **menú** lista las mecánicas del catálogo para activarlas o desactivarlas antes de jugar.

![Boceto de la pantalla de juego](img/pantalla-juego.png)

## Web y móvil

El juego es una aplicación web que debe jugarse igual de bien en un navegador de escritorio y en un móvil. No hay dos versiones: es el mismo código y los mismos datos.

![Boceto de la partida en el móvil](img/pantalla-movil.png)

| Aspecto | Decisión |
|---|---|
| Entrada | Eventos de puntero: ratón, dedo y lápiz con el mismo código. Ninguna acción depende de pasar el cursor por encima ni del teclado; los atajos de teclado son un extra |
| Construir | Con el dedo, dos toques: elegir casilla (se ve el alcance) y confirmar. Con ratón, la vista previa sigue al cursor y un clic construye |
| Tamaño de los botones | Al menos 44 px de lado |
| Pantalla | El mapa se escala para caber. En pantallas altas (móvil en vertical) se dibuja **traspuesto**, para que las casillas sigan siendo grandes |
| Disposición | La elige `layoutFor` según el hueco. Marcadores arriba y construcción abajo; con el móvil tumbado, a los lados del mapa. La ficha de torre es un panel lateral en pantallas anchas y una hoja inferior en las estrechas |
| Zonas seguras | Nada queda debajo de la muesca ni de la barra de gestos: se descuentan antes de repartir la pantalla |
| Pantalla y vibración | La pantalla no se apaga durante la oleada, y el móvil vibra al perder una vida, si lo admite |
| Gestos del navegador | Desactivados sobre el mapa: sin zoom ni desplazamiento accidentales |
| Segundo plano | La partida se pausa sola cuando la pestaña o la app dejan de verse |
| Instalación | Aplicación web instalable (PWA) que funciona sin conexión. Al compilar, `src/pwa/plugin.ts` genera `sw.js` con la huella de cada fichero: una versión nueva solo descarga lo que cambia. Se aplica desde el menú, cuando el jugador pulsa «Actualizar», o al cerrar el juego del todo y volver a abrirlo |
| Rendimiento | Resolución del lienzo limitada, imágenes ya escaladas en caché y sin crear objetos en cada fotograma |

La trasposición es solo de la vista: el núcleo sigue trabajando con las casillas del `game.json`. El dibujo convierte casilla ↔ pantalla en un único sitio, y esa conversión se prueba.

Publicar en las tiendas de aplicaciones (envolviendo la web) queda como candidata.

## Estrategia de pruebas

Se trabaja con TDD: primero la prueba que falla, después el código.

| Qué | Cómo se prueba |
|---|---|
| Núcleo y mecánicas | Pruebas unitarias en Node con juegos mínimos escritos en la propia prueba. Cada mecánica se prueba **encendida y apagada** |
| Validación | Un caso por cada error que debe detectar |
| Datos de los juegos | Todos los `game.json` del repo pasan la validación |
| Equilibrio | Un bot juega cada nivel: sin torres se pierde, con una estrategia sencilla se gana |
| Dibujo e interfaz | La lógica pura (medidas, casilla bajo el cursor, orden de pintado, qué botones salen) se separa y se prueba. El resultado visual se comprueba con capturas |

## Qué deja preparado el diseño y qué no

El [estudio de mercado](estudio-de-mercado.md) señala que unas pocas decisiones tempranas determinan qué mecánicas siguen siendo alcanzables más adelante.

| Para poder añadir… | Hace falta… | Estado |
|---|---|---|
| Laberinto y camino con losetas | Mapa como rejilla de casillas con tipo, y la ruta como dato | **Previsto**: el mapa ya es así |
| Bot, repeticiones y cooperativo | Simulación determinista de paso fijo | **Previsto** |
| Modos, dificultades y mejoras permanentes | Que una variante sea una transformación de los datos antes de empezar | **A medias**: las opciones de partida ya cambian las mecánicas; falta extenderlo al resto de los datos |
| Cuarteles, héroe y carriles | Piezas del jugador con vida, y enemigos que atacan | **No previsto**: se diseña con la candidata #47 |
| Modo infinito y recompensas al azar | Azar con semilla dentro del núcleo | **No previsto**: hoy el núcleo no usa azar; se añade con #52 o #54 |
| Hechizos | Acciones del jugador que no cuelgan de una torre | **No previsto**: se añade con #46 |

## Prototipo

Antes de este análisis se escribió un prototipo del núcleo, las nueve mecánicas básicas y el renderer para validar el diseño. Está en la rama local `prototipo-motor`. **No se hizo con pruebas primero y no se fusiona**: sirve de referencia al implementar cada issue con TDD.
