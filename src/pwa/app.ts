import { button, element } from '../engine/ui/dom';
import './app.css';

/** Instalar el juego como aplicación y ponerlo al día. */

export interface AppState {
  /** Hay una versión nueva descargada. */
  update: boolean;
  /** El navegador deja instalar con un botón. */
  prompt: boolean;
  /** iPhone o iPad: solo se instala desde el menú de compartir. */
  apple: boolean;
  /** Ya se ha abierto como aplicación. */
  installed: boolean;
}

export type AppAction = 'update' | 'install' | 'install-help';

/** Lo que se ofrece en el menú. */
export function appActions({ update, prompt, apple, installed }: AppState): AppAction[] {
  const actions: AppAction[] = update ? ['update'] : [];
  if (installed) return actions;
  if (prompt) actions.push('install');
  else if (apple) actions.push('install-help');
  return actions;
}

/** Un iPad se presenta como un Mac, pero ningún Mac tiene pantalla táctil. */
export const isApple = (userAgent: string, touchPoints: number): boolean =>
  /iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && touchPoints > 1);

/** El evento de Chrome y Edge para instalar; no está en los tipos del DOM. */
interface InstallPrompt extends Event {
  prompt(): Promise<unknown>;
}

/** El bloque del menú para instalar y actualizar. Está vacío y oculto cuando no hay nada que ofrecer. */
export function createAppPanel(): HTMLElement {
  const panel = element('section', 'app-panel');
  let prompt: InstallPrompt | null = null;
  let update: (() => void) | null = null;
  const installed = matchMedia('(display-mode: standalone)').matches || ('standalone' in navigator && navigator.standalone === true);
  const apple = isApple(navigator.userAgent, navigator.maxTouchPoints);

  const items: Record<AppAction, () => HTMLElement[]> = {
    update: () => [element('p', '', 'Hay una versión nueva del juego.'), button('app-button app-update', () => update?.(), 'Actualizar')],
    install: () => [
      element('p', '', 'Instala el juego para abrirlo como una aplicación. También funciona sin conexión.'),
      button('app-button', () => void install(), 'Instalar'),
    ],
    'install-help': () => [element('p', '', 'Para instalar el juego, ábrelo en Safari, toca Compartir y elige «Añadir a pantalla de inicio».')],
  };
  const refresh = (): void => {
    const actions = appActions({ update: update !== null, prompt: prompt !== null, apple, installed });
    panel.hidden = actions.length === 0;
    panel.replaceChildren(
      ...actions.map((action) => {
        const row = element('div', 'app-row');
        row.append(...items[action]());
        return row;
      }),
    );
  };
  // El navegador solo deja usar cada aviso una vez; si se rechaza, manda otro cuando le parece.
  const install = async (): Promise<void> => {
    const event = prompt;
    prompt = null;
    refresh();
    await event?.prompt();
  };

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    prompt = event as InstallPrompt;
    refresh();
  });
  window.addEventListener('appinstalled', () => {
    prompt = null;
    refresh();
  });
  if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    watchUpdates((apply) => {
      update = apply;
      refresh();
    }).catch((error) => console.warn('[aplicación] No se puede guardar el juego para usarlo sin conexión:', error));
  }
  refresh();
  return panel;
}

/** Registra el service worker y avisa, con la función que la aplica, cuando hay una versión nueva descargada. */
async function watchUpdates(onReady: (apply: () => void) => void): Promise<void> {
  const { serviceWorker } = navigator;
  const registration = await serviceWorker.register('sw.js', { updateViaCache: 'none' });

  const apply = (): void => {
    const { waiting } = registration;
    // Otra pestaña ya la ha aplicado: basta con recargar.
    if (!waiting) return location.reload();
    serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
    waiting.postMessage('update');
  };
  const follow = (worker: ServiceWorker | null): void => {
    worker?.addEventListener('statechange', () => {
      // Sin nadie al mando es la primera visita, no una actualización.
      if (worker.state === 'installed' && serviceWorker.controller) onReady(apply);
    });
  };
  if (registration.waiting && serviceWorker.controller) onReady(apply);
  follow(registration.installing);
  registration.addEventListener('updatefound', () => follow(registration.installing));
  // Una aplicación instalada puede pasar días abierta: se mira también al volver a ella.
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) registration.update().catch(() => {});
  });
}
