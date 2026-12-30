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

Las nueve mecánicas del hito 2. Son las que aparecen en casi cualquier tower defense de camino fijo.

| id | Qué añade | Configuración | En «Almenas» | Issue |
|---|---|---|---|---|
| `upgrades` | Niveles de mejora de torre | — | Encendida | #17 |
| `selling` | Vender torres y recuperar parte del coste | `refund` | Encendida | #18 |
| `targeting` | Elegir a quién dispara cada torre | `modes`, `default` | Apagada | #19 |
| `areaDamage` | Daño en área | `edgeDamage` | Encendida | #20 |
| `statusEffects` | Ralentizar, daño en el tiempo, aturdir; inmunidades | — | Encendida | #21 |
| `resistances` | Tipos de daño y resistencias | — | Apagada | #22 |
| `flying` | Enemigos voladores y torres de tierra o de aire | — | Apagada | #23 |
| `earlyCall` | Bonus por adelantar la oleada | `bonusPerSecond` | Encendida | #24 |
| `interest` | Interés sobre el dinero ahorrado | `rate`, `max` | Apagada | #25 |

«Almenas» lleva datos preparados para las cuatro apagadas, de modo que se pueden encender desde el menú para probarlas.

<!-- CANDIDATAS -->

## Cómo se añade una mecánica

1. **Abrir su issue** con la regla, los datos que usa y sus pruebas, encendida y apagada.
2. **Escribir las pruebas** en `tests/mechanics/<id>.test.ts`.
3. **Crear `src/engine/core/mechanics/<id>.ts`** con un objeto `Mechanic`. El catálogo lo descubre solo: no hay ninguna lista que tocar.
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
