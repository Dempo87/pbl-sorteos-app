import { ask } from '../../lib/dialog';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ParticipantStats, PreviewReport, Raffle } from '../../lib/types';
import {
  addParticipants, errorMessage, listParticipantNumbers, participantStats, previewParticipants, removeParticipants,
} from '../../lib/api';
import { Alert, Button, Card, Input, Spinner, TextArea } from '../ui';

export default function ParticipantsTab({ raffle, onChanged }: { raffle: Raffle; onChanged: () => void }) {
  if (raffle.pool_mode === 'full_range') {
    return (
      <Card>
        <p className="font-display text-xl">Bombo completo</p>
        <p className="text-white/70 text-sm mt-1">
          Participan <b>todos</b> los números del {raffle.number_min} al {raffle.number_max}
          {' '}({(raffle.number_max - raffle.number_min + 1).toLocaleString('es-ES')} números), vendidos o no.
          No hace falta registrar nada. Puedes cambiarlo en <i>Datos → Reglas</i>.
        </p>
      </Card>
    );
  }
  return <SoldNumbers raffle={raffle} onChanged={onChanged} />;
}

function SoldNumbers({ raffle, onChanged }: { raffle: Raffle; onChanged: () => void }) {
  const editable = raffle.status === 'draft';
  const [numbers, setNumbers] = useState<number[] | null>(null);
  const [stats, setStats] = useState<ParticipantStats | null>(null);
  const [text, setText] = useState('');
  const [source, setSource] = useState<'manual' | 'range' | 'import'>('manual');
  const [report, setReport] = useState<PreviewReport | null>(null);
  const [msg, setMsg] = useState<{ kind: 'error' | 'ok'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState('');

  const load = useCallback(async () => {
    try {
      const [n, s] = await Promise.all([listParticipantNumbers(raffle.id), participantStats(raffle.id)]);
      setNumbers(n); setStats(s);
    } catch (e) { setMsg({ kind: 'error', text: errorMessage(e) }); }
  }, [raffle.id]);
  useEffect(() => { void load(); }, [load]);

  const sold = useMemo(() => new Set(numbers ?? []), [numbers]);

  const preview = async (lines: string[], src: typeof source) => {
    setBusy(true); setMsg(null); setSource(src);
    try { setReport(await previewParticipants(raffle.id, lines)); } catch (e) { setMsg({ kind: 'error', text: errorMessage(e) }); }
    setBusy(false);
  };

  const onFile = async (file?: File) => {
    if (!file) return;
    if (/\.xlsx?$/i.test(file.name)) {
      setMsg({ kind: 'error', text: 'Guarda la hoja de Excel como CSV (Archivo → Guardar como → CSV) y súbela de nuevo.' });
      return;
    }
    const content = await file.text();
    void preview(content.split(/\r?\n/), 'import');
  };

  const confirmAdd = async () => {
    if (!report || report.valid.length === 0) return;
    setBusy(true);
    try {
      const r = await addParticipants(raffle.id, report.valid, source);
      setMsg({ kind: 'ok', text: `Añadidos ${r.added} números.` });
      setReport(null); setText('');
      await load(); onChanged();
    } catch (e) { setMsg({ kind: 'error', text: errorMessage(e) }); }
    setBusy(false);
  };

  const remove = async (n: number) => {
    if (!editable || !await ask(`¿Quitar el número ${n} de la lista?`)) return;
    try { await removeParticipants(raffle.id, [n]); await load(); onChanged(); }
    catch (e) { setMsg({ kind: 'error', text: errorMessage(e) }); }
  };

  const searchN = Number(search);
  const total = raffle.number_max - raffle.number_min + 1;

  return (
    <div className="space-y-4">
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <Stat label="Vendidos" value={stats.sold.toLocaleString('es-ES')} />
          <Stat label="Disponibles" value={stats.available.toLocaleString('es-ES')} />
          <Stat label="Participación" value={`${stats.participation_pct.toLocaleString('es-ES')} %`} />
          <Stat label="Mín · Máx" value={stats.min_registered ? `${stats.min_registered} · ${stats.max_registered}` : '—'} />
        </div>
      )}

      {editable ? (
        <Card className="space-y-3">
          <h2 className="font-display text-xl">Añadir números vendidos</h2>
          <TextArea rows={3} value={text} onChange={(e) => setText(e.target.value)}
            placeholder={'Números sueltos o rangos, separados por comas o espacios.\nEj.: 7, 15, 100-150'} />
          <div className="flex flex-wrap gap-2">
            <Button disabled={!text.trim() || busy} onClick={() => preview([text], /\d\s*-\s*\d/.test(text) ? 'range' : 'manual')}>Revisar</Button>
            <label className="rounded-xl px-4 py-2.5 bg-white/5 border border-borde cursor-pointer font-semibold">
              Importar CSV / TXT
              <input type="file" accept=".csv,.txt,text/csv,text/plain,.xlsx" className="hidden" onChange={(e) => { void onFile(e.target.files?.[0]); e.target.value = ''; }} />
            </label>
          </div>
          {report && <ReportView r={report} busy={busy} onConfirm={confirmAdd} onCancel={() => setReport(null)} />}
        </Card>
      ) : (
        <Alert kind="info">La lista está cerrada. Para corregirla, reábrela desde la pestaña <b>Sorteo</b> (solo antes de extraer).</Alert>
      )}
      {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}

      <Card className="space-y-3">
        <div className="flex items-center gap-2">
          <h2 className="font-display text-xl flex-1">Lista</h2>
          <Input type="number" placeholder="Buscar nº" className="!w-32" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        {search && Number.isInteger(searchN) && (
          <p className="text-sm">{sold.has(searchN) ? <span className="text-emerald-300">✔ El {searchN} está registrado</span>
            : <span className="text-white/60">El {searchN} no está registrado</span>}</p>
        )}
        {!numbers ? <Spinner /> : total <= 3000 ? (
          <div className="grid gap-[3px]" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(34px, 1fr))' }}>
            {Array.from({ length: total }, (_, i) => raffle.number_min + i).map((n) => (
              <button key={n} onClick={() => sold.has(n) && remove(n)} title={sold.has(n) ? 'Vendido' : 'No vendido'}
                className={`rounded text-[11px] py-1 tabular-nums ${n === searchN ? 'ring-2 ring-dorado' : ''}
                  ${sold.has(n) ? 'bg-granate text-white' : 'bg-white/[.04] text-white/30'}`}>
                {n}
              </button>
            ))}
          </div>
        ) : (
          <p className="text-sm text-white/60 break-words">{numbers.length ? numbers.join(', ') : 'Sin números registrados.'}</p>
        )}
        {editable && numbers && numbers.length > 0 && <p className="text-xs text-white/40">Toca un número vendido para quitarlo.</p>}
      </Card>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-panel border border-borde p-3">
      <p className="text-xs text-white/50">{label}</p>
      <p className="font-display text-2xl">{value}</p>
    </div>
  );
}

function ReportView({ r, busy, onConfirm, onCancel }: { r: PreviewReport; busy: boolean; onConfirm: () => void; onCancel: () => void }) {
  const issues: [string, (string | number)[]][] = [
    ['Ya registrados (se omiten)', r.already_registered],
    ['Repetidos en lo introducido', r.duplicates_in_input],
    [`Fuera del rango ${r.range.min}–${r.range.max}`, r.out_of_range],
    ['No son números', r.non_numeric],
    ['Rangos incorrectos', r.invalid_ranges],
  ];
  return (
    <div className="rounded-xl border border-borde bg-noche p-3 space-y-2">
      <p className="font-semibold">{r.valid_count} números válidos para añadir</p>
      {issues.filter(([, v]) => v.length).map(([label, v]) => (
        <p key={label} className="text-sm text-amber-200">⚠ {label}: {v.slice(0, 30).join(', ')}{v.length > 30 ? ` … (+${v.length - 30})` : ''}</p>
      ))}
      <div className="flex gap-2">
        <Button variant="gold" disabled={busy || r.valid_count === 0} onClick={onConfirm}>Añadir {r.valid_count}</Button>
        <Button variant="ghost" onClick={onCancel}>Cancelar</Button>
      </div>
    </div>
  );
}
