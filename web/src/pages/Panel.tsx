import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { createRaffle, errorMessage, listRaffles, myOrganizations } from '../lib/api';
import { supabase } from '../lib/supabase';
import { PENA_ORG } from '../lib/brand';
import { raffleStatusLabel, type Organization, type Raffle } from '../lib/types';
import { Alert, Button, Card, Input, Spinner } from '../components/ui';
import { OwnerHint, OwnerLongPress } from '../lib/ownerDelete';

/** Panel de los organizadores de la peña: sus sorteos y crear uno nuevo. */
export default function Panel() {
  const nav = useNavigate();
  const [org, setOrg] = useState<Organization | null>(null);
  const [raffles, setRaffles] = useState<Raffle[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [gone, setGone] = useState<string[]>([]);

  useEffect(() => {
    (async () => {
      try {
        const o = (await myOrganizations()).find((x) => x.id === PENA_ORG) ?? null;
        setOrg(o);
        setRaffles(o ? await listRaffles(o.id) : []);
      } catch (e) { setError(errorMessage(e)); }
    })();
  }, []);

  const create = async (e: FormEvent) => {
    e.preventDefault(); setError(null);
    if (!org) return;
    if (!name.trim()) { setError('Ponle un nombre al sorteo.'); return; }
    try { nav(`/panel/sorteo/${await createRaffle({ name: name.trim(), organization_id: org.id })}`); }
    catch (err) { setError(errorMessage(err)); }
  };

  if (!raffles && !error) return <Spinner />;
  return (
    <main className="mx-auto max-w-3xl p-4 pb-24 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="font-display text-3xl">⚙️ Panel</h1>
        <button className="text-sm text-white/60 underline" onClick={async () => { await supabase.auth.signOut(); nav('/'); }}>Salir</button>
      </div>
      {!org && raffles && <Alert kind="warn">Tu cuenta aún no es organizadora de la peña. Pide al administrador que te dé permiso.</Alert>}
      {org && (
        <Card className="space-y-3">
          <h2 className="font-display text-2xl">🎟 Nuevo sorteo</h2>
          <form onSubmit={create} className="space-y-3">
            <Input required placeholder="Nombre (ej.: Sorteo PBL 2026)" value={name} onChange={(e) => setName(e.target.value)} />
            <Button type="submit" variant="gold" className="w-full">Crear sorteo</Button>
          </form>
          <p className="text-xs text-white/50">Después pones el premio, la fecha, los números vendidos en papel y la venta online.</p>
        </Card>
      )}
      {error && <Alert>{error}</Alert>}
      {raffles && raffles.length > 0 && (
        <Card className="space-y-2">
          <h2 className="font-display text-2xl">Sorteos de la peña</h2>
          <OwnerHint />
          <ul className="space-y-2">
            {raffles.filter((r) => !(r as Raffle & { deleted_at?: string | null }).deleted_at && !gone.includes(r.id)).map((r) => (
              <li key={r.id}>
                <OwnerLongPress id={r.id} name={r.name} onDeleted={(id) => setGone((g) => [...g, id])}>
                <Link to={`/panel/sorteo/${r.id}`} className="flex items-center justify-between gap-2 rounded-xl bg-noche border border-borde px-3 py-2.5">
                  <span className="min-w-0"><b className="block truncate">{r.name}</b>
                    <span className="text-xs text-white/50">{r.draw_date ? new Date(r.draw_date).toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' }) : 'Sin fecha'}{r.is_published ? '' : ' · sin publicar'}</span></span>
                  <span className="text-xs rounded-full bg-white/10 px-2 py-0.5 shrink-0">{raffleStatusLabel(r)}</span>
                </Link>
                </OwnerLongPress>
              </li>))}
          </ul>
        </Card>
      )}
    </main>
  );
}
