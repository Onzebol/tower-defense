type Listener = (...data: unknown[]) => void;
type Step = (value: unknown, ...context: unknown[]) => unknown;

/** Un paso recibe el valor y el contexto, y devuelve el valor nuevo. */
export type FilterStep<Args extends [unknown, ...unknown[]]> = (...args: Args) => Args[0];

/**
 * Puntos donde una mecánica se enchufa al núcleo sin que este la conozca:
 *
 * - **Eventos** (`on`, `emit`): avisan de que algo ha pasado.
 * - **Filtros** (`filter`, `apply`): dejan modificar un valor antes de usarlo.
 *
 * `Events` da los datos de cada evento, y `Filters`, el valor y el contexto de
 * cada filtro: `{ damage: [value: number, enemy: Enemy] }`.
 */
export class Hooks<
  Events extends { [K in keyof Events]: unknown[] },
  Filters extends { [K in keyof Filters]: [unknown, ...unknown[]] },
> {
  // Las listas no se modifican: cada alta o baja crea otra. Así un `emit` en
  // marcha sigue con la suya, y no hay que copiarla en cada aviso.
  private readonly listeners = new Map<keyof Events, readonly { listener: Listener }[]>();
  private readonly steps = new Map<keyof Filters, readonly Step[]>();

  /**
   * Escucha un evento. Devuelve la función que lo da de baja. Las altas y
   * bajas hechas durante un `emit` cuentan a partir del siguiente.
   */
  on<K extends keyof Events>(event: K, listener: (...data: Events[K]) => void): () => void {
    // Objeto propio por alta: la misma función puede registrarse dos veces.
    const entry = { listener: listener as Listener };
    this.listeners.set(event, [...(this.listeners.get(event) ?? []), entry]);
    return () => {
      this.listeners.set(event, (this.listeners.get(event) ?? []).filter((other) => other !== entry));
    };
  }

  emit<K extends keyof Events>(event: K, ...data: Events[K]): void {
    for (const { listener } of this.listeners.get(event) ?? []) listener(...data);
  }

  /** Añade un paso al filtro. Se aplican en el orden en que se añaden. */
  filter<K extends keyof Filters>(name: K, step: FilterStep<Filters[K]>): void {
    this.steps.set(name, [...(this.steps.get(name) ?? []), step as Step]);
  }

  /** Pasa el valor por todos los pasos. Sin ninguno, lo devuelve intacto. */
  apply<K extends keyof Filters>(name: K, ...args: Filters[K]): Filters[K][0] {
    const [initial, ...context] = args;
    let value: unknown = initial;
    for (const step of this.steps.get(name) ?? []) value = step(value, ...context);
    return value;
  }
}
