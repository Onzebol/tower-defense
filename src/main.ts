import { Game, STEP } from './engine/core/game';
import type { GameDefinition } from './engine/core/types';
import { fetchJson, loadGames } from './engine/ui/loadGames';
import { StepLoop } from './engine/ui/loop';
import { createMenu } from './engine/ui/menu';
import { parseParams, playUrl } from './engine/ui/params';
import { PlayScreen } from './engine/ui/playScreen';
import './main.css';

const app = document.querySelector<HTMLElement>('#app');
if (!app) throw new Error('Falta el elemento #app en index.html.');

const loaded = await loadGames(fetchJson);
let closeScreen = (): void => {};

/** Enseña lo que pide la URL: una partida o el menú. */
function route(): void {
  closeScreen();
  const params = parseParams(location.search);
  const def = loaded.games.find(({ id }) => id === params.game);
  // Con el juego solo, se abre su primer nivel.
  const level = def?.levels.find(({ id }) => params.level === null || id === params.level);
  if (def && level) return play(def, level.id);

  const notice = params.game === null ? undefined : 'Esa partida no existe. Elige una de estas:';
  const menu = createMenu(loaded, {
    ...(notice !== undefined && { notice }),
    onPlay: (gameId, levelId) => goTo(playUrl(gameId, levelId)),
  });
  app!.append(menu);
  closeScreen = () => menu.remove();
}

/** Cada pantalla tiene su dirección: «atrás» en el móvil vuelve al menú en vez de salir. */
function goTo(url: string): void {
  history.pushState(null, '', url);
  route();
}

function play(def: GameDefinition, levelId: string): void {
  const game = new Game(def, levelId);
  const screen = new PlayScreen(app!, game, { onRetry: route, onMenu: () => goTo(location.pathname) });
  const loop = new StepLoop();
  let last: number | null = null;

  const tick = (now: number): void => {
    const steps = loop.steps((now - (last ?? now)) / 1000, screen);
    last = now;
    for (let i = 0; i < steps; i++) game.step(STEP);
    screen.update();
    frame = requestAnimationFrame(tick);
  };
  let frame = requestAnimationFrame(tick);

  // Al volver sigue en pausa: el jugador decide cuándo continuar.
  const pauseIfHidden = (): void => {
    if (document.hidden && !game.finished) screen.paused = true;
  };
  document.addEventListener('visibilitychange', pauseIfHidden);

  closeScreen = () => {
    cancelAnimationFrame(frame);
    document.removeEventListener('visibilitychange', pauseIfHidden);
    screen.destroy();
  };
}

window.addEventListener('popstate', route);
route();
