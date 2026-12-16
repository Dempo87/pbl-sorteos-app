import { ask } from '../../lib/dialog';
import { hasUnsaved, saveAllDirty } from '../../lib/useUnsaved';
import { useState } from 'react';
import type { Raffle } from '../../lib/types';
import { errorMessage, participantStats, setPublication } from '../../lib/api';
import { Alert, Button, Card, Field, Input, Select, copyText } from '../ui';
import ViewerStats from './ViewerStats';
import TrustCard from './TrustCard';
import SealCard from './SealCard';

export default function ShareTab({ raffle, onChanged }: { raffle: Raffle; onChanged: () => void }) {
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const link = `${location.origin}/s/${raffle.id}${raffle.visibility === 'private' ? `?t=${raffle.access_token}` : ''}`;

  const update = async (published: boolean, visibility: 'public' | 'private') => {
    if (published && !raffle.is_published && hasUnsaved()) {
      if (!await ask('Tienes cambios sin guardar en otras pestañas. Antes de publicar se guardan.', { ok: 'Guardar y publicar', cancel: 'Cancelar' })) return;
      try { await saveAllDirty(); } catch (e) { setError(errorMessage(e)); return; }
    }
    const goingPublic = published && visibility === 'public' && !(raffle.is_published && raffle.visibility === 'public');
    if (published && !raffle.is_published && raffle.pool_mode === 'sold_only' && !raffle.sales_enabled) {
      // Venta en papel: basta con tener números cargados. Solo se avisa si no hay ninguno.
      const n = await participantStats(raffle.id).then((x) => x.sold).catch(() => 0);
      if (n === 0 && !await ask('Este sorteo es de venta en papel y aún no has cargado ningún número vendido (pestaña «Números»): si a la hora del sorteo no hay números, se cerrará sin participantes.\n\n¿Publicar igualmente?')) return;
    }
    if (goingPublic && !await ask('Con acceso público ya no podrás cambiar la fecha ni la hora del sorteo. ¿Seguir?')) return;
    try { await setPublication(raffle.id, published, visibility); onChanged(); } catch (e) { setError(errorMessage(e)); }
  };

  return (
    <div className="space-y-4">
      {raffle.is_published && <ViewerStats raffleId={raffle.id} />}
      <TrustCard raffle={raffle} />
      {raffle.is_published && <SealCard raffle={raffle} />}
      <Card className="space-y-3">
        <h2 className="font-display text-2xl">Pantalla del sorteo</h2>
        <label className="flex items-center justify-between gap-3">
          <span>Página publicada</span>
          <input type="checkbox" className="h-6 w-6" checked={raffle.is_published}
            onChange={(e) => update(e.target.checked, raffle.visibility)} />
        </label>
        <Field label="Acceso">
          <Select value={raffle.visibility} onChange={(e) => update(raffle.is_published, e.target.value as 'public' | 'private')}>
            <option value="private">Privado: el enlace lleva una clave secreta</option>
            <option value="public">Público: basta con el enlace corto</option>
          </Select>
        </Field>
        {!raffle.is_published && <Alert kind="warn">La página no está publicada: el público aún no puede verla.</Alert>}
        <Field label="Enlace para compartir">
          <Input readOnly value={link} onFocus={(e) => e.target.select()} />
        </Field>
        <div className="flex flex-wrap gap-2">
          <Button variant="gold" onClick={async () => { await copyText(link); setCopied(true); setTimeout(() => setCopied(false), 2000); }}>
            {copied ? '✔ Copiado' : 'Copiar enlace'}
          </Button>
          <Button variant="ghost" onClick={() => {
            if (navigator.share) void navigator.share({ title: raffle.name, url: link });
            else void copyText(link);
          }}>Compartir…</Button>
          <a href={link} target="_blank" rel="noreferrer" className="rounded-xl px-4 py-2.5 bg-white/5 border border-borde font-semibold">Abrir ↗</a>
        </div>
        <p className="text-xs text-white/50">
          {raffle.visibility === 'private'
            ? 'Solo entra quien tenga el enlace completo (con la clave). Si alguien lo reenvía, quien lo reciba también podrá verlo.'
            : 'Cualquiera que conozca la dirección del sorteo puede verlo. Útil para publicarlo en redes.'}
        </p>
        {error && <Alert>{error}</Alert>}
      </Card>
    </div>
  );
}
