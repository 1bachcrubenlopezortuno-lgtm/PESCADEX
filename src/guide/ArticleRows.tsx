import { Link } from 'react-router-dom';
import { Icon } from '../ui/icons';
import type { Article } from './types';

export function ArticleRows({ articles }: { articles: Article[] }) {
  return (
    <ul className="rows">
      {articles.map((a) => (
        <li key={a.id}>
          <Link className="row-link" to={`/guia/${a.id}`}>
            <span><strong>{a.title}</strong><small>{a.summary}</small></span>
            <Icon name="siguiente" size={18} />
          </Link>
        </li>
      ))}
    </ul>
  );
}
