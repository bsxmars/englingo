import { expect, it } from 'vitest';
import { compiled } from '../test/course-fixture.ts';
import { allSolved, modules } from './levels.ts';
import { drawRound, practicePool } from './mix.ts';
import { exerciseCounts } from './stats.ts';

const lesson = compiled.lessons.get('m/l')!;
const gap = lesson.exercises[0]!;
const pool = practicePool(lesson.exercises);

it('leaves whole texts and writing tasks out of the mix', () => {
  expect(practicePool([{ ...gap, connected: true }])).toEqual([]);
  expect(pool.map((e) => e.id)).toEqual(['gap1:1', 'gap1:2', 'ord1:1']);
});

it('prioritises new mistakes, then past mistakes, and defers correct answers', () => {
  const saved = new Map([['gap1', { attempts: 1, best: 0, last: [false, false] }]]);
  const session = new Map([['ord1:1', false], ['gap1:2', true]]);
  expect(drawRound(pool, saved, session).map((e) => e.id)).toEqual(['ord1:1', 'gap1:1', 'gap1:2']);
});

it('mixes exercises without repeating a question or mutating the pool', () => {
  const many = practicePool(Array.from({ length: 7 }, (_, i) => ({ ...gap, id: String(i) })));
  const round = drawRound(many, new Map(), new Map());
  expect(round).toHaveLength(10);
  expect(new Set(round.map((e) => e.id)).size).toBe(10);
  expect(new Set(round.slice(0, 7).map((e) => e.source.id)).size).toBe(7);
  expect(many).toHaveLength(14);
  const next = drawRound(many, new Map(), new Map(round.map((e) => [e.id, true])));
  expect(next.slice(0, 4).every((e) => !round.includes(e))).toBe(true);
});

it('excludes optional exercises from completion and required totals', () => {
  const index = structuredClone(compiled.index);
  const meta = index.lessons['m/l']!;
  meta.exercises[1]!.optional = true;
  const solved = new Set(['gap1', 'w1']);
  expect(allSolved(meta, solved)).toBe(true);
  expect(allSolved(meta, new Set(['ord1']))).toBe(false);
  for (const ids of [solved, new Set([...solved, 'ord1'])]) {
    expect(exerciseCounts(index, 'b2', ids)).toEqual({ done: 2, total: 2 });
    expect(modules(index, new Set(), ids)[0]!.lessons[0]).toMatchObject({ solved: 2, exerciseTotal: 2 });
  }
});
