# Crea tu juego

Con una copia de este repo se hace otro juego cambiando solo ficheros JSON e imágenes. No hay que tocar nada de `src/` ni de `tests/`.

## 1. Copia el repo y pon la plantilla

`plantilla/` es un juego mínimo que ya funciona: dos torres, dos enemigos y cuatro niveles. Casi todo son formas de colores.

```bash
rm -rf public/games arte-original   # fuera «Almenas»
cp -r plantilla/. .                 # app.json y public/games/mi-juego
rm -rf plantilla
npm install
npm test
npm run dev -- --port <puerto libre> --strictPort
```

Para tener tu juego además de «Almenas», copia solo `plantilla/public/games/mi-juego` y añádelo a la lista de `public/games/index.json`.

## 2. Los ficheros

| Fichero | Qué dice |
|---|---|
| `app.json` | Nombre de la aplicación, descripción, color, icono y textos de la interfaz |
| `public/games/index.json` | Qué juegos hay y los estilos de cada uno. El primer estilo es el que sale al abrirlo |
| `public/games/<juego>/game.json` | Las reglas, las torres, los enemigos y la lista de niveles |
| `public/games/<juego>/levels/<nivel>.json` | Cada nivel: su mapa y sus oleadas |
| `public/games/<juego>/art/<estilo>/art.json` | Cómo se ve, con sus imágenes al lado |

