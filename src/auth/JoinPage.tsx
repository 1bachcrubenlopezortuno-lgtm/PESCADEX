import { useState, type FormEvent } from 'react';
import { joinGroup } from '../data/api';
import { ErrorText, usePageTitle } from '../ui/basics';
import { useAuth } from './AuthProvider';

export function JoinPage() {
  const { refresh, signOut } = useAuth();
  usePageTitle('Únete al grupo');
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await joinGroup(code, name);
      await refresh();
    } catch (err) {
      setError(err instanceof Error && err.message === 'invalid_invite' ? 'Código de invitación incorrecto' : 'No se pudo completar. Inténtalo de nuevo.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="content auth-page">
      <img className="auth-logo" src="/icons/icon-192.png" alt="" />
      <h1>Únete al grupo</h1>
      <p className="muted">Pide el código de invitación a quien te pasó la app.</p>
      <form onSubmit={submit}>
        <label className="field">
          Tu nombre
          <input required maxLength={40} value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="field">
          Código de invitación
          <input required autoCapitalize="none" autoCorrect="off" spellCheck={false} autoComplete="off" value={code} onChange={(e) => setCode(e.target.value)} />
        </label>
        <button className="btn block" disabled={busy || !name.trim() || !code.trim()}>Unirme</button>
      </form>
      {error && <ErrorText>{error}</ErrorText>}
      <button className="btn secondary block" style={{ marginTop: 16 }} onClick={() => void signOut()}>Salir</button>
    </main>
  );
}
