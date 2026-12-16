import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { raffleExtras, salesPublicInfo, euros, type RaffleExtras, type SalesPublicInfo } from '../lib/extra';
import SoldRanges from '../components/SoldRanges';
import DrawStage from '../components/DrawStage';
import { Button, Spinner, OrgLogo } from '../components/ui';
import { usePublicState } from '../lib/usePublicState';
import { mediaUrl } from '../lib/supabase';
import * as sound from '../lib/sound';
import TrustStrip from '../components/TrustStrip';
import SponsorLogos from '../components/SponsorLogos';
import RaffleInfo from '../components/RaffleInfo';
import Replay from '../components/Replay';
import { RulesButton } from '../components/GameRules';
import { OwnerLink } from '../components/admin/OwnerTools';

export default function PublicScreen() {
  const { id = '' } = useParams();
  const [params] = useSearchParams();
  const token = params.get('t');
  const { state, offset, error } = usePublicState(id, token, { countViewer: true });
  const [entered, setEntered] = useState(false);
  const [muted, setMuted] = useState(false);
  const [sales, setSales] = useState<SalesPublicInfo | null>(null);
  const [extras, setExtras] = useState<RaffleExtras | null>(null);
  const [replay, setReplay] = useState(false);
  useEffect(() => {
    salesPublicInfo(id, token).then(setSales).catch(() => {});
    raffleExtras(id, token).then(setExtras).catch(() => {});
  }, [id, token, state?.status]);

  if (!state) {
    return (
      <div className="min-h-dvh flex items-center justify-center p-6 text-center">
        {error ? <p className="text-white/70 max-w-sm">{/no disponible/.test(error)
          ? 'Este sorteo no está disponible. Comprueba que el enlace es correcto y completo.' : error}</p>
          : <Spinner />}
      </div>
    );
  }

  const tokenQ = token ? `?t=${encodeURIComponent(token)}` : '';

  // Los navegadores no permiten sonido sin un toque previo
  if (!entered) {
    return (
      <div className="min-h-dvh flex flex-col items-center justify-center gap-6 p-6 text-center bg-[radial-gradient(ellipse_at_top,#4a0f1c_0%,#140a0d_70%)]">
        <OrgLogo url={mediaUrl(state.logo_path)} size={96} />
        <div>
          <p className="text-sm uppercase tracking-widest text-dorado">{state.organization_name}</p>
          <h1 className="font-display text-4xl">{state.name}</h1>
          <p className="text-white/60 mt-1">{state.prize}</p>
        </div>
        {extras && extras.prize_gallery.length > 0 && (
          <div className="flex gap-2 overflow-x-auto max-w-full">
            {extras.prize_gallery.map((p) => <img key={p} src={mediaUrl(p) ?? ''} alt="Premio" className="h-28 w-28 object-cover rounded-xl shrink-0" />)}
          </div>
        )}
        {extras && extras.prize_items.length > 0 && (
          <ul className="text-sm text-white/80">{extras.prize_items.map((it, i) => <li key={i}>🎁 {it.title}{it.value != null && ` · ${euros(it.value)}`}</li>)}</ul>
        )}
        {sales?.draw_method === 'external' && (
          <p className="text-sm text-white/70 max-w-sm">El ganador sale de {sales.external_source || 'el sorteo oficial de la Lotería Nacional / ONCE'}.
            {sales.external && <> Número oficial: <b className="text-dorado">{sales.external.official_number}</b> → {sales.external.winning_number != null
              ? <>gana el <b className="text-dorado">{sales.external.winning_number}</b></> : 'premio desierto'}.</>}</p>
        )}
        {sales?.sales_open && <Link to={`/s/${id}/comprar${tokenQ}`} className="w-full max-w-sm rounded-2xl px-4 py-4 bg-dorado text-noche font-display text-2xl text-center">🎟️ Comprar números{sales.price != null && ` · ${euros(sales.price)}`}</Link>}
        {sales && !sales.sales_open && state.status === 'draft' && (
          <p className="max-w-sm rounded-xl bg-white/5 border border-borde px-3 py-2 text-sm text-white/70">🎟️ Los números de este sorteo se venden en papel: pídeselos a un peñista.</p>)}
        <Button variant={sales?.sales_open ? 'ghost' : 'gold'} big onClick={() => { sound.unlock(); setEntered(true); }}>Entrar al sorteo 🔊</Button>
        <div className="flex flex-wrap justify-center gap-2">
          <Link to={`/s/${id}/papeleta`} className="rounded-xl px-4 py-2.5 bg-white/5 border border-borde font-semibold">¿He ganado?</Link>
          {(state.status === 'drawn' || state.status === 'archived') && <Link to={`/s/${id}/acta${tokenQ}`} className="rounded-xl px-4 py-2.5 bg-white/5 border border-borde font-semibold">📄 Acta</Link>}
          {(state.status === 'drawn' || state.status === 'archived') && state.results.length > 0 && (
            <button className="rounded-xl px-4 py-2.5 bg-white/5 border border-borde font-semibold" onClick={() => { sound.unlock(); setReplay(true); }}>▶ Ver repetición</button>)}
          {(state.status === 'drawn' || state.status === 'archived') && state.results[0] && (
            <ClipButton title={state.name} prize={state.prize} winner={state.results[0].number} org={state.organization_name} />)}
          <RulesButton topic="raffle" />
        </div>
        {extras && <RaffleInfo extras={extras} />}
        <SoldRanges raffleId={id} token={token} />
        {replay && <Replay results={state.results} title={state.name} min={state.number_min} max={state.number_max}
          prizes={extras?.prizes_mode === 'ranked' ? extras.prize_items.map((p) => p.title) : undefined} onClose={() => setReplay(false)} />}
        <div className="mt-3">
          <TrustStrip raffleId={id} token={token} />
        </div>
        <button className="text-sm text-white/50 underline" onClick={() => { setMuted(true); sound.setMuted(true); setEntered(true); }}>
          Entrar sin sonido
        </button>
      </div>
    );
  }

  return (
    <>
      <DrawStage state={state} serverOffset={offset} logoUrl={mediaUrl(state.logo_path)}
        prizes={extras?.prizes_mode === 'ranked' ? extras.prize_items.map((p) => p.title) : undefined}
        prizeImageUrl={mediaUrl(state.prize_image_path)} verifyHref={`/s/${id}/verificar${tokenQ}`} onReplay={() => { sound.unlock(); setReplay(true); }} />
      {replay && <Replay results={state.results} title={state.name} min={state.number_min} max={state.number_max}
        prizes={extras?.prizes_mode === 'ranked' ? extras.prize_items.map((p) => p.title) : undefined} onClose={() => setReplay(false)} />}
      <button
        onClick={() => { if (muted) sound.unlock(); sound.setMuted(!muted); setMuted(!muted); }}
        className="fixed bottom-3 right-3 z-40 rounded-full bg-black/60 border border-borde h-11 w-11 text-lg"
        aria-label={muted ? 'Activar sonido' : 'Silenciar'}
      >{muted ? '🔇' : '🔊'}</button>
      <SponsorLogos raffleId={id} token={token} />
      <OwnerLink id={id} />
      {error && <p className="fixed bottom-3 left-3 z-40 rounded-lg bg-black/70 px-3 py-1.5 text-xs text-amber-200">Reconectando…</p>}
    </>
  );
}

