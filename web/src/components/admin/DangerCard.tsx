import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ask } from '../../lib/dialog';
import { archiveRaffle, deleteRaffle, errorMessage } from '../../lib/api';
import { ownerDeleteRaffle, useIsOwner } from '../../lib/ownerDelete';
import { APP_NAME } from '../../lib/brand';
import type { Raffle } from '../../lib/types';
import { Alert, Button, Card } from '../ui';

/** Eliminar o archivar. Va fuera del bloque que se desactiva al pasar la fecha, para que los botones siempre respondan. */
export default function DangerCard({ raffle, onChanged }: { raffle: Raffle; onChanged: () => void }) {
  const nav = useNavigate();
  const owner = useIsOwner();
  const [msg, setMsg] = useState<string | null>(null);
  const run = async (fn: () => Promise<void>) => { setMsg(null); try { await fn(); } catch (err) { setMsg(errorMessage(err)); } };
  const open = raffle.status === 'draft' || raffle.status === 'closed';
  return (
    <Card className="space-y-3 border-red-900/60">
      <h2 className="font-display text-xl">Eliminar o archivar</h2>
      {open && (
        <>
          <p className="text-sm text-white/60">El sorteo aún no se ha realizado: puedes eliminarlo.</p>
          <Button type="button" variant="danger" onClick={() => run(async () => {
            if (!await ask(`¿Eliminar «${raffle.name}»? Desaparecerá de tu lista y su enlace dejará de funcionar.`, { ok: 'Eliminar', danger: true })) return;
            await deleteRaffle(raffle.id); nav('/panel');
          })}>Eliminar sorteo</Button>
        </>
      )}
      {raffle.status === 'drawn' && (
        <>
          <p className="text-sm text-white/60">
            Un sorteo realizado no se puede eliminar, para que los resultados sigan pudiendo comprobarse (solo el administrador de {APP_NAME} puede retirarlo si incumple las normas).
            Cuando termine, puedes archivarlo para que no salga en tu lista principal.
          </p>
          <Button type="button" variant="ghost" onClick={() => run(async () => { await archiveRaffle(raffle.id, true); onChanged(); })}>Archivar</Button>
        </>
      )}
      {raffle.status === 'archived' && raffle.ended_reason && (
        <p className="text-sm text-white/60">
          {raffle.ended_reason === 'no_participants' ? 'Este sorteo llegó a su hora sin participantes y se cerró solo.'
            : raffle.ended_reason === 'not_held' ? 'Este sorteo venció sin realizarse y se cerró.'
            : 'Este sorteo fue retirado por moderación.'}
          {' '}Los sorteos finalizados solo los puede eliminar el administrador de {APP_NAME}.
        </p>
      )}
      {raffle.status === 'archived' && !raffle.ended_reason && (
        <Button type="button" variant="ghost" onClick={() => run(async () => { await archiveRaffle(raffle.id, false); onChanged(); })}>Sacar del archivo</Button>
      )}
      {owner && !open && (
        <div className="border-t border-white/10 pt-3 space-y-2">
          <p className="text-xs text-amber-300">🛠 Desarrollador: puedes borrarlo aunque ya esté realizado.</p>
          <Button type="button" variant="danger" onClick={() => run(async () => { if (await ownerDeleteRaffle(raffle.id, raffle.name)) nav('/panel'); })}>Borrar como desarrollador</Button>
        </div>
      )}
      {msg && <Alert>{msg}</Alert>}
    </Card>
  );
}
