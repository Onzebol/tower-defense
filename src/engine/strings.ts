import { isObject, type Checker } from './core/validate';

/**
 * Todos los textos que ve el jugador. Se cambian en `texts` de `app.json`, para
 * todo el repo, o en `texts.ui` de un estilo. Lo que va entre llaves se
 * sustituye por su dato.
 */
export const STRINGS = {
  lives: 'Vidas',
  money: 'Dinero',
  wave: 'Oleada',
  waveTitle: 'Oleada {wave} de {total}',
  /** En el modo infinito no hay última. */
  waveTitleEndless: 'Oleada {wave}',
  launch: 'Lanzar',
  /** Lo que lee un lector de pantalla cuando adelantar la oleada da dinero. */
  launchBonus: 'Lanzar, da {bonus}',
  countdown: 'sale en {seconds} s',
  running: 'En curso',
  next: 'Después:',
  lastWave: 'Es la última',
  seeEnemies: 'Ver cómo son los enemigos',
  won: '¡Victoria!',
  lost: 'Derrota',
  /** En el botón de la oleada, al acabar. */
  wonShort: 'Victoria',
  lostShort: 'Derrota',
  wonDetail: 'Has superado {waves} con {lives}.',
  onlyWave: 'la única oleada',
  allWaves: 'las {waves} oleadas',
  oneLife: '1 vida',
  manyLives: '{lives} vidas',
  lostDetail: 'Han pasado en la oleada {wave} de {total}.',
  statDamage: 'Daño',
  statRange: 'Alcance',
  statCooldown: 'Recarga',
  statSeconds: '{seconds} s',
  statArea: 'Área',
  statDamageType: 'Tipo',
  resistsTo: 'Resiste {type}',
  weakTo: 'Débil a {type}',
  immuneTo: 'Inmune a {type}',
  statSlow: 'Frena',
  statStop: 'Para',
  statBurn: 'Daño por segundo',
  statLasts: 'Dura',
  statTargets: 'Ataca a',
  targetGround: 'tierra',
  targetAir: 'aire',
  targetBoth: 'todos',
  flies: 'Vuela',
  /** Los hechizos: su botón en los lectores de pantalla y lo que se dice al pulsarlo. */
  spellRecharging: '{name}, se recarga',
  spellNoWave: '{name}, sin oleada',
  spellAim: 'Elige dónde lanzarlo.',
  spellWait: 'Se está recargando.',
  spellWaitWave: 'Se lanza cuando hay una oleada en curso.',
  /** Los jefes: en su ficha, en la oleada que viene, los avisos y su barra de vida. */
  boss: 'Jefe',
  bossWave: '¡Jefe!',
  bossAhead: 'Ahora viene un jefe: {name}.',
  bossArrives: '¡Entra el jefe: {name}!',
  bossHealth: 'Vida de {name}',
  /** Con el modo detrás: «Dispara al más fuerte». */
  targetMode: 'Dispara al',
  targetFirst: 'primero',
  targetLast: 'último',
  targetStrong: 'más fuerte',
  targetWeak: 'más débil',
  targetClose: 'más cercano',
  statHealth: 'Vida',
  statSpeed: 'Velocidad',
  /** Lo que cuesta que un enemigo llegue a la meta: «Quita 2 vidas». */
  statLeak: 'Quita',
  upgrade: 'Mejorar',
  maxLevel: 'Nivel máximo',
  sell: 'Vender',
  gain: '+{money}',
  /** Lo que sube sobre la meta cuando llega un enemigo. */
  livesLost: '−{lives}',
  towerLevel: 'Nivel {level} de {total}',
  close: 'Cerrar',
  retry: 'Reintentar',
  backToMenu: 'Volver al menú',
  menu: 'Menú',
  pause: 'Pausa',
  resume: 'Continuar',
  soundOff: 'Quitar el sonido',
  soundOn: 'Poner el sonido',
  paused: 'En pausa',
  speed: 'Velocidad ×{speed}',
  towerCost: '{name}, cuesta {cost}',
  chooseCell: 'Elige una casilla del mapa.',
  build: 'Construir · {cost}',
  cancel: 'Cancelar',
  refusedFinished: 'La partida ha terminado.',
  refusedTower: 'Esa torre no existe.',
  refusedOutside: 'Eso queda fuera del mapa.',
  refusedPath: 'No se puede construir en el camino.',
  refusedTerrain: 'En esa casilla no se puede construir.',
  refusedOccupied: 'Ya hay una torre en esa casilla.',
  refusedMoney: 'No tienes dinero suficiente.',
  oneWave: '1 oleada',
  waves: '{waves} oleadas',
  /** Las estrellas: lo que leen los lectores de pantalla, y cómo conseguir la siguiente. */
  starsWon: '{won} de {total} estrellas',
  starsNext: 'Con {lives} te llevas {stars} estrellas.',
  starsTotal: '{won} de {total}',
  /** La dificultad: el título en el menú y lo que dice la ventana del final. */
  difficulty: 'Dificultad',
  playedOn: 'Dificultad: {difficulty}',
  /** Las mejoras permanentes: su pantalla y el botón del menú. */
  perks: 'Mejoras',
  perksToSpend: '{left} ★ por gastar',
  perksLeft: '★ {left} por gastar de {stars} ganadas',
  perksAbout: 'Valen para todos los niveles. Cuentan las estrellas de todas las dificultades, y deshacer una las devuelve.',
  perksReset: 'Deshacer todas',
  perksBack: 'Volver al menú',
  perkLevel: 'Nivel {level} de {levels}',
  perkBuy: 'Comprar {name} por {cost} estrellas',
  perkTooDear: '{name} cuesta {cost} estrellas: no te llegan',
  perkUndo: 'Deshacer un nivel de {name}',
  perkNone: 'Sin comprar',
  perkFull: 'Completa',
  perkDamage: '{value} de daño',
  perkRange: '{value} de alcance',
  perkMoney: '{value} de dinero inicial',
  perkCooldown: '{value} de recarga de los hechizos',
  /** El modo infinito: su botón, lo que dice el final y por qué no se puede jugar. */
  endless: 'Infinito',
  endlessSpoken: '{level}, modo infinito. {record}',
  endlessRecord: 'Récord: oleada {wave}',
  endlessNoRecord: 'Sin récord',
  endlessEnd: 'Has llegado a la oleada {wave}',
  endlessNewRecord: '¡Nuevo récord!',
  endlessBest: 'Tu récord es la oleada {wave}.',
  endlessTrial: 'Con las mecánicas cambiadas no cuenta para el récord.',
  endlessClosed: 'El modo infinito de «{level}» se abre al superar el nivel.',
  /** La campaña: el botón del nivel que toca y el estado de cada uno. */
  startLevel: 'Empezar: {level}',
  continueLevel: 'Continuar: {level}',
  beaten: 'Superado',
  closed: 'Cerrado',
  closedReason: 'Antes hay que superar «{level}».',
  nextLevel: 'Siguiente nivel',
  nextUp: 'Ahora viene «{level}».',
  nextUpDifficulty: 'Ahora viene «{level}», nivel {difficulty}.',
  campaignDone: '¡Campaña completa! Has superado todos los niveles.',
  /** La lista para encender y apagar mecánicas, en el menú. */
  mechanics: 'Mecánicas',
  mechanicsOn: '{on} de {total}',
  mechanicsChanged: 'cambiadas',
  mechanicsAbout: 'Enciende o apaga reglas para probar el juego de otra manera.',
  mechanicsTrial: 'Con estos cambios, ganar no desbloquea niveles.',
  mechanicsReset: 'Dejar las del juego',
  mechanicsCopy: 'Copiar para game.json',
  mechanicsCopied: 'Copiado',
  trial: 'Partida de prueba, con otras mecánicas.',
  trialWon: 'Partida de prueba: no cuenta para la campaña.',
  missingMechanics: 'No existe: {ids}.',
  brokenMechanics: 'Con esas mecánicas no se puede jugar: {problem}',
  look: 'Aspecto',
  /** El aspecto sin dibujos. */
  shapes: 'Formas',
  missingGame: 'Esa partida no existe. Elige una de estas:',
  closedLevel: 'Ese nivel aún está cerrado: antes hay que superar «{level}».',
  missingLook: 'El aspecto «{look}» no existe: se usa «{used}».',
  brokenLook: 'El aspecto «{look}» tiene errores: se juega con formas.',
  unplayable: '«{game}» no se puede jugar',
  updateReady: 'Hay una versión nueva del juego.',
  update: 'Actualizar',
  installReason: 'Instala el juego para abrirlo como una aplicación. También funciona sin conexión.',
  install: 'Instalar',
  installApple: 'Para instalar el juego, ábrelo en Safari, toca Compartir y elige «Añadir a pantalla de inicio».',
};

