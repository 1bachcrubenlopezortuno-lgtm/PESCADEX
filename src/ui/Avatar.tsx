import { useState } from 'react';
import type { Profile } from '../data/types';

/** Foto de perfil, o la inicial si no tiene (o si la foto ya no existe). */
export function Avatar({ profile, size = 64, className = '', decorative = false }: { profile: Pick<Profile, 'displayName' | 'avatarUrl'>; size?: number; className?: string; decorative?: boolean }) {
  const [broken, setBroken] = useState<string | null>(null);
  const initial = profile.displayName.trim().charAt(0).toUpperCase();
  return (
    <div className={`avatar ${className}`} style={{ width: size, height: size, fontSize: size * 0.4 }}>
      {profile.avatarUrl && broken !== profile.avatarUrl ? (
        <img src={profile.avatarUrl} alt={decorative ? '' : `Foto de ${profile.displayName}`} onError={() => setBroken(profile.avatarUrl ?? null)} />
      ) : (
        <span aria-hidden="true">{initial}</span>
      )}
    </div>
  );
}
