import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { drawVerification, errorMessage } from '../lib/api';
import { verify } from '../lib/verify';
import type { VerificationData } from '../lib/types';
import { Card, Spinner, Button } from '../components/ui';
import { salesPublicInfo, fmtDate, type SalesPublicInfo } from '../lib/extra';

type Result = Awaited<ReturnType<typeof verify>>;

export default function Verify() {
  const { id = '' } = useParams();
  const [params] = useSearchParams();
  const token = params.get('t');
  const [data, setData] = useState<VerificationData | null>(null);
  const [res, setRes] = useState<Result | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ext, setExt] = useState<SalesPublicInfo | null>(null);

  useEffect(() => {
    salesPublicInfo(id, token).then(setExt).catch(() => {});
  }, [id, token]);
  useEffect(() => {
    if (ext?.draw_method === 'external') return;
    drawVerification(id, token)
      .then(async (d) => { setData(d); setRes(await verify(d)); })
      .catch((e) => setError(errorMessage(e)));
  }, [id, token, ext?.draw_method]);

  const download = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `verificacion-${id}.json`;
    a.click();
  };

  if (ext?.draw_method === 'external') return (
    <main className="mx-auto max-w-2xl p-4 sm:p-8 space-y-4">
      <h1 className="font-display text-4xl">Cómo se ha decidido</h1>
      <Card className="space-y-2 text-sm">
        <p>Este sorteo no lo decide la app: el ganador sale de <b>{ext.external_source || 'el sorteo oficial de la Lotería Nacional / ONCE'}</b>.</p>
        <p>La lista de números vendidos se cerró y quedó sellada (con su huella) <b>antes</b> del sorteo oficial, así que nadie pudo añadir números después.</p>
        {ext.external ? <p>Número oficial: <b className="text-dorado">{ext.external.official_number}</b>. Últimas {ext.external.digits} cifras: <b>{ext.external.matched_number}</b>.
          {' '}{ext.external.winning_number != null ? <>Número ganador: <b className="text-dorado">{ext.external.winning_number}</b>.</> : 'Ese número no se vendió: premio desierto.'}
          {' '}Publicado el {fmtDate(ext.external.entered_at)}.
          {ext.external.reference_url && <> <a className="text-dorado underline" href={ext.external.reference_url} target="_blank" rel="noreferrer">Ver resultado oficial</a></>}</p>
          : <p>Aún no se ha publicado el resultado oficial.</p>}
      </Card>
    </main>
  );

  return (
    <main className="mx-auto max-w-2xl p-4 sm:p-8 space-y-4">
      <h1 className="font-display text-4xl">Verificación del sorteo</h1>
      <div className="text-white/70 text-sm space-y-2">
        <p>
          Este sorteo se puede comprobar de forma <b>independiente</b>. Tu propio dispositivo repite el cálculo con los
          datos que quedaron <b>sellados antes de empezar</b> y confirma que salen exactamente los mismos números.
        </p>
        <p>
          Así nadie tiene que creer en la palabra de nadie: ni el organizador ni la plataforma pudieron cambiar la
          lista de participantes ni elegir el resultado.
        </p>
      </div>
      {error && <Card><p className="text-white/80">{error}</p></Card>}
      {!error && !res && <Spinner label="Comprobando…" />}
      {res && data && (
        <>
          <Card className={res.ok ? 'border-emerald-700' : 'border-red-700'}>
            <p className={`font-display text-3xl ${res.ok ? 'text-emerald-300' : 'text-red-300'}`}>
              {res.ok ? '✔ Sorteo limpio y verificado' : '✘ La verificación ha fallado'}
            </p>
            {res.ok && (
              <p className="text-sm text-white/70 mt-1">
                La lista no se tocó después de cerrarla y el resultado no pudo elegirse a mano.
              </p>
            )}
            <ul className="mt-3 space-y-2">
              {res.checks.map((c) => (
                <li key={c.label} className="text-sm">
                  <span className={c.ok ? 'text-emerald-300' : 'text-red-300'}>{c.ok ? '✔' : '✘'}</span> {c.label}
                  {c.detail && <span className="block text-xs text-white/40 break-all pl-5">{c.detail}</span>}
                </li>
              ))}
            </ul>
          </Card>
          {res.invalidated.length > 0 && (
            <Card>
              <p className="font-semibold">Reaperturas de la lista</p>
              <p className="text-xs text-white/50 mb-2">Por transparencia, se muestra qué habría salido con cada lista anulada.</p>
              {res.invalidated.map((x) => (
                <p key={x.version} className="text-sm">v{x.version} · «{x.reason}» · habría salido: {x.wouldHaveBeen.join(', ')}</p>
              ))}
            </Card>
          )}
          <Button variant="ghost" onClick={download}>Descargar datos de verificación (JSON)</Button>
          <p className="text-xs text-white/40">
            También puedes comprobarlo con el verificador independiente: <code>node verificar-sorteo.mjs archivo.json</code>
          </p>
        </>
      )}
    </main>
  );
}
