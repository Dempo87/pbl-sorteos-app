import { useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import Captcha, { useCaptchaKey } from '../components/Captcha';
import { Alert, Button, Card, Field, Input } from '../components/ui';

/** Acceso solo para los organizadores de la peña. No hay registro: las cuentas las crea el administrador. */
export default function Login() {
  const nav = useNavigate();
  const [params] = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const siteKey = useCaptchaKey();
  const [captcha, setCaptcha] = useState<string | null>(null);
  const [round, setRound] = useState(0);
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setError(null);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password, options: { captchaToken: captcha ?? undefined } });
    setBusy(false);
    if (error) setRound((r) => r + 1); // cada comprobación vale para un solo intento
    if (error) { setError(/invalid/i.test(error.message) ? 'Correo o contraseña incorrectos.' : /captcha/i.test(error.message) ? 'No se ha podido comprobar que no eres un robot. Espera a la marca verde y vuelve a intentarlo.' : error.message); return; }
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
          {siteKey && <Captcha siteKey={siteKey} round={round} onToken={setCaptcha} />}
          {error && <Alert>{error}</Alert>}
          <Button type="submit" variant="gold" className="w-full" disabled={busy}>{busy ? 'Entrando…' : 'Entrar'}</Button>
        </form>
        <p className="text-xs text-white/40">¿Has olvidado la contraseña? Pídesela al administrador de la peña.</p>
      </Card>
    </main>
  );
}
