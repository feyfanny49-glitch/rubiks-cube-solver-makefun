// Rubik's Cube solver entry: two-phase (Kociemba) search, diversified over move orders, target lengths and the
// inverse cube, keeping the shortest solution found. Every decision is by node count, never by the clock, so two
// executions answer identically.
//
// Reads /input/<id>/cube.txt (54-letter facelet string, Kociemba order) and writes /output/<id>/solution.txt.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve, setMoveOrder } from './solver.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Deterministic move orders: the search's first solution depends on the order it tries moves in, so trying several
// orders (and the inverse cube) is a cheap way to see more of the tree. Seeded once, identical on every run.
const PERMS: number[][] = (() => {
  let s = 0x9e3779b9;
  const rnd = () => { s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff; return s / 0x7fffffff; };
  const out: number[][] = [[...Array(18).keys()]];
  for (let p = 1; p < 12; p++) {
    const a = [...Array(18).keys()];
    for (let i = 17; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
    out.push(a);
  }
  return out;
})();

/** The inverse cube: solving it solves this one, in reversed and inverted moves. */
function invert(c: Cube): Cube {
  const o = new Cube();
  for (let i = 0; i < 8; i++) { o.cp[c.cp[i]] = i; o.co[c.cp[i]] = (3 - c.co[i]) % 3; }
  for (let i = 0; i < 12; i++) { o.ep[c.ep[i]] = i; o.eo[c.ep[i]] = (2 - c.eo[i]) % 2; }
  return o;
}
const invMove = (m: number) => (((m / 3) | 0) * 3) + [2, 1, 0][m % 3];

// Target length, how many move orders to try, and the node cap per attempt. Short targets are the ones worth money
// (score grows quadratically with par/length), so they get the first — and most — of the budget.
const SCHEDULE: [number, number, number][] = [[18, 4, 600_000], [19, 6, 900_000], [20, 6, 900_000], [21, 4, 900_000]];

initTables();

for (const id of readdirSync(I).sort()) {
  const cube = Cube.fromFacelets(readFileSync(join(I, id, 'cube.txt'), 'utf8').trim());
  if (cube === null) throw new Error(`${id}/cube.txt names no cube`);
  const inv = invert(cube);
  let best: number[] | null = null;
  outer: for (const [target, tries, cap] of SCHEDULE) {
    for (let k = 0; k < tries; k++) {
      setMoveOrder(PERMS[k]);
      const r = solve(cube, { maxLength: target, nodes: cap, first: true });
      if (r.moves && r.moves.length <= target) { best = r.moves; break outer; }
      if (k % 2 === 1) {
        const q = solve(inv, { maxLength: target, nodes: cap, first: true });
        if (q.moves && q.moves.length <= target) { best = q.moves.map(invMove).reverse(); break outer; }
      }
    }
  }
  if (best === null) {
    setMoveOrder(PERMS[0]);
    best = solve(cube, { maxLength: 22, nodes: 4_000_000, first: false }).moves;
  }
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), (best ?? []).map(moveName).join(' ') + '\n');
}
