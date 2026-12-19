import type { Story } from './stories';

// Finds related stories by the words they share, weighted so rare words (a product, a law,
// a platform) count more than common ones. Older stories stay linked: each one is suggested
// on at least MIN_INBOUND other pages.
const COUNT = 6;
const MIN_INBOUND = 3;
const STOP = new Set('about after again also because been before being below between both could does down each every from have here into its just like more most much only other over said same says should some such than that their them then there these they this those through under until very were what when where which while will with would your youre google marketing business businesses site sites people week year news reported report reports'.split(' '));

const words = (s: Story) => {
  const d = s.data;
  const tokens = (t: string) => t.toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').split(' ').filter((w) => w.length > 2 && !STOP.has(w));
  return new Set([...tokens(d.headline), ...tokens(d.dek), ...tokens(d.why ?? '')]);
};

let cache: Map<string, Story[]> | undefined;

export function relatedStories(all: Story[]): Map<string, Story[]> {
  if (cache) return cache;
  const docs = all.map((s) => ({ s, w: words(s), h: new Set([...words(s)].filter((x) => s.data.headline.toLowerCase().includes(x))) }));
  const df = new Map<string, number>();
  for (const { w } of docs) for (const x of w) df.set(x, (df.get(x) ?? 0) + 1);
  const idf = (x: string) => Math.log(docs.length / df.get(x)!);
  const norm = docs.map(({ w }) => Math.sqrt([...w].reduce((t, x) => t + idf(x) ** 2, 0)) || 1);
  const score = docs.map((a, i) =>
    docs.map((b, j) => {
      if (i === j) return -1;
      let t = 0;
      for (const x of a.w) if (b.w.has(x)) t += idf(x) ** 2 * (a.h.has(x) && b.h.has(x) ? 2 : 1);
      return t / (norm[i] * norm[j]) + (a.s.data.topic === b.s.data.topic ? 0.06 : 0);
    })
  );
  const picks = docs.map((_, i) => docs.map((_, j) => j).filter((j) => j !== i).sort((x, y) => score[i][y] - score[i][x]).slice(0, COUNT));
  const inbound = docs.map((_, j) => picks.filter((p) => p.includes(j)).length);
  for (let j = 0; j < docs.length; j++) {
    const hosts = docs.map((_, i) => i).filter((i) => i !== j && !picks[i].includes(j)).sort((x, y) => score[y][j] - score[x][j]);
    for (const i of hosts) {
      if (inbound[j] >= MIN_INBOUND) break;
      const last = picks[i][COUNT - 1];
      if (inbound[last] <= MIN_INBOUND) continue;
      picks[i][COUNT - 1] = j;
      inbound[last]--;
      inbound[j]++;
    }
  }
  cache = new Map(docs.map(({ s }, i) => [s.id, picks[i].map((j) => docs[j].s)]));
  return cache;
}
