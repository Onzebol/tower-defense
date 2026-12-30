# Cómo funciona un tower defense

Este documento describe las piezas de un juego de tower defense y saca de ellas qué debe ser configurable en un motor. Los datos de mercado (qué juego usa qué mecánica, cifras y tendencias) están en el [estudio de mercado](estudio-de-mercado.md); el diseño del motor, en [arquitectura](arquitectura.md).

## El bucle de juego

Un tower defense repite cuatro pasos:

1. **Preparar.** El jugador gasta dinero en colocar o mejorar defensas.
2. **Oleada.** Los enemigos entran y recorren el mapa hacia la meta. Las defensas disparan solas.
3. **Resultado.** Cada enemigo eliminado da dinero. Cada enemigo que llega a la meta quita vidas.
4. **Reinvertir.** Con lo ganado se prepara la oleada siguiente, que es más dura.

Se gana al superar la última oleada y se pierde al quedarse sin vidas.

Lo que distingue al género es que **casi todas las decisiones se toman antes de la acción**. Durante la oleada el jugador mira y, como mucho, corrige. De ahí salen dos consecuencias para el motor:

- La partida se puede **simular sin pantalla**: dadas las órdenes del jugador, el resultado es siempre el mismo. Eso permite probar las reglas con pruebas automáticas y es lo que hace viable trabajar con TDD.
- El **equilibrio se puede comprobar con un programa** que juegue solo (un bot sencillo) en vez de a mano.

## Las tres tensiones que hacen divertido el juego

| Tensión | La pregunta que se hace el jugador | Qué la crea |
|---|---|---|
| Economía | ¿Gasto ahora o ahorro para algo mejor? | Costes, recompensas, interés, bonus por adelantar |
| Posición | ¿Dónde rinde más esta torre? | Forma del camino, alcance, casillas edificables |
| Composición | ¿Qué torre responde a este enemigo? | Tipos de ataque frente a tipos de enemigo |

Una mecánica nueva merece la pena cuando refuerza alguna de las tres. Si no toca ninguna, solo añade complejidad.

## Las piezas

| Pieza | Qué decide | Variantes habituales |
|---|---|---|
| **Mapa y movimiento** | Por dónde van los enemigos | Camino fijo, varios caminos, campo abierto donde las torres forman el laberinto, carriles |
| **Colocación** | Dónde se puede construir | Cualquier casilla libre, solares fijos, límite de torres |
| **Torres** | Cómo se hace daño | Un objetivo, área, cadena, rayo, daño en el tiempo, ralentizar, apoyo a otras torres |
| **Crecimiento de torres** | En qué se gasta el dinero a media partida | Niveles lineales, ramas, fusión de torres iguales, venta |
| **Objetivo** | A quién dispara cada torre | Siempre al más adelantado, o prioridad elegida por el jugador |
| **Enemigos** | Qué problema plantea cada oleada | Rápidos, duros, en masa, voladores, blindados, inmunes, que se dividen, jefes |
| **Oleadas** | El ritmo de la partida | Guion fijo, generadas, sin fin; con o sin pausa entre oleadas |
| **Economía** | Cuánto se puede construir | Dinero por baja, por oleada, interés, edificios de ingresos |
| **Derrota y victoria** | Qué está en juego | Vidas, salud de una base, tiempo, puntuación por estrellas |
| **Información** | Si el jugador puede planificar | Alcance visible, vista previa de la oleada, pausa, avance rápido |

## Variantes del género

Cada variante cambia una o dos piezas y deja igual el resto. Eso es lo que permite que un mismo motor las cubra.

| Variante | Qué cambia respecto al camino fijo | Ejemplos |
|---|---|---|
| **Camino fijo** | Nada: es la base | Kingdom Rush, Bloons TD |
| **Campo abierto (laberinto)** | El movimiento: los enemigos buscan ruta y las torres hacen de muro | Desktop Tower Defense, Fieldrunners |
| **Carriles** | El movimiento y la colocación: filas rectas, defensas en casillas del carril | Plants vs. Zombies |
| **Acción** | El jugador también combate con un personaje | Orcs Must Die!, Dungeon Defenders |
| **Roguelike** | Las oleadas y el crecimiento: partidas con recompensas al azar a elegir | Rogue Tower, Isle of Arrows |
| **Fusión o azar** | Cómo se consiguen las torres: salen al azar y se fusionan | Random Dice, Rush Royale |
| **Idle** | El ritmo: una sola defensa que mejora sin parar | The Tower |

## Qué es núcleo, qué es mecánica, qué es dato y qué es arte

Del análisis sale una separación en cuatro niveles. Es la decisión de diseño más importante del motor.

| Nivel | Qué es | Ejemplo | Quién lo cambia |
|---|---|---|---|
| **Núcleo** | Lo que comparten todos los tower defense | Enemigos que avanzan, torres que disparan, dinero, vidas, oleadas | Nadie: es el motor |
| **Mecánica** | Una regla opcional que un juego puede tener o no | Vender torres, daño en área, enemigos voladores | Se activa o desactiva por juego |
| **Dato** | Los valores de un juego concreto | Coste de una torre, vida de un enemigo, forma del camino | Quien diseña el juego, en `game.json` |
| **Arte** | Cómo se ve y cómo se llama | Imágenes, colores, nombres | Quien ambienta el juego, en `art.json` |

La regla para decidir dónde va algo:

- Si **todos** los juegos lo tienen, es núcleo.
- Si es una **regla** que unos juegos tienen y otros no, es una mecánica.
- Si es un **número o un texto**, es un dato.
- Si solo cambia **cómo se ve**, es arte.

## El núcleo mínimo

El juego más básico posible, sin ninguna mecánica activa, tiene:

- Un mapa de casillas con uno o varios caminos fijos.
- Enemigos con vida, velocidad y recompensa, que avanzan por el camino.
- Torres con coste, alcance, cadencia y daño, que disparan al enemigo más adelantado.
- Dinero inicial y dinero por baja.
- Vidas: cada enemigo que llega a la meta quita alguna.
- Oleadas definidas por grupos de enemigos.
- Victoria al superar la última oleada y derrota al quedarse sin vidas.

Con eso ya hay un juego. Todo lo demás es una mecánica que se suma encima.

## Cómo se equilibra

Tres herramientas habituales, que el motor debe facilitar:

- **Rendimiento por coste.** Daño por segundo dividido entre coste, para comparar torres. Las torres especializadas (área, ralentizar) rinden menos en bruto y más en su situación.
- **Curva de oleadas.** La vida total de cada oleada crece algo más deprisa que el dinero que da la anterior, para obligar a elegir.
- **Contrapartidas.** Cada tipo de enemigo tiene una respuesta buena y una mala: los grupos piden área, los blindados piden daño que ignore la armadura, los rápidos piden ralentizar.

Como la partida es determinista, estas tres cosas se comprueban con pruebas: un nivel no debe poder superarse sin construir nada, y sí con una estrategia sencilla.
