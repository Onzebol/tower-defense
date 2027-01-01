# Catálogo de mecánicas

Qué reglas ofrece el motor, cuáles vienen con el primer juego y cuáles son candidatas a añadirse. Las candidatas salen del [estudio de mercado](estudio-de-mercado.md); el diseño que permite activarlas y desactivarlas está en [arquitectura](arquitectura.md).

## Cómo se activa una mecánica

Cada juego dice en su `game.json` qué mecánicas tiene. Las que no aparecen quedan apagadas.

```jsonc
"mechanics": {
  "upgrades": true,               // encendida con su configuración por defecto
  "selling": { "refund": 0.7 },   // encendida y configurada
  "flying": false                 // apagada: los datos de voladores se ignoran
}
```

También se pueden cambiar al empezar una partida, desde el menú o por la URL (`?on=flying&off=selling`), sin tocar el fichero.

Un nivel también puede encenderlas, apagarlas o configurarlas solo para él, con su propio `mechanics`: ver [reglas de un nivel](arquitectura.md#reglas-de-un-nivel).

## El núcleo

Lo que tienen todos los juegos y no se puede apagar:

| Regla | Qué hace |
|---|---|
| Mapa de casillas | Terreno, casillas edificables y adornos |
| Caminos fijos | Uno o varios, de tramos rectos; los enemigos los recorren hasta la meta |
| Construir torres | En casillas libres, pagando su coste |
| Disparo | Cada torre ataca al enemigo más adelantado dentro de su alcance, con proyectil o impacto directo |
| Dinero | Dinero inicial y recompensa por cada baja |
| Vidas | Cada enemigo que llega a la meta quita alguna |
| Oleadas | Grupos de enemigos definidos en los datos, con recompensa al superarlas |
| Victoria y derrota | Superar la última oleada o quedarse sin vidas |

## Mecánicas básicas

Las nueve mecánicas del hito 2, los jefes y los hechizos. Son las que aparecen en casi cualquier tower defense de camino fijo.

| id | Qué añade | Configuración | En «Almenas» | Issue |
|---|---|---|---|---|
| `upgrades` | Niveles de mejora de torre: `towers.<id>.upgrades`, una lista en la que cada mejora lleva su `cost` y solo lo que cambia (`range`, `cooldown`, `attack`) | `maxLevel` | Encendida | #17 |
| `selling` | Vender torres y recuperar parte del coste | `refund` | Encendida | #18 |
| `targeting` | Elegir a quién dispara cada torre: al primero (`first`), al último (`last`), al de más vida (`strong`), al de menos (`weak`) o al más cercano (`close`) | `modes`, los que se ofrecen y en qué orden, y `default`, el de una torre nueva | Encendida | #19 |
| `areaDamage` | Daño en área | `edgeDamage` | Encendida | #20 |
| `statusEffects` | Ralentizar, daño en el tiempo, aturdir (`attack.effects`: `type`, `duration` y `speedFactor` o `dps`); inmunidades (`enemies.<id>.immune`) | — | Encendida | #21 |
| `resistances` | Tipos de daño (`attack.damageType`, un nombre libre) y resistencias (`enemies.<id>.resist`, un número por tipo: 0,5 quita la mitad, 1 es inmune y por debajo de 0 es débil) | — | Encendida | #22 |
| `flying` | Enemigos que vuelan (`enemies.<id>.flying`) y torres que solo atacan a unos: `towers.<id>.targets`, una lista con `ground`, `air` o los dos, que es lo que vale sin ella | — | Apagada | #23 |
| `earlyCall` | Dinero por lanzar la oleada antes de que acabe la cuenta atrás, por cada segundo adelantado | `bonusPerSecond` | Encendida | #24 |
| `interest` | Interés sobre el dinero ahorrado | `rate`, `max` | Apagada | #25 |
| `bosses` | Jefes (`enemies.<id>.boss`): se anuncian antes de su oleada y al entrar, y tienen una barra de vida grande. Sus cifras son las de sus datos; para que no se les pueda frenar, `immune` | — | Encendida | #42 |
| `spells` | Hechizos que el jugador lanza sobre una zona, sin gastar dinero. Se definen en `spells.<id>`: `name`, `cooldown`, `radius`, `attack` (como el de una torre: `damage`, `damageType`, `effects`) y, si golpea varias veces, `strikes` y `every`. En el estilo, su dibujo es el de `attack.projectile`, y con `falls` caen varios repartidos por la zona | — | Encendida | #46 |

«Almenas» lleva datos preparados para las apagadas, de modo que se pueden encender desde el menú para probarlas.

## Mecánicas candidatas

Salen del [estudio de mercado](estudio-de-mercado.md), que las ordena en cuatro tandas: de lo barato y casi universal a lo que cambia la estructura del juego. **Ninguna está aprobada**: aquí se elige cuáles entran y en qué orden. Las de las tres primeras tandas tienen issue en el hito «Candidatas». El coste es una estimación; ninguna fuente lo mide.

### Tanda 1 · Baratas y casi universales

De esta tanda ya están en el hito 2 las mejoras, la venta, el daño en área, la ralentización, los modos de objetivo, la armadura, los voladores y el bono de oleada. Después se han añadido las estrellas y las dificultades (`stars` y `difficulties` en `game.json`, #178 y #181) y los jefes (`bosses`, #42).

| Candidata | Qué añade | Dónde aparece | Qué necesita del motor | Coste | Issue |
|---|---|---|---|---|---|
| Rasgos de enemigo | Escudo, regeneración, sanador, invocador, división, sigilo | Bloons TD 6, Defense Grid, Kingdom Rush | Una mecánica pequeña por rasgo; un gancho nuevo para aparecer a mitad de camino | Bajo por rasgo | #43 |
| Mejoras con ramas | Elegir especialización en el último nivel | Kingdom Rush, Bloons TD 6 | Ampliar los datos de `upgrades` | Bajo en código, medio en contenido | #44 |
| Solares de construcción | Torres solo en puntos fijos | Kingdom Rush, Defense Grid, Thronefall | Ya se puede con datos; falta el dibujo del solar | Bajo | #45 |
| Más tipos de ataque | Cadena, perforación y rayo continuo | Varios; cinco clases de ataque cubren casi todas las torres | Cadena con el filtro que ya hay; los otros dos tocan el núcleo | Bajo a medio | #59 |

### Tanda 2 · Unidades aliadas, hechizos y modos

De esta tanda ya están la llamada anticipada (`earlyCall`), los hechizos (`spells`, #46) y los mapas con varias rutas (núcleo).

| Candidata | Qué añade | Dónde aparece | Qué necesita del motor | Coste | Issue |
|---|---|---|---|---|---|
| **Unidades aliadas** | Cuartel con soldados que bloquean y pelean; punto de reunión | Kingdom Rush, Arknights, Orcs Must Die! 2 | Piezas del jugador con vida y enemigos que atacan | Medio-alto | #47 |
| Héroe | Un personaje que el jugador mueve | Kingdom Rush, Bloons TD 6, Nordhold | Las unidades aliadas, más órdenes y habilidades | Medio | #48 |
| Mejoras permanentes | Árbol que se compra con estrellas y se reasigna gratis | Kingdom Rush, Bloons TD 6, Outhold | Transformar los datos antes de cada partida | Bajo en código | #49 |
| Modos por reglas | Un modo es un conjunto de reglas con nombre | Kingdom Rush 6, Bloons TD 6 (CHIMPS) | `modes` en el `game.json` | Bajo | #50 |

### Tanda 3 · Rejugabilidad con poco contenido nuevo

De esta tanda ya está el interés (`interest`).

| Candidata | Qué añade | Dónde aparece | Qué necesita del motor | Coste | Issue |
|---|---|---|---|---|---|
| Modificadores apilables | Retos opcionales que suben la recompensa | GemCraft, Sanctum 2, Dungeon Warfare 2 | Lista de transformaciones de datos | Bajo | #51 |
| Modo infinito | Oleadas generadas, cada vez más duras | Bloons TD 6, GemCraft, Infinitode 2 | Generador por presupuesto y azar con semilla | Medio | #52 |
| Equipo previo | Elegir unas pocas torres antes del nivel | Plants vs. Zombies, Sanctum 2, Clash Royale | Pantalla de selección | Bajo | #53 |
| Recompensas entre oleadas | Elegir una de varias al azar tras cada oleada | Rogue Tower, Tower Dominion, Nordhold | Sistema de ofertas y azar con semilla | Medio | #54 |
| Edificios de ingresos | Construcciones que dan dinero | Plants vs. Zombies, Bloons TD 6, Thronefall | Torres sin ataque | Bajo | #55 |
| Torres de apoyo | Mejoran a las torres vecinas | Bloons TD 6, GemCraft, Infinitode 2 | Recalcular al construir y regla de acumulación | Bajo-medio | #56 |
| Progresión entre partidas | Recorrido roguelite o árbol incremental | Rogue Tower, Emberward, The Tower, Outhold | Progreso guardado y ofertas | Medio-alto | #57 |

### Tanda 4 · Estructurales

Cambian el modelo de mapa, la forma de conseguir torres o exigen red. El estudio aconseja preverlas pronto e implementarlas tarde. **No tienen issue** hasta que se decida abordar alguna.

| Candidata | Qué cambia | Dónde aparece | Coste |
|---|---|---|---|
| Campo abierto con laberinto | Las torres forman el camino; hay que recalcular rutas y garantizar que siempre queda paso | Desktop Tower Defense, Fieldrunners, Sanctum 2 | Alto |
| Camino construido con losetas | El jugador coloca el camino pieza a pieza | Rogue Tower, Isle of Arrows, Emberward | Alto |
| Carriles | Filas rectas; los enemigos atacan a las defensas | Plants vs. Zombies, Legion TD 2 | Alto |
| Invocación al azar y fusión | Las torres salen al azar y se fusionan | Rush Royale, Lucky Defense | Medio-alto |
| Cooperativo | Varios jugadores, cada uno en su zona | Bloons TD 6, Element TD 2, Roblox | Alto |
| Competitivo | Enviar enemigos al rival | Legion TD 2, Clash Royale | Muy alto |
| Avatar de acción o economía de producción | Pasa a ser otro género | Orcs Must Die!, Mindustry | Muy alto |

### Otras funciones

| Función | Qué añade | Coste | Issue |
|---|---|---|---|
| Progreso guardado | Niveles superados y desbloqueo en orden: hecho, con `campaign` en `game.json`. Los ajustes, no | Bajo | #40 |
| Sonido y música | Efectos nacidos de los eventos; los sonidos van en el paquete de arte | Medio | #58 |
| Editor de mapas, idiomas, tiendas de aplicaciones | — | — | Sin issue |

### Fuera a propósito

Las mecánicas que existen sobre todo para monetizar un juego gratuito: gacha, energía, temporizadores que se saltan pagando y pases de temporada. Exigen cuentas y servidor, y el estudio muestra que un juego se sostiene sin ellas.

### Orden que se propone

Es una propuesta para decidir, no un plan cerrado:

1. **Progreso guardado (#40) y estrellas y dificultades (#41).** Baratas, casi universales y base de todo lo que da sensación de avance.
2. **Jefes (#42) y rasgos de enemigo (#43).** Variedad de amenaza con cambios pequeños.
3. **Hechizos (#46).** Dan algo que hacer durante la oleada.
4. **Unidades aliadas (#47) y después héroe (#48).** Es la pieza más cara, pero el estudio la señala como la que da identidad a un juego de caballeros y como la que mantiene alcanzables los carriles.
5. **Modos (#50) y modificadores (#51).** La rejugabilidad más barata sobre los mismos niveles.

Antes de entrar en la tanda 3 conviene decidir qué tipo de juego se quiere (campaña clásica, roguelite o incremental): el estudio muestra que el clásico nuevo sin una capa de progresión propia se vende poco, y que esa capa es cara en contenido, no en código.

## Cómo se añade una mecánica

1. **Abrir su issue** con la regla, los datos que usa y sus pruebas, encendida y apagada.
2. **Escribir las pruebas** en `tests/mechanics/<id>.test.ts`.
3. **Crear `src/engine/core/mechanics/<id>.ts`** con un objeto `Mechanic`. El fichero se llama como su `id` y el catálogo lo descubre solo: no hay ninguna lista que tocar. Si usa campos propios de los datos, los declara en `data` (`['towers.*.attack.splash']`) y los comprueba en `validate`.
4. Si necesita un punto de extensión que el núcleo no tiene, **el gancho se añade en una issue aparte**, con sus propias pruebas.

Una mecánica completa cabe en pocas líneas:

```ts
export const interest: Mechanic<{ rate: number; max: number }> = {
  id: 'interest',
  name: 'Interés',
  description: 'Al superar una oleada se gana un porcentaje del dinero sin gastar.',
  defaults: { rate: 0.05, max: 50 },
  install(game, config) {
    game.hooks.on('waveCleared', () => {
      game.money += Math.min(config.max, Math.floor(game.money * config.rate));
    });
  },
};
```

## Cuándo una regla nueva no es una mecánica

- Si solo cambia **números** (más vida, otro coste), es un dato del `game.json`.
- Si solo cambia **cómo se ve**, va en el paquete de arte.
- Si la necesitan **todos** los juegos, va al núcleo.
- Si cambia **por dónde se mueven los enemigos** o **cómo se consiguen las torres**, es más que una mecánica: cambia una pieza del núcleo y hay que diseñarla aparte (ver las candidatas estructurales).
