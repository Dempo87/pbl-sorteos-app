import { ask } from '../../lib/dialog';
import { useEffect, useState, type FormEvent } from 'react';
import { myOrganizationsFull, type PlanLimits } from '../../lib/extra';
import type { Raffle } from '../../lib/types';
import { archiveRaffle, deleteRaffle, errorMessage, isPlatformAdmin, setDrawSchedule, setPrizeValue, updateRaffle, uploadImage, type DrawStyle } from '../../lib/api';
import { useNavigate } from 'react-router-dom';
import { mediaUrl } from '../../lib/supabase';
import { embedUrl } from '../../lib/stream';
import { Alert, Button, Card, Field, Input, Select, TextArea } from '../ui';
import { useUnsaved } from '../../lib/useUnsaved';

/** "30 days" / "1 mon" / "7 days" → número de días (aprox. 30 por mes). */
function toDays(v: string | null): string {
  if (!v) return '';
  const mon = v.match(/(\d+)\s*mon/);
  const day = v.match(/(\d+)\s*day/);
  return String((mon ? +mon[1] * 30 : 0) + (day ? +day[1] : 0) || '');
}
const toLocalInput = (iso: string | null) => {
  if (!iso) return '';
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

export default function SettingsTab({ raffle, onSaved }: { raffle: Raffle; onSaved: () => void }) {
  const nav = useNavigate();
  const [f, setF] = useState({
    name: raffle.name, description: raffle.description, prize: raffle.prize,
    prize_value: raffle.prize_value === null ? '' : String(raffle.prize_value),
    draw_date: toLocalInput(raffle.draw_date),
    number_min: String(raffle.number_min), number_max: String(raffle.number_max),
    pool_mode: raffle.pool_mode, max_results: String(raffle.max_results), after_expiry: raffle.after_expiry,
    winner_days: toDays(raffle.winner_claim_period), substitute_days: toDays(raffle.substitute_claim_period),
    claim_conditions: raffle.claim_conditions,
    delay_first_seconds: String(raffle.delay_first_seconds), delay_top_seconds: String(raffle.delay_top_seconds),
    delay_rest_seconds: String(raffle.delay_rest_seconds), top_count: String(raffle.top_count),
    stream_mode: raffle.stream_mode, stream_url: raffle.stream_url ?? '',
    draw_style: (raffle.draw_style ?? 'animated') as DrawStyle,
  });
  const [base, setBase] = useState(f);
  const [isAdmin, setIsAdmin] = useState(false);
  useEffect(() => { isPlatformAdmin().then(setIsAdmin).catch(() => {}); }, []);
  // Publicado con acceso público: la fecha y la hora quedan fijas (solo el administrador de PBL Sorteos puede cambiarlas).
  const dateLocked = raffle.is_published && raffle.visibility === 'public' && !isAdmin;
  const listOpen = raffle.status === 'draft';
  const [limits, setLimits] = useState<PlanLimits | null>(null);
  useEffect(() => { myOrganizationsFull().then((os) => setLimits(os.find((o) => o.id === raffle.organization_id)?.limits ?? null)).catch(() => {}); }, [raffle.organization_id]);
  const count = (+f.number_max || 0) - (+f.number_min || 0) + 1;
  const rangeErr = !listOpen ? null
    : !(+f.number_min >= 0) || !(+f.number_max >= 1) ? 'Indica desde qué número y hasta cuál.'
    : +f.number_max < +f.number_min ? '«Hasta» debe ser mayor o igual que «Desde».'
    : limits && count > limits.max_numbers ? `Tu plan ${limits.plan === 'pro' ? 'Pro' : 'Gratis'} permite hasta ${limits.max_numbers.toLocaleString('es-ES')} números por sorteo (ahora son ${count.toLocaleString('es-ES')}).`
    : null;
  const reqErr = !f.name.trim() ? 'El nombre es obligatorio.' : !f.prize.trim() ? 'Indica el premio.'
    : !f.prize_value.trim() ? 'Indica el valor aproximado del premio (€).'
    : !f.draw_date ? 'Indica la fecha y hora del sorteo.'
    : !(+f.winner_days >= 1) ? 'Indica el plazo del ganador para reclamar el premio (días).'
    : f.after_expiry === 'next_substitute' && +f.max_results > 1 && !(+f.substitute_days >= 1) ? 'Indica el plazo de cada suplente (días).'
    : null;
  const dirty = JSON.stringify(f) !== JSON.stringify(base);
  const [msg, setMsg] = useState<{ kind: 'error' | 'ok'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  const paceEditable = raffle.status === 'draft' || raffle.status === 'closed';

  const save = async (e?: FormEvent) => {
    e?.preventDefault();
    // Sin publicar se puede guardar a medias (queda como borrador); publicado, todo lo obligatorio debe estar.
    const draft = !raffle.is_published;
    if (!draft && (rangeErr || reqErr)) { setMsg({ kind: 'error', text: rangeErr ?? reqErr! }); throw new Error('validación'); }
    setBusy(true); setMsg(null);
    const skipped: string[] = [];
    const p: Record<string, unknown> = {
      ...(f.name.trim() ? { name: f.name } : {}), description: f.description, prize: f.prize,
      ...(dateLocked ? {} : { draw_date: f.draw_date ? new Date(f.draw_date).toISOString() : null }),
      after_expiry: f.after_expiry,
      winner_claim_period: f.winner_days ? `${+f.winner_days} days` : null,
      substitute_claim_period: f.substitute_days ? `${+f.substitute_days} days` : null,
      claim_conditions: f.claim_conditions,
      stream_mode: f.stream_mode, stream_url: f.stream_mode === 'external' ? f.stream_url : null,
    };
    if (listOpen) {
      // En borrador, un rango a medias no impide guardar lo demás: se queda el que había.
      if (!rangeErr) Object.assign(p, { number_min: +f.number_min, number_max: +f.number_max });
      else skipped.push('el rango de números');
      Object.assign(p, { pool_mode: f.pool_mode });
      if (+f.max_results >= 1 && +f.max_results <= 10) p.max_results = +f.max_results; else skipped.push('los números a extraer');
    }
    if (paceEditable) Object.assign(p, {
      delay_first_seconds: Math.min(300, +f.delay_first_seconds || 0), delay_top_seconds: Math.min(300, +f.delay_top_seconds || 0),
      delay_rest_seconds: Math.min(300, +f.delay_rest_seconds || 0), top_count: 3,
    });
    let pv: number | null = f.prize_value.trim() === '' ? null : Number(f.prize_value.replace(',', '.'));
    if (pv !== null && (!Number.isFinite(pv) || pv < 0)) {
      if (!draft) { setMsg({ kind: 'error', text: 'El valor del premio debe ser un número en euros.' }); setBusy(false); throw new Error('valor'); }
      pv = raffle.prize_value; skipped.push('el valor del premio');
    }
    try {
      await updateRaffle(raffle.id, p);
      if (pv !== raffle.prize_value) await setPrizeValue(raffle.id, pv);
      if (paceEditable && f.draw_style !== (raffle.draw_style ?? 'animated')) await setDrawSchedule('raffle', raffle.id, null, f.draw_style);
      setBase(f);
      const pend = [reqErr ?? rangeErr].filter(Boolean).map((t) => t!.replace(/\.$/, '').toLowerCase());
      setMsg(pend.length || skipped.length ? { kind: 'ok', text: `Guardado como borrador.${skipped.length ? ` No se ha guardado ${skipped.join(' ni ')} porque está incompleto.` : ''}${pend.length ? ` Para publicarlo falta: ${pend.join('; ')}.` : ''}` } : { kind: 'ok', text: 'Guardado.' });
      onSaved(); }
    catch (err) { setMsg({ kind: 'error', text: errorMessage(err) }); setBusy(false); throw err; }
    setBusy(false);
  };
  const leaveDialog = useUnsaved(dirty, () => save(), raffle.is_published ? undefined
    : { saveLabel: 'Guardar como borrador y salir', note: 'Puedes guardarlo a medias: queda como borrador en tu panel para terminarlo más adelante.' });

  const uploadPrize = async (file?: File) => {
    if (!file) return;
    try { setBusy(true); await updateRaffle(raffle.id, { prize_image_path: await uploadImage(raffle.organization_id, file) }); onSaved(); }
    catch (err) { setMsg({ kind: 'error', text: errorMessage(err) }); }
    setBusy(false);
  };

  return (
    <form noValidate={!raffle.is_published} onSubmit={(e) => { save(e).catch(() => {}); }} className="space-y-4">
      {leaveDialog}
      {dirty && <p className="sticky top-[110px] z-20 rounded-xl bg-amber-900/80 border border-amber-600 px-3 py-1.5 text-xs">Tienes cambios sin guardar</p>}
      <Card className="space-y-3">
        <h2 className="font-display text-xl">El sorteo</h2>
        <Field label="Nombre *"><Input required value={f.name} onChange={set('name')} /></Field>
        <Field label="Premio principal *" hint="Es el que se ve en la portada; aparece fijo el primero en la pestaña «Premio»."><Input required value={f.prize} onChange={set('prize')} placeholder="Ej.: Cesta de Navidad" /></Field>
        <Field label="Valor aproximado del premio (€) *" hint="No se muestra al público; sirve para tus estadísticas y para las normas de cada comunidad.">
          <Input required inputMode="decimal" placeholder="Ej.: 150" value={f.prize_value} onChange={set('prize_value')} />
        </Field>
        <Field label="Foto del premio">
          <div className="flex items-center gap-3">
            {raffle.prize_image_path ? <img src={mediaUrl(raffle.prize_image_path)!} alt="" className="h-16 w-16 rounded-xl object-cover" />
              : <span className="h-16 w-16 rounded-xl bg-white/5 border border-dashed border-borde flex items-center justify-center text-2xl">🖼</span>}
            <label className="cursor-pointer rounded-xl px-4 py-2.5 bg-dorado text-noche font-semibold text-sm">
              📷 {raffle.prize_image_path ? 'Cambiar la foto' : 'Subir foto del premio'}
              <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => uploadPrize(e.target.files?.[0])} />
            </label>
          </div>
        </Field>
        <Field label="Descripción" optional><TextArea rows={2} value={f.description} onChange={set('description')} /></Field>
        <Field label="Fecha y hora del sorteo *" hint={dateLocked ? '🔒 Publicado con acceso público: la fecha y la hora ya no se pueden cambiar (así nadie puede amañarlo). Si es imprescindible, escribe al administrador de PBL Sorteos.'
          : 'El sorteo empieza solo a esa hora, aunque no estés conectado. Si la lista sigue abierta, se sella sola en ese momento. ⚠ Cuando lo publiques con acceso público ya no podrás cambiarla.'}>
          <Input required type="datetime-local" disabled={dateLocked} value={f.draw_date} onChange={set('draw_date')} /></Field>
        <Field label="¿Cómo se muestra el sorteo? *" hint="Siempre se puede volver a ver en diferido.">
          <Select disabled={!paceEditable} value={f.draw_style} onChange={set('draw_style')}>
            <option value="animated">🎬 Con animación en directo (suspense número a número)</option>
            <option value="instant">⚡ Resultado directo (se publica al momento)</option>
          </Select>
        </Field>
        <p className="text-[11px] text-white/45">* Obligatorio para publicar el sorteo. Mientras no lo publiques puedes guardarlo a medias: queda como <b>borrador</b> en tu panel.</p>
      </Card>

      <Card className="space-y-3">
        <h2 className="font-display text-xl">Reglas</h2>
        {!listOpen && <Alert kind="info">Las reglas del bombo no se pueden cambiar con la lista cerrada.</Alert>}
        <div className="grid grid-cols-2 gap-3">
          <Field label="Desde el número *"><Input required inputMode="numeric" disabled={!listOpen} value={f.number_min} onChange={(e) => setF({ ...f, number_min: e.target.value.replace(/\D/g, '').slice(0, 7) })} className={rangeErr ? '!border-red-500' : ''} /></Field>
          <Field label="Hasta el número *"><Input required inputMode="numeric" disabled={!listOpen} value={f.number_max} onChange={(e) => setF({ ...f, number_max: e.target.value.replace(/\D/g, '').slice(0, 7) })} className={rangeErr ? '!border-red-500' : ''} /></Field>
        </div>
        {rangeErr && <p className="text-xs text-red-300 -mt-1">⚠ {rangeErr}{limits && count > limits.max_numbers && <> <a href="/planes" className="underline text-dorado">Ver planes</a></>}</p>}
        <Field label="¿Qué números entran en el bombo?">
          <Select disabled={!listOpen} value={f.pool_mode} onChange={set('pool_mode')}>
            <option value="sold_only">Solo los vendidos (hay que registrarlos)</option>
            <option value="full_range">Todos los del rango, vendidos o no</option>
          </Select>
        </Field>
        <Field label="¿Cuántos números se extraen?" hint={f.after_expiry === 'prize_void' ? 'Con «el premio queda extinguido» solo se extrae el ganador (no hay suplentes).' : '1 = solo cuenta el primer número, sin suplentes.'}>
          <Select disabled={!listOpen || f.after_expiry === 'prize_void'} value={f.after_expiry === 'prize_void' ? '1' : f.max_results} onChange={set('max_results')}>
            {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>{n === 1 ? '1 (solo ganador)' : `${n} (ganador + ${n - 1} suplentes)`}</option>
            ))}
          </Select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Plazo del ganador (días) *" hint="Cuenta desde la extracción"><Input required type="number" min={1} value={f.winner_days} onChange={set('winner_days')} /></Field>
          <Field label={`Plazo de cada suplente (días)${f.after_expiry === 'next_substitute' && +f.max_results > 1 ? ' *' : ''}`}>
            <Input type="number" min={1} disabled={f.after_expiry === 'prize_void'} value={f.after_expiry === 'prize_void' ? '' : f.substitute_days} onChange={set('substitute_days')} /></Field>
        </div>
        <Field label="Si nadie reclama a tiempo…">
          <Select value={f.after_expiry} onChange={(e) => setF({ ...f, after_expiry: e.target.value as typeof f.after_expiry, ...(e.target.value === 'prize_void' && listOpen ? { max_results: '1' } : {}) })}>
            <option value="next_substitute">Pasa al siguiente suplente</option>
            <option value="prize_void">El premio queda extinguido</option>
          </Select>
        </Field>
        <Field label="Condiciones / bases" hint="Se muestran al público. Ajústalas a las bases oficiales.">
          <TextArea rows={3} value={f.claim_conditions} onChange={set('claim_conditions')} />
        </Field>
      </Card>

      <Card className="space-y-3">
        <h2 className="font-display text-xl">Ritmo de la extracción</h2>
        <p className="text-xs text-white/50">Segundos de suspense antes de cada número. El servidor los respeta: no se pueden adelantar.</p>
        <div className="grid grid-cols-3 gap-2">
          <Field label="1.º número"><Input inputMode="numeric" disabled={!paceEditable} value={f.delay_first_seconds} onChange={(e) => setF({ ...f, delay_first_seconds: e.target.value.replace(/\D/g, '').slice(0, 3) })} /></Field>
          <Field label="2.º y 3.º"><Input inputMode="numeric" disabled={!paceEditable} value={f.delay_top_seconds} onChange={(e) => setF({ ...f, delay_top_seconds: e.target.value.replace(/\D/g, '').slice(0, 3) })} /></Field>
          <Field label="El resto"><Input inputMode="numeric" disabled={!paceEditable} value={f.delay_rest_seconds} onChange={(e) => setF({ ...f, delay_rest_seconds: e.target.value.replace(/\D/g, '').slice(0, 3) })} /></Field>
        </div>
        <p className="text-[11px] text-white/40">Máximo 300 segundos en cada uno.</p>
      </Card>

      <Card className="space-y-3">
        <h2 className="font-display text-xl">Vídeo en directo</h2>
        <Field label="Emisión">
          <Select value={f.stream_mode} onChange={set('stream_mode')}>
            <option value="none">Sin vídeo</option>
            <option value="external">Enlace de YouTube, Twitch o Facebook</option>
          </Select>
        </Field>
        {f.stream_mode === 'external' && (
          <Field label="Enlace del directo" hint="En YouTube puedes emitir como «oculto»: solo lo ve quien tiene el enlace.">
            <Input type="url" placeholder="https://www.youtube.com/watch?v=…" value={f.stream_url} onChange={set('stream_url')} />
            {f.stream_url && !embedUrl(f.stream_url) && <span className="text-xs text-amber-300">Enlace no reconocido</span>}
          </Field>
        )}
      </Card>

      <Card className="space-y-3 border-red-900/60">
        <h2 className="font-display text-xl">Eliminar o archivar</h2>
        {(raffle.status === 'draft' || raffle.status === 'closed') && (
          <>
            <p className="text-sm text-white/60">{raffle.draw_date && new Date(raffle.draw_date) < new Date()
              ? 'El sorteo está empezando: ya no se puede eliminar.'
              : 'El sorteo aún no se ha realizado: puedes eliminarlo.'}</p>
            <Button type="button" variant="danger" onClick={async () => {
              if (!await ask(`¿Eliminar «${raffle.name}»? Desaparecerá de tu lista y su enlace dejará de funcionar.`)) return;
              try { await deleteRaffle(raffle.id); nav('/panel'); } catch (err) { setMsg({ kind: 'error', text: errorMessage(err) }); }
            }}>Eliminar sorteo</Button>
          </>
        )}
        {raffle.status === 'drawn' && (
          <>
            <p className="text-sm text-white/60">
              Un sorteo realizado no se puede eliminar, para que los resultados sigan pudiendo comprobarse (solo el administrador de PBL Sorteos puede retirarlo si incumple las normas).
              Cuando termine, puedes archivarlo para que no salga en tu lista principal.
            </p>
            <Button type="button" variant="ghost" onClick={async () => {
              try { await archiveRaffle(raffle.id, true); onSaved(); } catch (err) { setMsg({ kind: 'error', text: errorMessage(err) }); }
            }}>Archivar</Button>
          </>
        )}
        {raffle.status === 'archived' && raffle.ended_reason && (
          <p className="text-sm text-white/60">
            {raffle.ended_reason === 'no_participants' ? 'Este sorteo llegó a su hora sin participantes y se cerró solo.'
              : raffle.ended_reason === 'not_held' ? 'Este sorteo venció sin realizarse y se cerró.'
              : 'Este sorteo fue retirado por moderación.'}
            Los sorteos finalizados solo los puede eliminar el administrador de PBL Sorteos.
          </p>
        )}
        {raffle.status === 'archived' && !raffle.ended_reason && (
          <Button type="button" variant="ghost" onClick={async () => {
            try { await archiveRaffle(raffle.id, false); onSaved(); } catch (err) { setMsg({ kind: 'error', text: errorMessage(err) }); }
          }}>Sacar del archivo</Button>
        )}
      </Card>

      {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}
      <div className="fixed bottom-0 inset-x-0 p-3 bg-noche/95 border-t border-borde">
        <Button type="submit" big className="w-full max-w-3xl mx-auto block" disabled={busy || (!!rangeErr && raffle.is_published)}>{busy ? 'Guardando…' : rangeErr && raffle.is_published ? 'Corrige el rango de números' : (reqErr || rangeErr) && !raffle.is_published ? 'Guardar borrador' : 'Guardar cambios'}</Button>
      </div>
    </form>
  );
}
