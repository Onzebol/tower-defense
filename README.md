# tower-defense

Motor de juegos tower defense configurable por datos. Un juego nuevo se crea con una carpeta: sus reglas (`game.json`), las mecánicas que activa y uno o varios paquetes de arte. El primer juego será **Almenas**, de castillos y caballeros.

## Estado

En análisis. El trabajo está repartido en [hitos](https://github.com/Onzebol/tower-defense/milestones) e [issues](https://github.com/Onzebol/tower-defense/issues).

## Plan

![Plan por hitos](docs/img/plan-de-hitos.png)

Cada issue lleva sus primeras pruebas, su criterio de «hecho» y sus dependencias. Las de una misma columna se pueden hacer a la vez, cada una en su worktree.

## Documentos

| Documento | Qué cuenta |
|---|---|
| [Cómo funciona un tower defense](docs/analisis-del-genero.md) | Las piezas del género y qué debe ser configurable |
| [Estudio de mercado](docs/estudio-de-mercado.md) | Qué mecánicas usan los juegos de referencia y qué tendencias hay |
| [Catálogo de mecánicas](docs/mecanicas.md) | Mecánicas del motor: las básicas y las candidatas a añadir |
| [Arquitectura](docs/arquitectura.md) | Capas, formato de datos, ganchos, paquetes de arte y pruebas |

## Cómo se trabaja

Con TDD, una issue por cambio y un worktree por issue. Las normas están en [CLAUDE.md](CLAUDE.md).