function ClipButton(p: { title: string; prize: string; winner: number; org: string }) {
  const [busy, setBusy] = useState(false);
  const [clip, setClip] = useState<{ url: string; file: File } | null>(null);
  const [err, setErr] = useState<string | null>(null);
  return <>
    <button disabled={busy} className="rounded-xl px-4 py-2.5 bg-gradient-to-r from-[#833ab4] via-[#fd1d1d] to-[#fcb045] font-semibold disabled:opacity-60"
      onClick={async () => {
        setBusy(true); setErr(null);
        try {
          const { makeWinnerClip } = await import('../lib/clip');
          const blob = await makeWinnerClip(p);
          if (!blob.size) throw new Error('vacío');
          const ext = blob.type.includes('mp4') ? 'mp4' : 'webm';
          setClip({ url: URL.createObjectURL(blob), file: new File([blob], `ganador-${p.winner}.${ext}`, { type: blob.type }) });
        } catch { setErr('Este móvil no permite grabar el clip.'); }
        setBusy(false);
      }}>{busy ? '🎬 Grabando… (7 s)' : '🎬 Clip para redes'}</button>
    {err && <p className="w-full text-xs text-red-300">{err}</p>}
    {clip && (
      <div className="fixed inset-0 z-[90] bg-black/85 flex flex-col items-center justify-center gap-3 p-4" onClick={() => setClip(null)}>
        <video src={clip.url} autoPlay loop muted playsInline controls className="max-h-[65dvh] rounded-2xl border border-borde" onClick={(e) => e.stopPropagation()} />
        <div className="flex flex-wrap justify-center gap-2" onClick={(e) => e.stopPropagation()}>
          {navigator.canShare?.({ files: [clip.file] }) && <button className="rounded-xl px-4 py-2.5 bg-dorado text-noche font-semibold"
            onClick={() => navigator.share({ files: [clip.file], text: `🏆 ¡Número ganador: ${p.winner}! «${p.title}» · ${location.href}` }).catch(() => {})}>↗ Compartir</button>}
          <a href={clip.url} download={clip.file.name} className="rounded-xl px-4 py-2.5 bg-white/10 border border-borde font-semibold">⬇ Guardar en el móvil</a>
          <button className="rounded-xl px-4 py-2.5 bg-white/5 border border-borde" onClick={() => setClip(null)}>Cerrar</button>
        </div>
        <p className="text-xs text-white/50 text-center max-w-xs">Al guardarlo queda en Descargas; desde ahí puedes subirlo a Instagram, TikTok o WhatsApp.</p>
      </div>)}
  </>;
}
