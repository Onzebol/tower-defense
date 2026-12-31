import { describe, expect, it } from 'vitest';
import { GameMap, positionOn } from '../../src/engine/core/map';
import { distanceToRange, nextToArrive } from '../../src/engine/render/watch';

/** Entra por la izquierda, baja en la columna 6 y vuelve hacia la izquierda por la fila 5. */
const { defaultPath: path } = new GameMap({ cols: 8, rows: 6, paths: { a: [[-1, 1], [6, 1], [6, 5], [0, 5]] } });
const enemyAt = (traveled: number) => ({ path, traveled, ...positionOn(path, traveled) });

describe('distanceToRange', () => {
  const tower = { x: 4.5, y: 1.5, range: 2 };

  it('es lo que le falta por andar hasta entrar en el alcance', () => {
    // Entra en x = 2.5, a 3 casillas de la entrada (x = -0.5).
    expect(distanceToRange(enemyAt(0), tower)).toBeCloseTo(3);
    expect(distanceToRange(enemyAt(2), tower)).toBeCloseTo(1);
  });

  it('dentro del alcance es 0', () => {
    expect(distanceToRange(enemyAt(5), tower)).toBe(0);
  });

  it('cuenta lo que se anda por el camino, no en línea recta', () => {
    // En la fila 5, dentro del alcance desde x = 2.5 + 2: 7 a lo ancho, 4 abajo y 2 de vuelta.
    expect(distanceToRange(enemyAt(0), { x: 2.5, y: 5.5, range: 2 })).toBeCloseTo(13);
  });

  it('si ya ha pasado o el camino no llega, es infinito', () => {
    expect(distanceToRange(enemyAt(12), tower)).toBe(Infinity);
    expect(distanceToRange(enemyAt(0), { x: 2.5, y: 3.5, range: 1 })).toBe(Infinity);
  });
});

describe('nextToArrive', () => {
  it('elige al que antes entra en el alcance, no al más cercano ni al que ya ha pasado', () => {
    const tower = { x: 2.5, y: 5.5, range: 2 };
    const near = enemyAt(3);
    const first = enemyAt(9);
    const passed = enemyAt(path.length);
    expect(nextToArrive([near, first], tower)).toBe(first);
    expect(nextToArrive([passed, near], { x: 4.5, y: 1.5, range: 2 })).toBe(near);
  });

  it('sin nadie que vaya a llegar, no hay a quién mirar', () => {
    expect(nextToArrive([], { x: 4.5, y: 1.5, range: 2 })).toBeNull();
    expect(nextToArrive([enemyAt(12)], { x: 4.5, y: 1.5, range: 2 })).toBeNull();
  });
});
