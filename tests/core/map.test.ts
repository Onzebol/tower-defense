import { describe, expect, it } from 'vitest';
import { GameMap, positionOn, type PathData } from '../../src/engine/core/map';
import type { Cell, MapDef } from '../../src/engine/core/types';

const mapWith = (def: Partial<MapDef> = {}) =>
  new GameMap({ cols: 5, rows: 4, paths: { camino: [[0, 0], [4, 0]] }, ...def });

const pathOf = (...cells: Cell[]): PathData => mapWith({ paths: { camino: cells } }).defaultPath;

/** Casillas que pisa algún camino, como «columna,fila». */
function pathCells(map: GameMap): string[] {
  const found: string[] = [];
  for (let row = 0; row < map.rows; row++) {
    for (let col = 0; col < map.cols; col++) if (map.cell(col, row)?.path) found.push(`${col},${row}`);
  }
  return found;
}

describe('casillas', () => {
  it('sin layout son todas terreno ground edificable', () => {
    const map = mapWith();
    for (let row = 1; row < 4; row++) {
      for (let col = 0; col < 5; col++) {
        expect(map.cell(col, row)).toEqual({ terrain: 'ground', buildable: true, path: false });
      }
    }
  });

  it('la leyenda marca adornos y casillas no edificables', () => {
    const map = mapWith({
      layout: ['.....', 'Tx.s.', '.....', '.....'],
      legend: {
        T: { terrain: 'ground', prop: 'arbol' },
        x: { terrain: 'agua', buildable: false },
        s: { terrain: 'ground', prop: 'solar', buildable: true },
      },
    });
    expect(map.cell(0, 1)).toEqual({ terrain: 'ground', prop: 'arbol', buildable: false, path: false });
    expect(map.cell(1, 1)).toEqual({ terrain: 'agua', buildable: false, path: false });
    expect(map.cell(2, 1)).toEqual({ terrain: 'ground', buildable: true, path: false });
    // Un adorno se puede declarar edificable a propósito.
    expect(map.cell(3, 1)?.buildable).toBe(true);
  });

  it('la leyenda puede cambiar el significado del punto', () => {
    const map = mapWith({
      layout: ['.....', '.....', '.....', '.....'],
      legend: { '.': { terrain: 'arena' } },
    });
    expect(map.cell(2, 2)).toEqual({ terrain: 'arena', buildable: true, path: false });
  });

  it('las que pisa un camino no son edificables, también en vertical y hacia atrás', () => {
    const map = mapWith({ paths: { camino: [[3, 0], [3, 2], [1, 2]] } });
    expect(pathCells(map)).toEqual(['3,0', '3,1', '1,2', '2,2', '3,2']);
    expect(map.cell(3, 1)?.buildable).toBe(false);
    expect(map.cell(2, 1)?.buildable).toBe(true);
  });

  it('un camino puede empezar fuera del mapa', () => {
    const map = mapWith({ paths: { camino: [[-2, 1], [1, 1]] } });
    expect(pathCells(map)).toEqual(['0,1', '1,1']);
    expect(map.cell(-1, 1)).toBeUndefined();
    expect(map.cell(5, 0)).toBeUndefined();
    expect(map.cell(0, 4)).toBeUndefined();
  });

  it('dos caminos que comparten el tramo final marcan las mismas casillas', () => {
    const map = mapWith({ paths: { a: [[0, 0], [2, 0], [2, 3]], b: [[4, 0], [2, 0], [2, 3]] } });
    expect(pathCells(map)).toEqual(['0,0', '1,0', '2,0', '3,0', '4,0', '2,1', '2,2', '2,3']);
    expect([...map.paths.keys()]).toEqual(['a', 'b']);
    expect(map.defaultPath).toBe(map.paths.get('a'));
  });
});

describe('positionOn', () => {
  // 3 casillas a la derecha, 2 hacia abajo y 1 a la izquierda.
  const path = pathOf([0, 0], [3, 0], [3, 2], [2, 2]);

  it('a distancia 0 da el centro de la primera casilla', () => {
    expect(positionOn(path, 0)).toMatchObject({ x: 0.5, y: 0.5, dirX: 1, dirY: 0 });
  });

  it('a mitad del primer tramo da el punto intermedio y su dirección', () => {
    expect(positionOn(path, 1.5)).toMatchObject({ x: 2, y: 0.5, dirX: 1, dirY: 0 });
  });

  it('justo después de una esquina da la dirección nueva', () => {
    expect(positionOn(path, 3.25)).toMatchObject({ x: 3.5, y: 0.75, dirX: 0, dirY: 1 });
    expect(positionOn(path, 5.5)).toMatchObject({ x: 3, y: 2.5, dirX: -1, dirY: 0 });
  });

  it('más allá de la longitud se queda en la meta; antes de 0, en la entrada', () => {
    expect(positionOn(path, 100)).toMatchObject({ x: 2.5, y: 2.5, dirX: -1, dirY: 0 });
    expect(positionOn(path, -1)).toMatchObject({ x: 0.5, y: 0.5, dirX: 1, dirY: 0 });
  });

  it('la longitud total es la suma de los tramos', () => {
    expect(path.length).toBe(6);
  });

  it('la pista del tramo anterior no cambia el resultado, aunque sea mala', () => {
    for (let distance = 0; distance <= 6; distance += 0.25) {
      const expected = positionOn(path, distance);
      for (const hint of [-1, 0, 1, 2, 99]) expect(positionOn(path, distance, hint)).toEqual(expected);
    }
  });

  it('con la pista no recorre el camino entero', () => {
    const cells: Cell[] = Array.from({ length: 1000 }, (_, i) => [Math.ceil(i / 2), Math.floor(i / 2)]);
    const long = pathOf(...cells);
    let reads = 0;
    const cumulative = new Proxy(long.cumulative, {
      get(target, key, receiver) {
        reads++;
        return Reflect.get(target, key, receiver);
      },
    });
    const position = positionOn({ ...long, cumulative }, 900.5, 899);
    expect(position.segment).toBe(900);
    expect(reads).toBeLessThan(20);
  });
});
