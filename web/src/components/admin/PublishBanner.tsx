import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { Raffle } from '../../lib/types';
import { errorMessage, setPublication } from '../../lib/api';
import { ask } from '../../lib/dialog';
import { Alert, Button } from '../ui';

/** Estado de publicación siempre a la vista, con el botón para publicar justo ahí. */
export default function PublishBanner({ raffle, onChanged, goShare }: { raffle: Raffle; onChanged: () => void; goShare: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const open = raffle.status === 'draft' || raffle.status === 'closed';
  const run = async (visibility: 'public' | 'private', question: string) => {
    if (!await ask(question, { ok: 'Publicar' })) return;
    setBusy(true); setError(null);
    try { await setPublication(raffle.id, true, visibility); onChanged(); } catch (e) { setError(errorMessage(e)); } finally { setBusy(false); }
  };
  const link = `/s/${raffle.id}${raffle.visibility === 'private' ? `?t=${raffle.access_token}` : ''}`;

  if (!raffle.is_published) {
    return (
      <div className="rounded-2xl border-2 border-amber-500 bg-amber-950/60 p-4 space-y-2">
        <p className="font-display text-2xl text-amber-200">🚫 Sin publicar: nadie lo ve todavía</p>
        <p className="text-sm text-white/75">Mientras no lo publiques, solo lo ves tú. Cuando lo publiques saldrá en la portada y se podrá compartir el enlace.</p>
        {open && <Button variant="gold" big className="w-full" disabled={busy}
          onClick={() => run('public', 'Se publicará con acceso público y saldrá en la portada. Con acceso público ya no podrás cambiar la fecha ni la hora del sorteo. ¿Publicar ahora?')}>🚀 Publicar ahora</Button>}
        {error && <Alert>{error}</Alert>}
      </div>);
  }
  if (raffle.visibility !== 'public') {
    return (
      <div className="rounded-2xl border-2 border-sky-500 bg-sky-950/50 p-4 space-y-2">
        <p className="font-display text-2xl text-sky-200">🔒 Publicado solo con enlace secreto</p>
        <p className="text-sm text-white/75">Solo lo ve quien tenga el enlace. <b>No sale en la portada.</b></p>
        <div className="flex flex-wrap gap-2">
          {open && <Button variant="gold" disabled={busy}
            onClick={() => run('public', 'Pasará a ser público y saldrá en la portada. Ya no podrás cambiar la fecha ni la hora del sorteo. ¿Seguir?')}>🌍 Hacerlo público</Button>}
          <Button variant="ghost" onClick={goShare}>Compartir el enlace</Button>
        </div>
        {error && <Alert>{error}</Alert>}
      </div>);
  }
  return (
    <div className="rounded-2xl border-2 border-emerald-600 bg-emerald-950/50 p-3 flex flex-wrap items-center justify-between gap-2">
      <p className="font-semibold text-emerald-200">✅ Publicado: lo ve todo el mundo en la portada</p>
      <div className="flex gap-2">
        <Link to={link} className="rounded-xl px-3 py-2 bg-white/10 text-sm">👁 Verlo como el público</Link>
        <Button variant="ghost" onClick={goShare}>🔗 Compartir</Button>
      </div>
    </div>);
}
