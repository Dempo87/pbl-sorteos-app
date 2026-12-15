import { useEffect, useState } from 'react';
import { mediaUrl } from '../lib/supabase';
import { errorMessage } from '../lib/api';
import { raffleTrust, reportRaffle, type RaffleTrust } from '../lib/extra';
import { Alert, Button, Input, TextArea } from './ui';

/** Confianza en la página del sorteo: patrocinador, compromiso de entrega, reputación y botón de denuncia. */
export default function TrustStrip({ raffleId, token }: { raffleId: string; token?: string | null }) {
  const [t, setT] = useState<RaffleTrust | null>(null);
  const [report, setReport] = useState(false);
  useEffect(() => { raffleTrust(raffleId, token).then(setT).catch(() => {}); }, [raffleId, token]);
  if (!t) return null;
  const rep = t.reputation;
  return (
    <div className="space-y-2">
      {t.sponsor && (
        <a href={t.sponsor.url ? (t.sponsor.url.startsWith('http') ? t.sponsor.url : `https://${t.sponsor.url}`) : undefined} target="_blank" rel="noreferrer"
          className="flex items-center gap-3 rounded-2xl bg-white/5 border border-borde p-3">
          {t.sponsor.logo_path && <img src={mediaUrl(t.sponsor.logo_path) ?? ''} alt="" className="h-12 w-12 rounded-lg object-contain bg-white" />}
          <span className="min-w-0"><span className="block text-[10px] uppercase tracking-widest text-white/50">Patrocina</span>
            <b className="block">{t.sponsor.name}</b>{t.sponsor.message && <span className="block text-xs text-white/60">{t.sponsor.message}</span>}</span>
        </a>)}
      <div className="flex flex-wrap gap-1.5 text-[11px]">
        {t.commitment_at && <span className="rounded-full bg-emerald-900/60 border border-emerald-700 px-2.5 py-1">🤝 Compromiso de entrega del premio</span>}
        {rep.prizes_delivered > 0 && <span className="rounded-full bg-white/10 px-2.5 py-1">✔ {rep.prizes_delivered} premio{rep.prizes_delivered === 1 ? '' : 's'} entregado{rep.prizes_delivered === 1 ? '' : 's'}</span>}
        {rep.confirmed_received > 0 && <span className="rounded-full bg-white/10 px-2.5 py-1">⭐ {rep.confirmed_received} confirmado{rep.confirmed_received === 1 ? '' : 's'} por ganadores</span>}
        {rep.raffles_drawn > 0 && <span className="rounded-full bg-white/10 px-2.5 py-1">🎪 {rep.raffles_drawn} sorteo{rep.raffles_drawn === 1 ? '' : 's'} realizado{rep.raffles_drawn === 1 ? '' : 's'}</span>}
        {rep.not_received > 0 && <span className="rounded-full bg-red-900/60 border border-red-700 px-2.5 py-1">⚠️ {rep.not_received} premio{rep.not_received === 1 ? '' : 's'} no recibido{rep.not_received === 1 ? '' : 's'}</span>}
        <button onClick={() => setReport(true)} className="rounded-full px-2.5 py-1 text-white/50 underline">🚩 Denunciar</button>
      </div>
      {report && <ReportDialog raffleId={raffleId} onClose={() => setReport(false)} />}
    </div>
  );
}

function ReportDialog({ raffleId, onClose }: { raffleId: string; onClose: () => void }) {
  const [reason, setReason] = useState('');
  const [contact, setContact] = useState('');
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  return (
    <div className="fixed inset-0 z-[90] bg-black/70 flex items-end sm:items-center justify-center p-4" onClick={onClose}>
      <div className="w-full max-w-md rounded-2xl bg-panel border border-borde p-5 space-y-3" onClick={(e) => e.stopPropagation()}>
        <h2 className="font-display text-2xl">🚩 Denunciar este sorteo</h2>
        <p className="text-sm text-white/60">Cuéntanos qué pasa (premio no entregado, sorteo falso, engaño…). Lo revisamos y, si se confirma, actuamos contra el organizador.</p>
        <TextArea rows={4} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="¿Qué ha pasado?" />
        <Input value={contact} onChange={(e) => setContact(e.target.value)} placeholder="Tu correo o teléfono (opcional, para responderte)" />
        {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}
        <div className="flex gap-2">
          <Button variant="danger" disabled={reason.trim().length < 5} onClick={async () => {
            try { await reportRaffle(raffleId, reason, contact); setMsg({ kind: 'ok', text: 'Gracias. Hemos recibido la denuncia.' }); setTimeout(onClose, 1500); }
            catch (e) { setMsg({ kind: 'error', text: errorMessage(e) }); }
          }}>Enviar</Button>
          <Button variant="ghost" onClick={onClose}>Cancelar</Button>
        </div>
      </div>
    </div>
  );
}
