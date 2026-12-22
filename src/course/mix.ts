import type { Score } from './progress.ts';
import type { Exercise, Item } from './types.ts';

export interface PracticeItem {
  id: string;
  source: Exercise;
  item: Item;
}

export function practicePool(exercises: Exercise[]): PracticeItem[] {
  return exercises
    .filter((ex) => !ex.connected && ['choice', 'gap', 'order', 'error', 'transform'].includes(ex.type))
    .flatMap((source) => source.items.map((item) => ({ id: source.id + ':' + item.n, source, item })));
}

function takeRandom<T>(items: T[]): T {
  return items.splice(Math.floor(Math.random() * items.length), 1)[0]!;
}

// A session result overrides the saved attempt only while practising.
// Within each priority group, draw one item per exercise before taking seconds.
export function drawRound(pool: PracticeItem[], scores: Map<string, Score>, session: Map<string, boolean>) {
  const newErrors = new Map<string, PracticeItem[]>();
  const pastErrors = new Map<string, PracticeItem[]>();
  const unseen = new Map<string, PracticeItem[]>();
  const correct = new Map<string, PracticeItem[]>();
  for (const entry of pool) {
    const { id, source, item } = entry;
    const recent = session.get(id);
    const missed = scores.get(source.id)?.last[item.n - 1] === false;
    const group = recent === undefined ? (missed ? pastErrors : unseen) : (recent ? correct : newErrors);
    if (!group.has(source.id)) group.set(source.id, []);
    group.get(source.id)!.push(entry);
  }
  const round: PracticeItem[] = [];
  for (const group of [newErrors, pastErrors, unseen, correct]) {
    while (group.size) {
      const buckets = [...group.values()];
      while (buckets.length) {
        const bucket = takeRandom(buckets);
        const entry = takeRandom(bucket);
        round.push(entry);
        if (round.length === 10) return round;
        if (!bucket.length) group.delete(entry.source.id);
      }
    }
  }
  return round;
}
