import { useState } from 'react';
import { useAuth } from '../auth/AuthProvider';
import { setReaction } from '../data/api';
import { REACTIONS, type Profile, type Reaction, type ReactionKind } from '../data/types';
import { ErrorText } from '../ui/basics';

export function ReactionBar({ catchId, reactions, profiles, onChange }: { catchId: string; reactions: Reaction[]; profiles: Profile[]; onChange(all: Reaction[]): void }) {
  const me = useAuth().profile!.id;
  const [error, setError] = useState(false);
  const here = reactions.filter((r) => r.catchId === catchId);
  const mine = here.find((r) => r.userId === me)?.kind;

  async function toggle(kind: ReactionKind) {
    const next = mine === kind ? null : kind;
    const others = reactions.filter((r) => !(r.catchId === catchId && r.userId === me));
    setError(false);
    onChange(next ? [...others, { catchId, userId: me, kind: next }] : others); // se ve al momento
    try {
      await setReaction(catchId, me, next);
    } catch {
      onChange(reactions);
      setError(true);
    }
  }

  return (
    <>
      <div className="reactions" role="group" aria-label="Reacciones">
        {(Object.keys(REACTIONS) as ReactionKind[]).map((k) => {
          const who = here.filter((r) => r.kind === k).map((r) => (r.userId === me ? 'tú' : (profiles.find((p) => p.id === r.userId)?.displayName ?? 'alguien')));
          return (
            <button key={k} type="button" className="chip" aria-pressed={mine === k} aria-label={`${REACTIONS[k].label}${who.length ? `: ${who.join(', ')}` : ''}`} title={who.join(', ')} onClick={() => void toggle(k)}>
              <span aria-hidden="true">{REACTIONS[k].emoji}</span>
              {who.length > 0 && <span aria-hidden="true">{who.length}</span>}
            </button>
          );
        })}
      </div>
      {error && <ErrorText>No se pudo guardar tu reacción. Revisa la conexión.</ErrorText>}
    </>
  );
}
