/** Lo que se usa del permiso que da el navegador. */
export interface AwakeLock {
  release(): Promise<void>;
  /** También lo suelta el navegador, al dejar de verse la página. */
  addEventListener(event: 'release', listener: () => void): void;
}

/** Evita que el móvil apague la pantalla mientras haga falta. `set` se puede llamar en cada fotograma. */
export class ScreenAwake {
  private wanted = false;
  private lock: AwakeLock | null = null;
  /** Hay un permiso pedido que aún no ha llegado. */
  private pending = false;
  /** Se ha negado: no se insiste hasta que deje de hacer falta. */
  private refused = false;

  constructor(
    private readonly request: (() => Promise<AwakeLock>) | undefined = 'wakeLock' in navigator
      ? () => navigator.wakeLock.request('screen')
      : undefined,
  ) {}

  set(wanted: boolean): void {
    this.wanted = wanted;
    if (wanted) {
      void this.acquire();
      return;
    }
    this.refused = false;
    this.drop();
  }

  private async acquire(): Promise<void> {
    if (!this.request || this.lock || this.pending || this.refused) return;
    this.pending = true;
    try {
      const lock = await this.request();
      this.lock = lock;
      lock.addEventListener('release', () => {
        if (this.lock === lock) this.lock = null;
      });
      if (!this.wanted) this.drop();
    } catch {
      // Con poca batería el navegador puede negarse: se juega igual.
      this.refused = this.wanted;
    } finally {
      this.pending = false;
    }
  }

  private drop(): void {
    void this.lock?.release().catch(() => {});
    this.lock = null;
  }
}
