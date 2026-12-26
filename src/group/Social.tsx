import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useAuth } from '../auth/AuthProvider';
import { addComment, deleteComment, listComments, listReactions } from '../data/api';
import type { Comment, Profile, Reaction } from '../data/types';
import { Avatar } from '../ui/Avatar';
import { ErrorText } from '../ui/basics';
import { timeAgo } from '../ui/format';
import { ReactionBar } from './ReactionBar';

/** Reacciones y comentarios de una captura. */
export function Social({ catchId, catchOwner, profiles }: { catchId: string; catchOwner: string; profiles: Profile[] }) {
  const me = useAuth().profile!.id;
  const [reactions, setReactions] = useState<Reaction[]>([]);
  const [comments, setComments] = useState<Comment[]>([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const nextId = useRef(crypto.randomUUID()); // fijo entre reintentos

  useEffect(() => {
    listReactions().then(setReactions).catch(() => {});
    listComments().then((all) => setComments(all.filter((c) => c.catchId === catchId))).catch(() => {});
  }, [catchId]);

  async function send(e: FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (!body || busy) return;
    setBusy(true);
    setError(null);
    const id = nextId.current;
    try {
      await addComment({ id, catchId, body });
      setComments((c) => [...c, { id, catchId, userId: me, body, createdAt: new Date().toISOString() }]);
      setText('');
      nextId.current = crypto.randomUUID();
    } catch {
      setError('No se pudo enviar. Tu comentario sigue escrito: inténtalo otra vez.');
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    setError(null);
    try {
      await deleteComment(id);
      setComments((c) => c.filter((x) => x.id !== id));
    } catch {
      setError('No se pudo borrar el comentario.');
    }
  }

  return (
    <section className="social" aria-label="Reacciones y comentarios">
      <ReactionBar catchId={catchId} reactions={reactions} profiles={profiles} onChange={setReactions} />
      {comments.length > 0 && (
        <ul className="comments">
          {comments.map((c) => {
            const p = profiles.find((x) => x.id === c.userId);
            return (
              <li key={c.id}>
                {p && <Avatar profile={p} size={36} decorative />}
                <div className="grow">
                  <p><strong>{c.userId === me ? 'Tú' : (p?.displayName ?? 'Alguien')}</strong> <span className="hint">{timeAgo(c.createdAt)}</span></p>
                  <p>{c.body}</p>
                </div>
                {(c.userId === me || catchOwner === me) && <button type="button" className="link-btn" aria-label={`Borrar el comentario «${c.body.slice(0, 40)}»`} onClick={() => void remove(c.id)}>Borrar</button>}
              </li>
            );
          })}
        </ul>
      )}
      <form className="comment-form" onSubmit={send}>
        <label className="field grow">
          <span className="sr-only">Escribe un comentario</span>
          <input value={text} maxLength={300} autoComplete="off" placeholder="Escribe un comentario" onChange={(e) => setText(e.target.value)} />
        </label>
        <button className="btn secondary" disabled={busy || !text.trim()}>{busy ? 'Enviando…' : 'Enviar'}</button>
      </form>
      {error && <ErrorText>{error}</ErrorText>}
    </section>
  );
}
