import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { Alert, Button, Card, Input } from './ui';

/** Si la cuenta tiene verificación en dos pasos y la sesión aún no la ha pasado, pide el código. */
export function AalGate() {
  const [need, setNeed] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const check = async () => {
    try {
      const { data } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (data?.currentLevel === 'aal1' && data.nextLevel === 'aal2') {
        const f = await supabase.auth.mfa.listFactors();
        setNeed(f.data?.totp.find((x) => x.status === 'verified')?.id ?? null);
      } else setNeed(null);
    } catch { setNeed(null); }
  };
  useEffect(() => {
    void check();
    const { data } = supabase.auth.onAuthStateChange(() => { void check(); });
    return () => data.subscription.unsubscribe();
  }, []);
  if (!need) return null;
  return (
    <div className="fixed inset-0 z-[100] grid place-items-center bg-black/80 p-4">
      <Card className="max-w-sm w-full space-y-3">
        <h2 className="font-display text-2xl">🔐 Código de verificación</h2>
        <p className="text-sm text-white/70">Escribe el código de 6 cifras de tu app de verificación.</p>
        <Input autoFocus inputMode="numeric" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} placeholder="123456" />
        <Button onClick={async () => {
          const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: need, code });
          if (error) { setErr('Código incorrecto.'); return; }
          setCode(''); setErr(null); setNeed(null); window.location.reload();
        }}>Entrar</Button>
        <button className="block w-full text-center text-sm text-white/60 underline" onClick={() => supabase.auth.signOut().then(() => setNeed(null))}>Cerrar sesión</button>
        {err && <Alert>{err}</Alert>}
      </Card>
    </div>);
}
