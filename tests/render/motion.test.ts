import { expect, it } from 'vitest';
import { recoilAt, turnToward, walkFrame } from '../../src/engine/render/motion';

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
