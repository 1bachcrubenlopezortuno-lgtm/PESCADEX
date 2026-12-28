import { normalizeName } from '../catalog/catalog';
import type { Species } from '../catalog/types';
import { ARTICLES, SECTIONS } from './articles';
import { SPECIES_TIPS } from './speciesTips';
import type { Article } from './types';

const SECTION_TITLE = Object.fromEntries(SECTIONS.map((s) => [s.id, s.title]));
const flat = (...parts: (string | undefined)[]) => normalizeName(parts.filter(Boolean).join(' '));

// Se calcula una vez: el contenido no cambia mientras la app está abierta.
const INDEX = ARTICLES.map((a) => ({
  a,
  title: flat(a.title),
  head: flat(a.summary, a.keywords, SECTION_TITLE[a.section]),
  body: flat(...(a.blocks ?? []).flatMap((b) => [b.title, b.text, ...(b.items ?? [])]), ...(a.steps ?? []), ...(a.rig ?? []).map((r) => r.label)),
}));

/** Artículos y peces que contienen todas las palabras. Lo más parecido, primero. */
export function searchGuide(q: string, species: Species[]): { articles: Article[]; fish: Species[] } {
  const words = normalizeName(q).split(' ').filter(Boolean);
  if (!words.length) return { articles: [], fish: [] };
  const has = (text: string) => words.every((w) => text.includes(w));
  const rank = (e: (typeof INDEX)[number]) => (has(e.title) ? 0 : has(`${e.title} ${e.head}`) ? 1 : has(`${e.title} ${e.head} ${e.body}`) ? 2 : 3);
  const articles = INDEX.map((e) => ({ a: e.a, r: rank(e) })).filter((e) => e.r < 3).sort((x, y) => x.r - y.r).map((e) => e.a);
  const byName = species.filter((s) => has(flat(s.commonName, s.scientificName)));
  const byBait = species.filter((s) => !byName.includes(s) && SPECIES_TIPS[s.id] && has(flat(SPECIES_TIPS[s.id].bait)));
  return { articles, fish: [...byName, ...byBait] };
}
