/**
 * Formato de datos de un juego (`game.json`).
 *
 * Unidades: las distancias van en casillas y los tiempos en segundos.
 *
 * Aquí solo están los campos del núcleo. Son `interface` para que cada
 * mecánica pueda añadir los suyos desde su propio fichero.
 */

/** Casilla del mapa: `[columna, fila]`, con el origen arriba a la izquierda. */
export type Cell = [col: number, row: number];

/** `true`, `false` o la configuración de la mecánica (que también la enciende). */
export type MechanicSetting = boolean | Record<string, unknown>;

export interface GameDefinition {
  id: string;
  name: string;
  description?: string;
  rules: RulesDef;
  /** Mecánicas por id. Las que no aparecen quedan apagadas. */
  mechanics?: Record<string, MechanicSetting>;
  towers: Record<string, TowerDef>;
  enemies: Record<string, EnemyDef>;
  /** Los niveles se abren en orden, al superar el anterior. Sin este campo están todos abiertos. */
  campaign?: boolean;
  /**
   * Estrellas al ganar: una por superar el nivel y otra por cada límite
   * alcanzado. Son partes de las vidas iniciales, de menor a mayor: `[0.5, 0.9]`.
   * Sin este campo no hay estrellas.
   */
  stars?: number[];
  /** Las dificultades que se pueden elegir, de menos a más. Sin este campo no hay nada que elegir. */
  difficulties?: DifficultyDef[];
  /** Mejoras para toda la campaña, que se compran con las estrellas ganadas. */
  perks?: PerkDef[];
  /** El modo infinito, en los mapas ya superados. Sin este campo no lo hay. */
  endless?: EndlessDef;
  /** Con `false`, el menú no enseña la lista para encender y apagar mecánicas. */
  mechanicsMenu?: boolean;
  levels: LevelDef[];
}

/** Oleadas que no dejan de crecer, hasta que se pierde. */
export interface EndlessDef {
  /** Vida total de los enemigos de la primera. */
  budget: number;
  /** Por cuánto se multiplica en cada oleada. Por defecto, 1,2. */
  growth?: number;
  /** Vida total a partir de la que no salen más enemigos, sino más fuertes. Por defecto, veinte veces `budget`. */
  crowd?: number;
  /** Dinero al superar cada una. */
  reward?: number;
  /** Qué enemigos salen, en el orden en que se estrenan. Por defecto, todos menos el jefe. */
  enemies?: string[];
  /** Un jefe delante de una oleada de cada `every`. */
  boss?: { enemy: string; every: number };
}

/** Lo que puede subir una mejora permanente. */
export const PERK_EFFECTS = ['towerDamage', 'towerRange', 'startingMoney', 'spellCooldown'] as const;
export type PerkEffect = (typeof PERK_EFFECTS)[number];

/** Una mejora permanente. No confundir con `upgrades`, las de una torre durante la partida. */
export interface PerkDef {
  id: string;
  name: string;
  description?: string;
  /** Las estrellas que cuesta cada nivel. */
  costs: number[];
  /** Lo que suma cada nivel, en partes: 0,05 es un 5 % más, y −0,1, un 10 % menos. */
  each: Partial<Record<PerkEffect, number>>;
  /** Las torres a las que sube el daño o el alcance. Sin este campo, todas. */
  towers?: string[];
}

/** Una manera de jugar todo el juego. La etiqueta de cada nivel es otra cosa: `LevelDef.difficulty`. */
export interface DifficultyDef {
  id: string;
  name: string;
  description?: string;
  /** Por cuánto se multiplica la vida de los enemigos. Por defecto, 1. */
  enemyHealth?: number;
  /** Por cuánto se multiplica el dinero inicial. Por defecto, 1. */
  startingMoney?: number;
  /** La que viene elegida. Si no lo dice ninguna, la primera. */
  default?: boolean;
}

export interface RulesDef {
  startingMoney: number;
  startingLives: number;
  /**
   * Espera entre oleadas. Sin este campo, la siguiente no sale hasta que el
   * jugador la lanza. La primera siempre espera al jugador.
   */
  timeBetweenWaves?: number;
}

