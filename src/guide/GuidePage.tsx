import { Link, useSearchParams } from 'react-router-dom';
import { useCatalog } from '../catalog/CatalogProvider';
import { BackLink, usePageTitle } from '../ui/basics';
import { Icon } from '../ui/icons';
import { ArticleRows } from './ArticleRows';
import { ARTICLES, SECTIONS } from './articles';
import { searchGuide } from './search';
import { PROTECTED_TIPS, SPECIES_TIPS } from './speciesTips';

export function GuidePage() {
  usePageTitle('Guía de pesca');
  const { species } = useCatalog();
  // La búsqueda va en la dirección: sigue puesta al volver de un artículo.
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const setQ = (value: string) => setParams(value ? { q: value } : {}, { replace: true });
  const searching = q.trim() !== '';
  const { articles, fish } = searchGuide(q, species);
  const count = articles.length + fish.length;

  return (
    <div>
      <BackLink to="/" />
      <h1>Guía de pesca</h1>
      <div className="search" role="search">
        <Icon name="buscar" size={20} />
        <input type="search" aria-label="Buscar en la guía" placeholder="Nudo, pez, cebo…" value={q} autoComplete="off" enterKeyHint="search" onChange={(e) => setQ(e.target.value)} />
      </div>
      <p className={searching ? 'hint' : 'sr-only'} role="status">{searching ? `${count} ${count === 1 ? 'resultado' : 'resultados'}` : ''}</p>

      {!searching && (
        <>
          <ul className="rows">
            {SECTIONS.map((s) => (
              <li key={s.id}>
                <Link className="row-link" to={`/guia/${s.id}`}>
                  <span><strong>{s.title}</strong><small>{s.summary}</small></span>
                  <span className="value muted"><span className="sr-only">Artículos: </span>{ARTICLES.filter((a) => a.section === s.id).length}</span>
                  <Icon name="siguiente" size={18} />
                </Link>
              </li>
            ))}
          </ul>
          <h2>¿Buscas un pez?</h2>
          <p>Escribe su nombre arriba o abre su ficha en la Pescadex. En «Cómo pescarlo» tienes dónde vive, cuándo buscarlo, el cebo y el montaje.</p>
        </>
      )}

      {fish.length > 0 && (
        <>
          <h2>Peces</h2>
          <ul className="rows">
            {fish.map((s) => (
              <li key={s.id}>
                <Link className="row-link" to={`/especie/${s.id}`}>
                  <span>
                    <strong>{s.commonName}</strong>
                    <small>{PROTECTED_TIPS[s.id] ? 'No se puede pescar' : (SPECIES_TIPS[s.id]?.bait ?? s.zones)}</small>
                  </span>
                  <Icon name="siguiente" size={18} />
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
      {articles.length > 0 && (
        <>
          <h2>Artículos</h2>
          <ArticleRows articles={articles} />
        </>
      )}
      {searching && count === 0 && (
        <div className="empty">
          <p>No hay nada en la guía con «{q.trim()}». Prueba con una sola palabra.</p>
          <button type="button" className="btn secondary" onClick={() => setQ('')}>Ver toda la guía</button>
        </div>
      )}
    </div>
  );
}
