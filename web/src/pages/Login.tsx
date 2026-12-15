import { useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { Alert, Button, Card, Field, Input } from '../components/ui';

/** Acceso solo para los organizadores de la peña. No hay registro: las cuentas las crea el administrador. */
export default function Login() {
  const nav = useNavigate();
  const [params] = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setError(null);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error) { setError(/invalid/i.test(error.message) ? 'Correo o contraseña incorrectos.' : error.message); return; }
    const back = params.get('volver');
    nav(back && back.startsWith('/') ? back : '/panel', { replace: true });
  };
  return (
    <main className="mx-auto max-w-sm p-4 pt-10">
      <Card className="space-y-3">
        <h1 className="font-display text-3xl">🔑 Organizadores</h1>
        <p className="text-sm text-white/60">Solo para quienes organizan los sorteos de la peña. Para comprar números o mirar un sorteo no hace falta cuenta.</p>
        <form onSubmit={submit} className="space-y-3">
          <Field label="Correo"><Input type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
          <Field label="Contraseña"><Input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
          {error && <Alert>{error}</Alert>}
          <Button type="submit" variant="gold" className="w-full" disabled={busy}>{busy ? 'Entrando…' : 'Entrar'}</Button>
        </form>
        <p className="text-xs text-white/40">¿Has olvidado la contraseña? Pídesela al administrador de la peña.</p>
      </Card>
    </main>
  );
}
