import { useEffect, useState } from 'react';
import type { Raffle } from '../../lib/types';
import { errorMessage, uploadImage } from '../../lib/api';
import { mediaUrl } from '../../lib/supabase';
import { raffleTrust, setRaffleLegal, type RaffleTrust, type Sponsor } from '../../lib/extra';
import { JURISDICTIONS, jurisdictionByCode, jurisdictionForProvince, legalText } from '../../lib/jurisdictions';
import { Alert, Button, Card, Field, Input, Select } from '../ui';

/** Marco legal (comunidad o país), compromiso de entrega y patrocinador del sorteo. */
export default function TrustCard({ raffle }: { raffle: Raffle }) {
  const [t, setT] = useState<RaffleTrust | null>(null);
  const [code, setCode] = useState('');
  const [sp, setSp] = useState<Sponsor>({ name: '', url: '', message: '', logo_path: null });
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const load = () => raffleTrust(raffle.id, raffle.access_token).then((x) => {
    setT(x);
    setCode(x.jurisdiction_code || jurisdictionForProvince(x.org_province)?.code || '');
    setSp(x.sponsor ?? { name: '', url: '', message: '', logo_path: null });
  }).catch(() => {});
  useEffect(() => { void load(); }, [raffle.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!t) return null;
  const save = async (p: Record<string, unknown>, ok = 'Guardado.') => {
    try { await setRaffleLegal(raffle.id, p); setMsg({ kind: 'ok', text: ok }); void load(); } catch (e) { setMsg({ kind: 'error', text: errorMessage(e) }); }
  };
  const j = jurisdictionByCode(code);
  return (
    <Card className="space-y-4">
      <h2 className="font-display text-2xl">⚖️ Legal, confianza y patrocinio</h2>
      <div className="space-y-2">
        <Field label="Dónde se organiza (normativa que aplica)" hint="Sale en el acta y en la papeleta">
          <Select value={code} onChange={(e) => { setCode(e.target.value); void save({ jurisdiction: e.target.value }); }}>
            <option value="">— Elige —</option>
            <optgroup label="España">{JURISDICTIONS.filter((x) => x.code !== 'XX').map((x) => <option key={x.code} value={x.code}>{x.name}</option>)}</optgroup>
            <optgroup label="Otros países">{JURISDICTIONS.filter((x) => !x.code.startsWith('ES-')).map((x) => <option key={x.code} value={x.code}>{x.name}</option>)}</optgroup>
          </Select>
        </Field>
        <p className="text-xs text-white/60 rounded-xl bg-white/5 p-2">{legalText(j, t.sales_enabled, t.legal_authorization)}{j?.note ? ` ${j.note}` : ''}
          {j?.url && <> <a href={j.url} target="_blank" rel="noreferrer" className="text-dorado underline">Trámite oficial</a></>}</p>
      </div>
      <div className="rounded-xl border border-borde p-3 space-y-2">
        <p className="font-semibold">🤝 Compromiso de entrega del premio</p>
        {t.commitment_at
          ? <p className="text-sm text-emerald-300">Aceptado el {new Date(t.commitment_at).toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' })}. Se muestra en la página del sorteo.</p>
          : <>
            <p className="text-xs text-white/60">Me comprometo a entregar el premio al agraciado que lo reclame en plazo según las bases. El incumplimiento puede denunciarse y suponer la suspensión de la cuenta.</p>
            <Button variant="gold" onClick={() => save({ commitment: true }, 'Compromiso registrado.')}>Acepto el compromiso</Button>
          </>}
        <p className="text-[11px] text-white/45">Reputación de tu club: {t.reputation.raffles_drawn} sorteos · {t.reputation.prizes_delivered} premios entregados · {t.reputation.confirmed_received} confirmados por los ganadores{t.reputation.not_received ? ` · ⚠️ ${t.reputation.not_received} no recibidos` : ''}</p>
      </div>
      <div className="rounded-xl border border-borde p-3 space-y-2">
        <p className="font-semibold">🏷 Patrocinador del sorteo</p>
        <p className="text-xs text-white/60">Un bar, tienda o empresa que colabora: aparece en la pantalla en directo, la papeleta y el acta.</p>
        <div className="flex items-center gap-3">
          <label className="cursor-pointer shrink-0">
            {sp.logo_path ? <img src={mediaUrl(sp.logo_path) ?? ''} alt="" className="h-14 w-14 rounded-lg object-contain bg-white" />
              : <span className="h-14 w-14 rounded-lg bg-white/10 flex items-center justify-center text-xs text-white/60 text-center">Logo</span>}
            <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={async (e) => {
              const f = e.target.files?.[0]; if (!f) return;
              try { setSp({ ...sp, logo_path: await uploadImage(raffle.organization_id, f) }); } catch (er) { setMsg({ kind: 'error', text: errorMessage(er) }); }
            }} />
          </label>
          <Input placeholder="Nombre del patrocinador" value={sp.name} onChange={(e) => setSp({ ...sp, name: e.target.value })} />
        </div>
        <Input placeholder="Web o Instagram (opcional)" value={sp.url ?? ''} onChange={(e) => setSp({ ...sp, url: e.target.value })} />
        <Input placeholder="Mensaje corto (opcional)" maxLength={140} value={sp.message ?? ''} onChange={(e) => setSp({ ...sp, message: e.target.value })} />
        <div className="flex gap-2">
          <Button onClick={() => save({ sponsor: sp })}>Guardar patrocinador</Button>
          {t.sponsor && <Button variant="ghost" onClick={() => save({ sponsor: null }, 'Patrocinador quitado.')}>Quitar</Button>}
        </div>
      </div>
      {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}
    </Card>
  );
}
