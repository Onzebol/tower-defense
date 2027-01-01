# tower-defense

**▶ Jugar: <https://onzebol.github.io/tower-defense/>**

Motor de juegos tower defense configurable por datos. Un juego nuevo se crea con una carpeta: sus reglas (`game.json`), las mecánicas que activa y uno o varios paquetes de arte. El primer juego es **Almenas**, de castillos y caballeros. Para hacer el tuyo sin programar: [Crea tu juego](docs/crea-tu-juego.md).

[![Partida de «Almenas»](docs/img/torres-margen-escritorio.png)](https://onzebol.github.io/tower-defense/)

## Estado

Ya se puede jugar a «Almenas», el primer juego, con sus cinco niveles, cinco torres y seis enemigos dibujados y animados. El trabajo está repartido en [hitos](https://github.com/Onzebol/tower-defense/milestones) e [issues](https://github.com/Onzebol/tower-defense/issues).

## Instalar y actualizar

El juego está publicado en <https://onzebol.github.io/tower-defense/> y se puede instalar como una aplicación, en el móvil y en el ordenador. Instalado o no, después de la primera visita funciona sin conexión.

- **Android, y Chrome o Edge en el ordenador**: botón «Instalar» del menú del juego.
- **iPhone y iPad**: en Safari, Compartir → «Añadir a pantalla de inicio».
- **Actualizar**: cuando hay una versión nueva, el menú enseña el botón «Actualizar». También se aplica al cerrar el juego del todo y volver a abrirlo. Nunca se cambia sola en mitad de una partida.

La web se publica sola al fusionar en `main`, si pasan las comprobaciones.

## Desarrollo

Hace falta Node 22.12 o posterior.

```bash
npm install          # dependencias
npm test             # pruebas, una vez
npm run test:watch   # pruebas, al guardar
npm run typecheck    # tipos
npm run dev -- --port <puerto libre> --strictPort   # servidor de desarrollo
npm run visor        # visor de animaciones e imágenes, en el navegador
npm run build        # compila en dist/, con rutas relativas
```

Para medir la fluidez en un móvil, se añade `&medir` a la dirección de una partida: carga 30 torres y 200 enemigos y, a los 20 segundos, enseña los fotogramas por segundo. Por ejemplo, <https://onzebol.github.io/tower-defense/?game=almenas&level=camino-real&medir>. Si el juego ya se había abierto en ese móvil, antes hay que entrar en el menú y pulsar «Actualizar», si sale.

Cada worktree instala sus dependencias y usa su propio puerto.

### Visor de arte

`npm run visor` busca un puerto libre y abre una página para revisar el arte sin jugar. Pinta con el mismo código que el juego y no entra en la compilación.

- **En movimiento**: un circuito con todos los enemigos y todas las torres disparando.
- **Enemigos de cerca** y **Torres de cerca**: en grande, andando en las cuatro direcciones y disparando hacia las ocho.
- **Sin dibujo todavía**, **Imágenes del aspecto** y **Hojas originales**: lo que falta y todos los ficheros, con sus medidas y dónde se usan.

Se puede pausar, ir a cámara lenta o avanzar paso a paso. Al guardar una imagen o un `art.json`, la página se recarga. Con `npm run visor -- --sin-abrir` solo da la dirección.

| Carpeta | Contenido |
|---|---|
| `src/engine/core/` | Reglas y simulación, sin DOM |
| `src/engine/render/` | Dibujo |
| `src/engine/ui/` | Interfaz |
| `src/pwa/` | Instalación, uso sin conexión y actualizaciones |
| `src/visor/`, `visor.html` | Visor local de animaciones e imágenes |
| `tests/` | Pruebas |
| `public/games/` | Datos y arte de cada juego |
| `app.json` | Nombre, icono y textos de la aplicación |
| `plantilla/` | Juego mínimo para empezar otro |

## Plan

![Plan por hitos](docs/img/plan-de-hitos.png)

Cada issue lleva sus primeras pruebas, su criterio de «hecho» y sus dependencias. Las de una misma columna se pueden hacer a la vez, cada una en su worktree.

## Documentos

| Documento | Qué cuenta |
|---|---|
| [Crea tu juego](docs/crea-tu-juego.md) | Otro juego con una copia del repo, solo con JSON e imágenes |
| [Cómo funciona un tower defense](docs/analisis-del-genero.md) | Las piezas del género y qué debe ser configurable |
| [Estudio de mercado](docs/estudio-de-mercado.md) | Qué mecánicas usan los juegos de referencia y qué tendencias hay |
| [Catálogo de mecánicas](docs/mecanicas.md) | Mecánicas del motor: las básicas y las candidatas a añadir |
| [Arquitectura](docs/arquitectura.md) | Capas, formato de datos, ganchos, paquetes de arte y pruebas |

## Cómo se trabaja

Con TDD, una issue por cambio y un worktree por issue. Las normas están en [CLAUDE.md](CLAUDE.md).