export type StringKey = keyof typeof STRINGS;
export type Strings = Partial<Record<StringKey, string>>;
export type Say = (key: StringKey, data?: Record<string, string | number>) => string;

/** Los textos con sus cambios; mandan los de la última tabla. */
export function createSay(...tables: (Strings | undefined)[]): Say {
  const texts: Record<StringKey, string> = Object.assign({}, STRINGS, ...tables);
  return (key, data = {}) => texts[key].replace(/\{(\w+)\}/g, (hole, name: string) => String(data[name] ?? hole));
}

const holes = (text: string): string[] => text.match(/\{\w+\}/g) ?? [];

export function checkStrings(input: unknown, where: string, check: Checker): void {
  if (!check.object(input, where) || !isObject(input)) return;
  for (const [key, text] of Object.entries(input)) {
    const own = Object.hasOwn(STRINGS, key) ? STRINGS[key as StringKey] : undefined;
    if (own === undefined) check.note(`${where}.${key}`, 'no se usa: no hay ningún texto con ese nombre.');
    else if (check.text(input, key, where) !== undefined) {
      const strange = holes(text as string).filter((hole) => !holes(own).includes(hole));
      if (strange.length > 0) check.note(`${where}.${key}`, `${strange.join(', ')} no se sustituye por nada: aquí valen ${holes(own).join(', ') || 'ninguno'}.`);
    }
  }
}
