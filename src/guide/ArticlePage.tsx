import { Link, useParams } from 'react-router-dom';
import { BackLink, usePageTitle } from '../ui/basics';
import { ArticleRows } from './ArticleRows';
import { ARTICLES, ARTICLE_BY_ID, SECTIONS } from './articles';
import { KNOT_ART } from './KnotArt';
import { RigArt } from './RigArt';

/** `/guia/:id` vale para una sección (la lista) o para un artículo. */
export function ArticlePage() {
  const { id = '' } = useParams();
  const section = SECTIONS.find((s) => s.id === id);
  const article = ARTICLES.find((a) => a.id === id);
  usePageTitle(section?.title ?? article?.title ?? 'Guía de pesca');

  if (section)
    return (
      <div>
        <BackLink to="/guia" />
        <h1>{section.title}</h1>
        <p className="lead">{section.summary}</p>
        <ArticleRows articles={ARTICLES.filter((a) => a.section === id)} />
      </div>
    );
  if (!article)
    return (
      <div>
        <h1>Esto no está en la guía</h1>
        <Link className="btn" to="/guia">Ir a la guía</Link>
      </div>
    );

  const art = KNOT_ART[article.id];
  return (
    <div className="article">
      <BackLink to={`/guia/${article.section}`} />
      <h1>{article.title}</h1>
      <p className="lead">{article.summary}</p>

      {article.steps && (
        <>
          <h2>Paso a paso</h2>
          {art && <p className="hint">En los dibujos, el cabo con el que trabajas va en coral.</p>}
          <ol className="steps">
            {article.steps.map((text, i) => (
              <li key={i}>
                {art?.[i]}
                <p><strong>{`${i + 1}. `}</strong>{text}</p>
              </li>
            ))}
          </ol>
        </>
      )}
      {article.rig && (
        <>
          <h2>El montaje, de arriba abajo</h2>
          <RigArt rig={article.rig} />
        </>
      )}
      {article.blocks?.map((b, i) => (
        <section key={i} className="article-block">
          {b.title && <h2>{b.title}</h2>}
          {b.text && <p>{b.text}</p>}
          {b.items && <ul className="bullets">{b.items.map((t) => <li key={t}>{t}</li>)}</ul>}
        </section>
      ))}
      {article.links && (
        <>
          <h2>Fuentes oficiales</h2>
          <ul className="bullets">
            {article.links.map((l) => <li key={l.url}><a className="inline-link" href={l.url} target="_blank" rel="noreferrer">{l.label}</a></li>)}
          </ul>
        </>
      )}
      {article.related && (
        <>
          <h2>Relacionado</h2>
          <ArticleRows articles={article.related.map((r) => ARTICLE_BY_ID[r])} />
        </>
      )}
    </div>
  );
}