El `id` de `game.json` y el de `art.json` son el nombre de su carpeta. Los formatos completos están en [arquitectura](arquitectura.md): [reglas](arquitectura.md#los-datos-de-un-juego) y [arte](arquitectura.md#paquetes-de-arte).

## 3. `app.json`

```jsonc
{
  "name": "Base Lunar",        // título de la página y del menú
  "shortName": "Lunar",        // opcional: el de debajo del icono
  "description": "Defiende la base de los drones.",
  "lang": "es",                // opcional
  "color": "#0b1020",          // fondo al abrir y barra del navegador
  "icon": {                    // opcional: sin él sale una torre blanca
    "image": "games/mi-juego/art/mi-estilo/laser.svg",  // dentro de public/
    "background": ["#2b4a7a", "#0b1020"],                // centro y borde
    "size": 0.8                                          // parte que ocupa el dibujo
  },
  "texts": { "launch": "Empezar", "waveTitle": "Asalto {wave} de {total}" }
}
```

De ahí salen el título, los iconos de todos los tamaños y los datos para instalarla.

**Textos.** Se puede cambiar cualquiera de los que ve el jugador, uno a uno o todos, para ponerlos en otro idioma. La lista está en [`src/engine/strings.ts`](../src/engine/strings.ts). Lo que va entre llaves se sustituye por su dato. Un estilo puede cambiar los suyos en `texts.ui` de su `art.json`, y manda sobre `app.json`.

## 4. Primero las reglas, después el arte

Lo que no tiene dibujo se pinta con una forma y su inicial, así que se puede jugar y equilibrar sin una sola imagen. Luego se añaden de una en una: `"laser": { "image": "laser.svg" }`. El color de alrededor del mapa es `background`. Valen PNG, WebP, JPG y SVG con medidas.

- **Resistencias:** pon `damageType` en el `attack` de cada torre, con el nombre que quieras ("láser", "plasma"…), y `resist` en los enemigos: `{ "láser": 0.5 }` recibe la mitad y `{ "láser": -0.5 }` la mitad más. Se encienden con `resistances` en `mechanics`.
- **Voladores:** pon `"flying": true` en el enemigo, y `"targets": ["ground"]` en las torres que no alcancen el aire (o `["air"]` en las que solo sirvan para eso). Sin `targets`, una torre ataca a todos. Se enciende con `"flying": true` en `mechanics`.
- **Efectos:** `effects` en el `attack` de una torre frena, para o daña poco a poco: `[{ "type": "frío", "duration": 2, "speedFactor": 0.5 }]` deja al enemigo a la mitad de velocidad durante 2 s, y con `dps` pierde esa vida por segundo. `immune: ["frío"]` en un enemigo lo evita. Se encienden con `statusEffects` en `mechanics`.
- **Mejoras:** `upgrades` en una torre lista lo que cuesta y lo que cambia cada una. Con dibujos propios van en `levels` de su arte, el primero sin mejoras. Se apagan, como la venta, en `mechanics`.
- **Sonidos:** se hacen por código, y `sounds` en el `art.json` cambia los que quieras. Cada uno es una lista de capas que suenan juntas; vacía, es silencio:

  ```json
  "sounds": {
    "shots": { "flecha": [{ "wave": "noise", "from": 2600, "to": 1100, "time": 0.11, "volume": 1 }], "*": [] },
    "blasts": { "bala": [{ "wave": "noise", "from": 900, "to": 90, "time": 0.45 }, { "from": 110, "to": 38, "time": 0.4 }] },
    "won": [{ "wave": "triangle", "from": 523, "time": 0.3 }, { "wave": "triangle", "from": 784, "time": 0.6, "delay": 0.2 }]
  }
  ```

  `from` y `to` son el tono al empezar y al acabar, en hercios; `time` y `delay`, segundos; `volume` va de 0 a 1, y `wave` es `sine`, `triangle`, `square`, `sawtooth` o `noise` (ruido). `shots` y `blasts` van por `attack.projectile`, también los hechizos. Los demás son `kill`, `leak`, `wave`, `boss`, `clear`, `build`, `upgrade`, `sell`, `won` y `lost`.
- `npm run visor` abre una página con todas las torres, enemigos, imágenes y sonidos, y dice qué falta por dibujar.
- `npm test` comprueba los datos y dice qué está mal y dónde: un enemigo que no existe, una imagen que falta, un color con el que no se lee el texto.
- Los textos con los que se generó el arte de «Almenas» están en [docs/arte](arte/), por si sirven de base.

**Añadir un nivel:** copia uno de `levels/` con otro nombre, pon ese nombre en su `id` y añádelo a `levels` en `game.json`. El orden de esa lista es el del menú.

**Campaña de básico a experto:** con `"campaign": true` en `game.json`, los niveles se abren en orden: hay que superar uno para jugar el siguiente. El menú enseña «Empezar» o «Continuar» con el que toca, y el progreso se guarda en el dispositivo. Sin ese campo están todos abiertos. En cada nivel, `"difficulty": "Básico"` pone la etiqueta que se ve en el menú y al ganar el anterior; es solo un texto, no cambia las reglas. Para probar un nivel cerrado, añade `&libre` a la dirección (o `?libre` en la del menú).

**Estrellas:** con `"stars": [0.5, 0.9]` en `game.json`, ganar un nivel da una estrella, y otra por cada límite alcanzado: aquí, acabar con la mitad de las vidas iniciales y con el 90 %. Puede haber más o menos límites. Se guarda la mejor marca, y el menú enseña las de cada nivel y el total. Las partidas de prueba no las dan.

**Dificultades:** con `difficulties` en `game.json`, el menú deja elegir cómo jugar todo el juego. Cada una multiplica la vida de los enemigos y el dinero inicial; lo que no se dice queda como está:

```json
"difficulties": [
  { "id": "facil", "name": "Fácil", "description": "Para empezar.", "enemyHealth": 0.8, "startingMoney": 1.25 },
  { "id": "normal", "name": "Normal", "default": true },
  { "id": "dificil", "name": "Difícil", "enemyHealth": 1.2 }
]
```

La campaña es la misma en todas, y las estrellas van aparte en cada una. Un estilo les puede cambiar el nombre con `texts.difficulties`, y `&difficulty=dificil` en la dirección abre una partida en esa. No es lo mismo que `difficulty` en un nivel, que solo es su etiqueta.

**Mejoras permanentes:** con `perks` en `game.json`, el menú abre una pantalla para gastar las estrellas ganadas en mejoras que valen para todos los niveles, y deshacerlas gratis. Hace falta `stars`:

```json
"perks": [
  { "id": "acero", "name": "Puntas de acero", "description": "Para los arqueros.", "costs": [2, 3, 4], "each": { "towerDamage": 0.04 }, "towers": ["arqueros"] },
  { "id": "arcas", "name": "Arcas llenas", "costs": [2, 3], "each": { "startingMoney": 0.08 } }
]
```

`costs` son las estrellas de cada nivel de la mejora, y `each`, lo que suma cada uno en partes (0,04 es un 4 %): `towerDamage`, `towerRange`, `startingMoney` o `spellCooldown`, que va en negativo para recargar antes. `towers` limita el daño y el alcance a esas torres. Se pueden gastar las estrellas de todas las dificultades. Un estilo les cambia el nombre con `texts.perks`, y con `?libre` se prueban con todas las estrellas, sin tocar las tuyas.

**Modo infinito:** con `endless` en `game.json`, cada mapa superado se puede jugar también sin final, con oleadas cada vez más duras hasta perder. Las oleadas se generan, y en cada mapa son siempre las mismas.

```jsonc
"endless": {
  "budget": 400,                    // vida total de los enemigos de la primera
  "growth": 1.2,                    // cada una, 1,2 veces la anterior
  "crowd": 5000,                    // desde aquí no salen más enemigos, sino más fuertes
  "reward": 25,                     // dinero al superar cada una
  "enemies": ["dron", "tanque"],    // cuáles, en el orden en que se estrenan
  "boss": { "enemy": "nave", "every": 10 }  // un jefe cada diez oleadas
}
```

El jefe también crece: llega a su vida normal en la oleada en la que se alcanza `crowd`. Antes sale con menos, y después, con más. Solo `budget` es obligatorio. El récord es la oleada más alta a la que se llega, por mapa y dificultad, y sale en el menú. No da estrellas ni abre niveles, y las mejoras permanentes cuentan. Si las partidas duran demasiado, sube `growth`. Con `&infinito` en la dirección se abre ese modo.

**Probar mecánicas:** en el menú, «Mecánicas» las enciende y las apaga sin tocar ningún fichero, y «Copiar para game.json» da el campo `mechanics` con lo elegido. También por dirección: `&on=flying&off=selling,upgrades`. Ganar así no cuenta para la campaña. Para que tus jugadores no vean la lista, pon `"mechanicsMenu": false` en `game.json`; con `?libre` te sigue saliendo a ti. Sus nombres se cambian en `texts.mechanics` del estilo.

**Reglas de cada nivel:** en su fichero se puede poner cualquiera de estos campos. `nivel-2` de la plantilla los usa todos.

```jsonc
"startingMoney": 120,        // dinero inicial
"startingLives": 5,          // vidas
"timeBetweenWaves": 15,      // segundos entre oleadas
"towers": ["laser"],         // solo se pueden construir estas
"mechanics": {
  "upgrades": { "maxLevel": 1 },  // una mejora por torre; con false, ninguna
  "selling": false                // no se puede vender
}
```

**Oleadas automáticas:** en vez de escribir cada oleada, `waves` puede ser un objeto. Es la forma rápida de tener un nivel; `nivel-3` de la plantilla va así.

```jsonc
"waves": {
  "count": 8,                       // cuántas oleadas
  "budget": 240,                    // vida total de los enemigos de la primera
  "growth": 1.3,                    // cada una, 1,3 veces la anterior
  "enemies": ["dron", "tanque"],    // cuáles, en el orden en que se estrenan
  "reward": 25,                     // dinero al superar cada una
  "seed": 1                         // otro número, otra combinación
}
```

Se combina con las reglas del nivel. Para ajustarlo: `budget` si el principio es fácil o difícil, y `growth` si lo es el final.

**Mapa automático:** `map` puede llevar `auto` en vez del camino y los adornos. `nivel-4` de la plantilla genera el mapa y las oleadas.

```jsonc
"map": {
  "cols": 14, "rows": 8,
  "auto": {
    "length": 32,          // casillas de camino, aproximadas
    "props": ["crater"],   // adornos que se reparten
    "propCount": 6,        // cuántos
    "goalMargin": 1,       // casillas sin construir alrededor de la meta
    "seed": 1              // otro número, otro mapa
  }
}
```

Mapa y oleadas van por separado: cada uno puede ser escrito o automático. Si un mapa no te gusta, cambia `seed`.

## 5. Publícalo

En GitHub, en *Settings → Pages*, elige **GitHub Actions** como origen. Cada cambio que llega a `main` se publica solo si pasan las pruebas. Cambia también en el `README.md` el nombre y el enlace.