export interface TowerDef {
  name: string;
  description?: string;
  cost: number;
  range: number;
  /** Tiempo entre disparos. */
  cooldown: number;
  attack: AttackDef;
}

export interface AttackDef {
  damage: number;
  /** `projectile` (por defecto) viaja hasta el objetivo; `instant` impacta al disparar. */
  delivery?: 'projectile' | 'instant';
  /** Casillas por segundo. Por defecto, 8. */
  projectileSpeed?: number;
  /** Id del proyectil en el paquete de arte. */
  projectile?: string;
}

export interface EnemyDef {
  name: string;
  description?: string;
  health: number;
  /** Casillas por segundo. */
  speed: number;
  /** Dinero al eliminarlo. */
  reward: number;
  /** Vidas que quita si llega a la meta. Por defecto, 1. */
  damage?: number;
}

export interface LevelDef {
  id: string;
  name: string;
  description?: string;
  /** Cómo de difícil es, con las palabras de cada juego: «Básico», «Experto». Solo se enseña. */
  difficulty?: string;
  /** En los datos puede llevar `auto` (`AutoMapDef`) en vez de caminos: al cargar se genera. */
  map: MapDef;
  /** En los datos puede ir también un generador (`AutoWavesDef`): al cargar se convierte en la lista. */
  waves: WaveDef[];
  /** Es el modo infinito de este mapa. No se escribe: lo pone `withEndless`. */
  endless?: boolean;
  /** Si se indican, sustituyen a los de `rules` en este nivel. */
  startingMoney?: number;
  startingLives?: number;
  timeBetweenWaves?: number;
  /** Las torres que se pueden construir. Por defecto, todas las del juego. */
  towers?: string[];
  /** Mecánicas que este nivel enciende, apaga o configura, por encima de lo que diga el juego. */
  mechanics?: Record<string, MechanicSetting>;
}

export const MAP_VIEWS = ['rectangular', 'isometrica'] as const;
export type MapView = (typeof MAP_VIEWS)[number];

export interface MapDef {
  /**
   * `rectangular` (por defecto): casillas cuadradas. `isometrica`: casillas en
   * rombo que llenan un rectángulo, con las filas impares desplazadas media
   * casilla y una casilla más cortas. Las casillas se nombran como se ven.
   */
  view?: MapView;
  cols: number;
  rows: number;
  /**
   * Un texto por fila y un carácter por casilla, que se traduce con `legend`.
   * El punto es terreno `ground` edificable aunque no esté en la leyenda.
   * Sin `layout`, todo el mapa lo es.
   */
  layout?: string[];
  legend?: Record<string, TerrainDef>;
  /**
   * Caminos por nombre: casillas unidas por tramos horizontales o verticales,
   * o por diagonales de rombos en un mapa isométrico.
   * Pueden empezar fuera del mapa; la última casilla es la meta.
   */
  paths: Record<string, Cell[]>;
}

export interface TerrainDef {
  /** Id del terreno en el paquete de arte. */
  terrain: string;
  /** Por defecto sí, salvo que la casilla tenga `prop`. */
  buildable?: boolean;
  /** Id del adorno que ocupa la casilla (árbol, roca…). */
  prop?: string;
}

export interface WaveDef {
  groups: WaveGroupDef[];
  /** Por cuánto se multiplica la vida de sus enemigos. Por defecto, 1. */
  strength?: number;
  /** Dinero al superar la oleada. */
  reward?: number;
}

export interface WaveGroupDef {
  enemy: string;
  count: number;
  /** Como el de la oleada, y en su lugar. */
  strength?: number;
  /** Tiempo entre un enemigo y el siguiente. Por defecto, 1. */
  interval?: number;
  /** Tiempo desde el inicio de la oleada hasta el primero. Por defecto, 0. */
  delay?: number;
  /** Camino por el que entra. Por defecto, el primero del mapa. */
  path?: string;
}
