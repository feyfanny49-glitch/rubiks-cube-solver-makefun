# Rubik's Cube solver — make.fun entry

An entry for make.fun's *Build the best Rubik's Cube solver* bounty. It reads one scrambled cube per instance
(`cube.txt`, 54 facelets in URFDLB order) and writes a solution in the half-turn metric (`solution.txt`).

## Method

Two-phase search (Kociemba): phase 1 reaches the subgroup `<U, D, R2, F2, L2, B2>` by iterative deepening on the
twist/flip/slice pruning tables, phase 2 finishes inside the moves the first phase left. The engine is a port of
the house baseline's tables and search (`baseline/two-phase`, MIT, from cubejs 1.3.2 — see `NOTICE`), extended
with:

- **A clock-free schedule.** Every limit is a node count, never the wall clock, so two executions of the same
  input produce byte-identical output (the kit's L1 regrade reproduces it).
- **Move-order diversification.** The search's first solution depends on the order it tries moves in, so the same
  cube is searched under several seeded move orders (and once more as its inverse cube, whose solution reversed and
  inverted solves the original).
- **Target-length ladder.** Short solutions are worth much more than long ones, so the budget is spent shortest
  target first (18 moves, then 19, 20, 21), and only the last resorts to an unbounded search.

Ten cubes cost about 13 s of the 60 s wall budget on this machine, which leaves room for a slower grader.

## Running it

```sh
MAKEFUN_INPUT_DIR=/input MAKEFUN_OUTPUT_DIR=/output node main.ts
```

Under the grader it is simply `node main.ts` with `/input` and `/output`.

## Files

- `main.ts` — entrypoint: the schedule, the inverse cube, the per-instance loop.
- `solver.mjs` — two-phase search over the tables, with `setMoveOrder`.
- `cube.mjs` — cubie model, facelet parsing, move names.
- `LICENSE` — MIT. `NOTICE` — attribution for the baseline-derived tables.
