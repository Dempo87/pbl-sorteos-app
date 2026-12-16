import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { drawVerification, errorMessage, publicState } from '../lib/api';
import { mediaUrl } from '../lib/supabase';
import { verify } from '../lib/verify';
import { fmtDate, raffleExtras, sponsorsOf, raffleTrust, salesPublicInfo, type RaffleExtras, type RaffleTrust, type SalesPublicInfo } from '../lib/extra';
import { jurisdictionByCode, jurisdictionForProvince, legalText } from '../lib/jurisdictions';
import type { PublicState, VerificationData } from '../lib/types';
import { STATUS_LABEL } from '../lib/types';
import { Alert, Button, Spinner } from '../components/ui';
import QrCode from '../components/QrCode';

/** Acta del sorteo: documento imprimible (o «Guardar como PDF») con todo lo necesario para comprobarlo. */
export default function ActaPage() {
  const { id = '' } = useParams();
  const [params] = useSearchParams();
  const token = params.get('t');
  const [st, setSt] = useState<PublicState | null>(null);
  const [vd, setVd] = useState<VerificationData | null>(null);
  const [ext, setExt] = useState<RaffleExtras | null>(null);
  const [sales, setSales] = useState<SalesPublicInfo | null>(null);
  const [ok, setOk] = useState<boolean | null>(null);
  const [trust, setTrust] = useState<RaffleTrust | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    publicState(id, token).then(setSt).catch((e) => setError(errorMessage(e)));
    raffleExtras(id, token).then(setExt).catch(() => {});
    raffleTrust(id, token).then(setTrust).catch(() => {});
    salesPublicInfo(id, token).then((s) => {
      setSales(s);
      if (s.draw_method !== 'external') drawVerification(id, token).then(async (v) => { setVd(v); setOk((await verify(v)).ok); }).catch(() => {});
    }).catch(() => {});
  }, [id, token]);

  if (error) return <main className="p-6"><Alert>{error}</Alert></main>;
  if (!st) return <Spinner />;
  const tq = token ? `?t=${token}` : '';
  const verifyUrl = `${location.origin}/s/${id}/verificar${tq}`;
  const ranked = ext?.prizes_mode === 'ranked';
  const nPrizes = ranked ? ext!.prize_items.length : 1;
  const done = st.status === 'drawn' || st.status === 'archived';

  return (
    <main className="mx-auto max-w-3xl p-4 sm:p-8 print:p-0 print:max-w-none">
      <div className="flex gap-2 mb-4 print:hidden">
        <Button variant="gold" className="ml-auto" onClick={() => window.print()}>Imprimir / Guardar PDF</Button>
      </div>
      <article className="bg-white text-neutral-900 rounded-2xl p-6 sm:p-10 shadow-xl print:shadow-none print:rounded-none text-[13px] leading-relaxed">
        <header className="flex items-start gap-4 border-b-2 border-neutral-800 pb-4">
          {st.logo_path && <img src={mediaUrl(st.logo_path) ?? ''} alt="" className="h-16 w-16 object-contain" />}
          <div className="flex-1">
            <p className="uppercase tracking-widest text-xs text-neutral-500">{st.organization_name}</p>
            <h1 className="text-2xl font-bold">Acta del sorteo</h1>
            <p className="text-lg">{st.name}</p>
          </div>
          <div className="text-center">
            <QrCode text={verifyUrl} size={96} />
            <p className="text-[9px] text-neutral-500">Escanea para comprobarlo</p>
          </div>
        </header>

        <section className="mt-4 grid grid-cols-2 gap-x-6 gap-y-1">
          <p><b>Premio:</b> {ranked ? `${nPrizes} premios por puestos` : st.prize}{st.prize_value != null && ` (valor ${Number(st.prize_value).toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })})`}</p>
          <p><b>Fecha prevista:</b> {fmtDate(st.draw_date)}</p>
          <p><b>Números en juego:</b> {vd ? vd.snapshot.participant_count : st.participant_count ?? '—'}</p>
          <p><b>Estado:</b> {done ? 'Sorteo realizado' : 'Pendiente'}</p>
          {sales?.legal_authorization && <p className="col-span-2"><b>Autorización:</b> {sales.legal_authorization}</p>}
        </section>

        {trust && (
          <section className="mt-4">
            <h2 className="font-bold uppercase text-xs tracking-wider border-b border-neutral-300 mb-1">Marco legal y responsabilidades</h2>
            {(() => {
              const j = jurisdictionByCode(trust.jurisdiction_code) ?? jurisdictionForProvince(trust.org_province);
              return <><p><b>Lugar:</b> {[trust.org_city, j?.name ?? trust.org_province].filter(Boolean).join(', ') || '—'}. {legalText(j, trust.sales_enabled, trust.legal_authorization)}</p>
                {trust.sales_enabled && j?.note && <p className="text-[11px] text-neutral-600">{j.note}</p>}</>;
            })()}
            <p>{trust.commitment_at ? `El organizador aceptó el compromiso de entrega del premio el ${fmtDate(trust.commitment_at)}.` : 'El organizador es el único responsable del premio y de su entrega.'}
              {' '}{st.organization_name} ha realizado {trust.reputation.raffles_drawn} sorteo(s) y entregado {trust.reputation.prizes_delivered} premio(s) en PBL Sorteos.</p>
            {sponsorsOf(trust.sponsor).map((s, k) => <p key={k}><b>Patrocinador:</b> {s.name}{s.message ? ` — ${s.message}` : ''}</p>)}
            <p className="text-[10px] text-neutral-500">PBL Sorteos es una herramienta técnica: no organiza el sorteo, no cobra las papeletas ni custodia los premios. Esta acta y su registro pueden aportarse como prueba ante la autoridad de juego o de consumo.</p>
          </section>
        )}

        {ranked && ext && (
          <section className="mt-4">
            <h2 className="font-bold uppercase text-xs tracking-wider border-b border-neutral-300 mb-1">Premios</h2>
            <ol className="list-decimal pl-5">{ext.prize_items.map((p, i) => <li key={i}>{p.title}{p.value != null && ` · ${p.value} €`}</li>)}</ol>
          </section>
        )}

        <section className="mt-4">
          <h2 className="font-bold uppercase text-xs tracking-wider border-b border-neutral-300 mb-1">Procedimiento</h2>
          {sales?.draw_method === 'external' ? (
            <p>El ganador se determina con {sales.external_source || 'el sorteo oficial de la Lotería Nacional / ONCE'}: gana el número que coincide con las últimas cifras del número premiado.
              La lista de números vendidos se cerró y selló antes del sorteo oficial.
              {sales.external && <> Número oficial: <b>{sales.external.official_number}</b> → número {sales.external.matched_number}{sales.external.winning_number == null ? ' (no vendido: premio desierto)' : sales.external.winning_number !== sales.external.matched_number ? ` (no vendido; gana el siguiente vendido, ${sales.external.winning_number})` : ''}.</>}</p>
          ) : (
            <p>Sorteo electrónico verificable. Al cerrar la lista se publicó su huella (SHA-256) y el compromiso de la semilla de azar; al terminar se reveló la semilla.
              Con esos datos cualquiera puede recalcular el resultado (algoritmo PBL-DRAW-v1: Fisher-Yates con HMAC-SHA256).</p>
          )}
        </section>

        {done && (
          <section className="mt-4">
            <h2 className="font-bold uppercase text-xs tracking-wider border-b border-neutral-300 mb-1">Resultado</h2>
            <table className="w-full">
              <thead className="text-left text-neutral-500 text-xs"><tr><th>Orden</th><th>Número</th><th>Condición</th><th>Extraído</th></tr></thead>
              <tbody>
                {st.results.map((r) => (
                  <tr key={r.order} className="border-t border-neutral-200">
                    <td className="py-1">{r.order}.º</td>
                    <td className="font-bold text-lg">{r.number}</td>
                    <td>{r.order <= nPrizes ? (ranked ? `${r.order}.º premio · ${ext!.prize_items[r.order - 1]?.title}` : 'Ganador') : `Suplente ${r.order - nPrizes}`}
                      <span className="text-neutral-500"> · {STATUS_LABEL[r.status]}</span></td>
                    <td className="text-xs text-neutral-500">{vd?.extraction_times[r.order - 1] ? fmtDate(vd.extraction_times[r.order - 1]) : ''}</td>
                  </tr>))}
              </tbody>
            </table>
          </section>
        )}

        {vd && (
          <section className="mt-4 text-[11px] break-all">
            <h2 className="font-bold uppercase text-xs tracking-wider border-b border-neutral-300 mb-1">Datos de verificación</h2>
            <p><b>Lista cerrada:</b> {fmtDate(vd.snapshot.closed_at)} · versión {vd.snapshot.version}</p>
            <p><b>Huella de la lista:</b> {vd.snapshot.sha256_hash}</p>
            <p><b>Compromiso del azar:</b> {vd.snapshot.seed_commitment}</p>
            <p><b>Semilla revelada:</b> {vd.seed_hex}</p>
            <p><b>Inicio / fin:</b> {fmtDate(vd.started_at)} — {fmtDate(vd.completed_at)}</p>
            {vd.invalidated_snapshots.length > 0 && <p><b>Listas reabiertas antes del sorteo:</b> {vd.invalidated_snapshots.length} (con sus semillas publicadas)</p>}
            <p className="mt-1 text-sm">{ok == null ? 'Comprobando…' : ok ? '✔ Comprobado en este dispositivo: el resultado coincide.' : '✖ La comprobación no coincide.'}</p>
          </section>
        )}

        <footer className="mt-6 pt-3 border-t border-neutral-300 text-[10px] text-neutral-500 flex justify-between">
          <span>Generada el {fmtDate(new Date().toISOString())}</span>
          <span>{verifyUrl}</span>
        </footer>
      </article>
    </main>
  );
}
