# tower-defense

Motor de juegos tower defense configurable por datos: reglas en `game.json`, mecánicas que cada juego activa o desactiva y arte intercambiable. El diseño está en `docs/arquitectura.md` y el catálogo de mecánicas en `docs/mecanicas.md`.

## Cómo se trabaja

- **TDD siempre.** Primero la prueba que falla, después el código que la hace pasar. Cada mecánica se prueba encendida y apagada. En dibujo e interfaz se separa la lógica pura y se prueba; lo visual se comprueba con una captura.
- **Una issue por cambio**, dentro de su hito. Sin issue no hay PR, y la PR lleva `Closes #<n>`.
- **Un worktree por issue, dentro del repo**, para que varias sesiones trabajen a la vez:
  `git worktree add -b issue-<n>-<slug> .claude/worktrees/issue-<n>-<slug> main`
  No se cambia de rama en la carpeta principal ni se crean carpetas fuera del repo.
- **Antes de empezar una issue**: comprobar que sus dependencias («Depende de») están cerradas y que nadie la tiene ya. Una issue está cogida si existe una rama o un worktree `issue-<n>-…` (`git worktree list`, `git branch --list 'issue-*'`).
- El repo está en **GitHub** (`Onzebol/tower-defense`): issues, hitos y PR con `gh`.
- **Imágenes en issues y PR**: se guardan en `docs/img/` de la rama y se enlazan con `https://github.com/Onzebol/tower-defense/blob/<sha>/docs/img/<fichero>?raw=true`. Los diagramas se regeneran con `bash docs/img/fuentes/generar.sh`.

## Reglas del código

- `src/engine/core/` no importa nada de `render/` ni de `ui/`, y no usa el DOM: tiene que ejecutarse en Node.
- El núcleo es determinista: dentro no se usa el reloj ni números al azar.
- Una mecánica vive entera en su fichero de `src/engine/core/mechanics/` más su prueba. Si necesita un gancho que no existe, el gancho se añade al núcleo en una issue aparte.
- Distancias en casillas y tiempos en segundos.
- **Web y móvil con el mismo código.** Todo lo jugable funciona con ratón y con dedo (eventos de puntero): nada depende de pasar el cursor por encima ni del teclado. Los botones miden al menos 44 px. Cada cambio de interfaz se comprueba en escritorio (1280×720) y en móvil vertical (390×844).
- Documentación, issues, commits y textos de la interfaz en español; identificadores del código en inglés.
- Las herramientas que recorren carpetas (Vitest, `tsc`, Vite) deben excluir `.claude/`: ahí viven los worktrees de otras sesiones.
- La rama local `prototipo-motor` es un prototipo sin pruebas. Sirve de referencia; no se fusiona ni se copia código de ella sin escribir antes su prueba.
