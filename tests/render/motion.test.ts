import { expect, it } from 'vitest';
import { angleView, BLAST_TIME, blastFrame, flightOffset, recoilAt, shotFrame, turnToward, walkFrame } from '../../src/engine/render/motion';

it('el fotograma sale de lo andado y vuelve a empezar en cada zancada', () => {
  const at = (traveled: number) => walkFrame({ frames: 4, stride: 0.8 }, traveled);
  expect([0, 0.19, 0.21, 0.41, 0.61, 0.81].map(at)).toEqual([0, 0, 1, 2, 3, 0]);
  expect(walkFrame({}, 5)).toBe(0);
  expect(walkFrame({ frames: 2 }, 0.5)).toBe(1);
});

it('gira por el lado corto y no se pasa', () => {
  expect(turnToward(0, 1, 0.25)).toBeCloseTo(0.25);
  expect(turnToward(0, 0.1, 0.25)).toBeCloseTo(0.1);
  expect(turnToward(0, -1, 0.25)).toBeCloseTo(-0.25);
  // De 170° a -170° hay 20°, no 340°.
  const degrees = Math.PI / 180;
  expect(turnToward(170 * degrees, -170 * degrees, 5 * degrees)).toBeCloseTo(175 * degrees);
  expect(Math.cos(turnToward(170 * degrees, -170 * degrees, 1))).toBeCloseTo(Math.cos(170 * degrees));
});

it('el retroceso empieza al disparar y se acaba solo', () => {
  expect(recoilAt(0)).toBe(1);
  expect(recoilAt(0.1)).toBeGreaterThan(0);
  expect(recoilAt(0.1)).toBeLessThan(1);
  expect(recoilAt(1)).toBe(0);
  expect(recoilAt(undefined)).toBe(0);
});

it('con 5 ángulos dibujados hay 8 direcciones: de arriba a abajo por la derecha, y las de la izquierda en espejo', () => {
  const at = (degrees: number) => {
    const { row, mirror } = angleView(5, (degrees * Math.PI) / 180);
    return `${row}${mirror ? ' espejo' : ''}`;
  };
  expect([-90, -45, 0, 45, 90].map(at)).toEqual(['0', '1', '2', '3', '4']);
  expect([135, 180, -180, -135].map(at)).toEqual(['3 espejo', '2 espejo', '2 espejo', '1 espejo']);
  // Cada dibujo vale hasta la mitad del siguiente. De frente y de espaldas nunca van en espejo.
  expect([22, 23, -100, 100, 80, 270].map(at)).toEqual(['2', '3', '0', '4', '4', '0']);
  expect(angleView(3, Math.PI)).toEqual({ row: 1, mirror: true });
});

it('el disparo pasa por sus fotogramas y vuelve al de reposo', () => {
  const at = (since: number | undefined, cooldown = 2) => shotFrame({ shot: [0.2, 1] }, since, cooldown);
  expect([undefined, 0, 0.19, 0.2, 0.99, 1, 5].map((since) => at(since))).toEqual([0, 1, 1, 2, 2, 0, 0]);
  // Si la torre dispara más deprisa, la animación se acelera para llegar cargada.
  expect([0.09, 0.11, 0.49, 0.51].map((since) => at(since, 0.5))).toEqual([1, 2, 2, 0]);
  expect(shotFrame({}, 0, 1)).toBe(0);
});

it('un proyectil sale de la boca del arma y acaba en el cuerpo del objetivo', () => {
  const muzzle = { height: 1, reach: 0.4 };
  const right = { x: 1, y: 0 };
  const start = flightOffset(muzzle, right, 0);
  expect(start.x).toBeCloseTo(0.4);
  expect(start.y).toBeCloseTo(-1);
  const end = flightOffset(muzzle, right, 1);
  expect(end.x).toBeCloseTo(0);
  expect(end.y).toBeLessThan(0);
  expect(end.y).toBeGreaterThan(-0.6);
  // Por el camino baja en línea recta, y pasarse no lo lleva más allá.
  expect(flightOffset(muzzle, right, 0.5).y).toBeCloseTo((start.y + end.y) / 2);
  expect(flightOffset(muzzle, right, 1.3)).toEqual(end);
  // Hacia arriba o hacia abajo, la boca se aleja menos: el arma se ve en tres cuartos.
  expect(flightOffset(muzzle, { x: 0, y: -1 }, 0).y).toBeGreaterThan(-1.4);
  expect(flightOffset(muzzle, { x: 0, y: -1 }, 0).y).toBeLessThan(-1.1);
});

it('una explosión recorre sus fotogramas y desaparece', () => {
  const at = (part: number) => blastFrame({ frames: 4 }, BLAST_TIME * part);
  expect([0, 0.24, 0.26, 0.51, 0.99].map(at)).toEqual([0, 0, 1, 2, 3]);
  expect(at(1)).toBeNull();
  expect(blastFrame({}, 0)).toBe(0);
});
