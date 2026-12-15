import { useState } from 'react';
import type { Raffle } from '../../lib/types';
import { errorMessage, uploadImage } from '../../lib/api';
import { setPrizeDetails, setPrizesMode } from '../../lib/extra';
import { mediaUrl } from '../../lib/supabase';
import { Alert, Button, Card, Input } from '../ui';

/** Galería de fotos del premio y lote (varios premios para el ganador). */
export default function PrizeExtras({ raffle, onChanged }: { raffle: Raffle; onChanged: () => void }) {
  const [gallery, setGallery] = useState<string[]>(raffle.prize_gallery ?? []);
  const ranked = (raffle.prizes_mode ?? 'bundle') === 'ranked';
  // El premio principal (pestaña Datos) va fijo arriba; aquí se editan los demás premios.
  const main = { title: raffle.prize?.trim() || 'Premio principal', value: raffle.prize_value ?? null };
  const initial = raffle.prize_items ?? [];
  const [items, setItems] = useState(ranked && initial[0]?.title === raffle.prize ? initial.slice(1) : initial);
  const [drag, setDrag] = useState<number | null>(null);
  const full = (it = items, r = ranked) => { const v = it.filter((x) => x.title.trim()); return r ? [main, ...v] : v; };
  const move = (from: number, to: number) => {
    if (from === to || to < 0 || to >= items.length) return;
    const n = [...items]; const [x] = n.splice(from, 1); n.splice(to, 0, x); setItems(n); setDrag(to);
  };
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [modeMsg, setModeMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const save = async (g = gallery, it = items) => {
    try { await setPrizeDetails(raffle.id, g, full(it)); setMsg({ kind: 'ok', text: 'Guardado.' }); onChanged(); }
    catch (e) { setMsg({ kind: 'error', text: errorMessage(e) }); }
  };
  const add = async (files: FileList | null) => {
    if (!files) return;
    setBusy(true);
    try {
      const paths = [...gallery];
      for (const f of [...files].slice(0, 10 - paths.length)) paths.push(await uploadImage(raffle.organization_id, f));
      setGallery(paths); await save(paths);
    } catch (e) { setMsg({ kind: 'error', text: errorMessage(e) }); } finally { setBusy(false); }
  };

  return (
    <Card className="space-y-3 mb-4">
      <h2 className="font-display text-2xl">Fotos y premios</h2>
      <div className="grid grid-cols-3 gap-2">
        {gallery.map((p, i) => (
          <div key={p} className="relative">
            <img src={mediaUrl(p) ?? ''} alt={`Foto ${i + 1}`} className="aspect-square w-full object-cover rounded-xl" />
            <button className="absolute top-1 right-1 rounded-full bg-black/70 h-7 w-7" aria-label="Quitar foto"
              onClick={() => { const g = gallery.filter((x) => x !== p); setGallery(g); void save(g); }}>✕</button>
          </div>
        ))}
        {gallery.length < 10 && (
          <label className="aspect-square rounded-xl border-2 border-dashed border-borde flex items-center justify-center text-center text-sm text-white/60 cursor-pointer">
            {busy ? 'Subiendo…' : '+ Añadir fotos'}
            <input type="file" accept="image/png,image/jpeg,image/webp" multiple hidden onChange={(e) => add(e.target.files)} />
          </label>
        )}
      </div>
      <h3 className="font-semibold">Premios</h3>
      <div className="grid grid-cols-2 gap-2">
        {(['bundle', 'ranked'] as const).map((m) => (
          <button key={m} disabled={!['draft', 'closed'].includes(raffle.status)}
            onClick={async () => {
              const valid = items.filter((x) => x.title.trim());
              if (m === 'ranked' && valid.length < 1) { setModeMsg({ kind: 'error', text: 'Primero añade abajo al menos un premio más (el 2.º) y luego elige esta opción.' }); return; }
              try {
                if (m === 'ranked') { await setPrizeDetails(raffle.id, gallery, full(items, true)); await setPrizesMode(raffle.id, m); }
                else { await setPrizesMode(raffle.id, m); await setPrizeDetails(raffle.id, gallery, full(items, false)); } setModeMsg({ kind: 'ok', text: m === 'ranked' ? 'Hecho: cada premio de la lista irá a un puesto.' : 'Hecho: todo es para el ganador.' }); onChanged(); }
              catch (e) { setModeMsg({ kind: 'error', text: errorMessage(e) }); }
            }}
            className={`rounded-xl p-2 text-sm text-left border ${(raffle.prizes_mode ?? 'bundle') === m ? 'border-dorado bg-dorado/10' : 'border-borde bg-noche'}`}>
            <b>{m === 'bundle' ? '🎁 Un lote para el ganador' : '🥇🥈🥉 Un premio por puesto'}</b>
            <span className="block text-xs text-white/60">{m === 'bundle' ? 'Todo lo de la lista es para el 1.er número.' : 'El 1.º de la lista para el 1.er número, el 2.º para el 2.º… Los demás números son suplentes.'}</span>
          </button>))}
      </div>
      {modeMsg && <Alert kind={modeMsg.kind}>{modeMsg.text}</Alert>}
      {!['draft', 'closed'].includes(raffle.status) && <p className="text-xs text-white/50">El reparto ya no se puede cambiar: el sorteo ha empezado.</p>}
      <p className="text-xs text-white/50">El premio principal es el de la pestaña «Datos» y va siempre el primero. Debajo añade los demás: con «lote» todo es para el ganador; con «por puesto», el principal es para el 1.er número, el siguiente para el 2.º, etc. Arrastra ⠿ para cambiar el orden.</p>
      <div className="flex gap-2 items-center rounded-xl bg-dorado/10 border border-dorado/40 px-3 py-2">
        <span className="text-lg">{ranked ? '🥇' : '🏆'}</span>
        <div className="flex-1 min-w-0"><b className="block truncate">{main.title}</b><span className="text-[11px] text-white/50">Premio principal · se cambia en «Datos»</span></div>
        {main.value != null && <span className="text-sm text-white/70">{main.value} €</span>}
      </div>
      {items.map((it, i) => (
        <div key={i} data-idx={i} className={`flex gap-2 items-center rounded-xl ${drag === i ? 'bg-white/10 ring-1 ring-dorado' : ''}`}>
          <span className="touch-none cursor-grab px-1 text-xl text-white/50" aria-label="Arrastrar para ordenar"
            onPointerDown={(e) => { (e.target as HTMLElement).setPointerCapture(e.pointerId); setDrag(i); }}
            onPointerMove={(e) => {
              if (drag === null) return;
              const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-idx]') as HTMLElement | null;
              if (el) move(drag, +el.dataset.idx!);
            }}
            onPointerUp={() => setDrag(null)} onPointerCancel={() => setDrag(null)}>⠿</span>
          <Input value={it.title} placeholder={ranked ? `${i + 2}.º premio` : 'Jamón ibérico'} onChange={(e) => setItems(items.map((x, j) => j === i ? { ...x, title: e.target.value } : x))} />
          <Input className="!w-28" type="number" min={0} placeholder="€" value={it.value ?? ''}
            onChange={(e) => setItems(items.map((x, j) => j === i ? { ...x, value: e.target.value === '' ? null : +e.target.value } : x))} />
          <button className="px-2 text-white/50" aria-label="Quitar" onClick={() => setItems(items.filter((_, j) => j !== i))}>✕</button>
        </div>
      ))}
      <div className="flex gap-2">
        <Button variant="ghost" onClick={() => setItems([...items, { title: '', value: null }])}>+ Añadir premio</Button>
        <Button onClick={() => save()}>Guardar premios</Button>
      </div>
      {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}
    </Card>
  );
}
