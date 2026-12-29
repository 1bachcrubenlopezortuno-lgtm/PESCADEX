import { SPECIES } from '../catalog/catalog';
import { ARTICLES, ARTICLE_BY_ID, SECTIONS } from './articles';
import { KNOT_ART } from './KnotArt';
import { PROTECTED_TIPS, SPECIES_TIPS } from './speciesTips';

describe('contenido de la guía', () => {
  test('ids únicos, también frente a las secciones, y ninguna sección vacía', () => {
    const ids = [...ARTICLES.map((a) => a.id), ...SECTIONS.map((s) => s.id)];
    expect(new Set(ids).size).toBe(ids.length);
    for (const s of SECTIONS) expect(ARTICLES.some((a) => a.section === s.id), s.id).toBe(true);
  });

  test('cada artículo enseña algo y sus relacionados existen', () => {
    for (const a of ARTICLES) {
      expect(Boolean(a.blocks?.length || a.steps?.length || a.rig?.length), a.id).toBe(true);
      for (const r of a.related ?? []) {
        expect(ARTICLE_BY_ID[r], `${a.id} → ${r}`).toBeDefined();
        expect(r, a.id).not.toBe(a.id);
      }
      for (const l of a.links ?? []) expect(l.url, a.id).toMatch(/^https:\/\//);
    }
  });

  test('cada nudo tiene un dibujo por paso', () => {
    const knots = ARTICLES.filter((a) => a.section === 'nudos');
    expect(knots).toHaveLength(8);
    for (const k of knots) expect(KNOT_ART[k.id]?.length, k.id).toBe(k.steps!.length);
  });

  test('cada montaje lleva su dibujo de piezas', () => {
    for (const a of ARTICLES.filter((x) => x.section === 'montajes')) expect(a.rig?.length, a.id).toBeGreaterThan(1);
  });

  test('todas las especies del catálogo están cubiertas, y ninguna de más', () => {
    expect([...Object.keys(SPECIES_TIPS), ...Object.keys(PROTECTED_TIPS)].sort()).toEqual(SPECIES.map((s) => s.id).sort());
  });

  test('no se enseña a pescar lo que está prohibido', () => {
    for (const s of SPECIES.filter((x) => x.legal === 'protegida')) expect(PROTECTED_TIPS[s.id], s.id).toBeDefined();
    for (const id of ['siluro', 'lucioperca', 'alburno', 'pez-gato', 'pez-sol', 'gambusia']) expect(PROTECTED_TIPS[id]?.action, id).toBe('No lo sueltes');
    expect(PROTECTED_TIPS.gobio).toBeDefined();
  });

  test('montaje, técnica y aviso de cada pez apuntan a la sección correcta', () => {
    for (const [id, t] of Object.entries(SPECIES_TIPS)) {
      expect(ARTICLE_BY_ID[t.rig]?.section, `${id} ${t.rig}`).toBe('montajes');
      expect(ARTICLE_BY_ID[t.tech]?.section, `${id} ${t.tech}`).toBe('tecnicas');
      if (t.care) expect(ARTICLE_BY_ID[t.care]?.section, `${id} ${t.care}`).toBe('seguridad');
    }
  });

  test('las especies reguladas remiten a la normativa', () => {
    for (const s of SPECIES.filter((x) => x.legal === 'regulada' && SPECIES_TIPS[x.id])) expect(['licencias', 'invasoras', 'peces-que-pican'], s.id).toContain(SPECIES_TIPS[s.id].care);
  });
});
