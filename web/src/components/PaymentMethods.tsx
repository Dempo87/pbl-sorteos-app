import { useState } from 'react';
import { euros } from '../lib/extra';
import { Field, Input, copyText } from './ui';

/** Formas de pago del organizador. La app nunca toca el dinero: solo muestra cómo pagarle. */
export interface PayMethods { paypal?: string; iban?: string; holder?: string; card_url?: string }

export const PAY_HELP = 'Puedes ofrecer varias. El dinero va directo a ti: PBL Sorteos no cobra ni guarda datos de tarjetas.';

/** ¿Hay al menos una forma de pago? (Bizum, PayPal, transferencia, enlace de pago con tarjeta u otra indicada) */
export function hasPayment(bizum: string, m: PayMethods, other: string) {
  return bizum.replace(/\D/g, '').length >= 9 || !!m.paypal?.trim() || !!m.iban?.trim() || !!m.card_url?.trim() || !!other.trim();
}

/** Valida y normaliza: PayPal.me, IBAN y enlace https de pago con tarjeta. Devuelve el texto del error o null. */
export function checkPayMethods(m: PayMethods): string | null {
  if (m.paypal?.trim() && !/^(https:\/\/)?(www\.)?paypal\.(me|com)\/\S+$/i.test(m.paypal.trim()) && !/^[\w.+-]+@[\w-]+\.[\w.-]+$/.test(m.paypal.trim()))
    return 'PayPal: pon tu enlace paypal.me/usuario o el correo de tu cuenta PayPal.';
  if (m.iban?.trim() && !/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(m.iban.replace(/\s/g, '').toUpperCase())) return 'El IBAN no parece válido (ej.: ES12 3456 7890 1234 5678 9012).';
  if (m.iban?.trim() && !m.holder?.trim()) return 'Indica el titular de la cuenta para la transferencia.';
  if (m.card_url?.trim() && !/^https:\/\/\S+\.\S+/.test(m.card_url.trim())) return 'El enlace de pago con tarjeta debe empezar por https:// (Stripe, SumUp, Revolut, tu banco…).';
  return null;
}

/** Formulario del organizador (se usa en la venta de papeletas y en otras secciones con pago). */
export function PayMethodsEditor({ value, onChange, disabled }: { value: PayMethods; onChange: (v: PayMethods) => void; disabled?: boolean }) {
  const set = (k: keyof PayMethods) => (e: { target: { value: string } }) => onChange({ ...value, [k]: e.target.value });
  return (
    <div className="space-y-2 rounded-xl bg-noche border border-borde p-3">
      <p className="text-sm font-semibold">Otras formas de pago</p>
      <p className="text-xs text-white/50">{PAY_HELP}</p>
      <Field label="🅿️ PayPal"><Input disabled={disabled} value={value.paypal ?? ''} onChange={set('paypal')} placeholder="paypal.me/tuclub o correo de PayPal" /></Field>
      <div className="grid grid-cols-2 gap-2">
        <Field label="🏦 IBAN (transferencia)"><Input disabled={disabled} value={value.iban ?? ''} onChange={set('iban')} placeholder="ES12 3456 …" /></Field>
        <Field label="Titular"><Input disabled={disabled} value={value.holder ?? ''} onChange={set('holder')} placeholder="Club Deportivo…" /></Field>
      </div>
      <Field label="💳 Enlace de pago con tarjeta" hint="Un enlace de cobro de tu banco, Stripe, SumUp, Revolut…">
        <Input disabled={disabled} value={value.card_url ?? ''} onChange={set('card_url')} placeholder="https://…" /></Field>
    </div>
  );
}

/** Lo que ve quien paga: cada forma de pago con su botón de copiar o de abrir, y el concepto. */
export function PayMethodsView({ bizum, methods, other, amount, concept }: { bizum: string | null; methods: PayMethods | null; other?: string; amount: number | null; concept: string }) {
  const [copied, setCopied] = useState<string | null>(null);
  const m = methods ?? {};
  const copy = (k: string, v: string) => { void copyText(v).then((ok) => { if (ok) { setCopied(k); setTimeout(() => setCopied(null), 1500); } }); };
  const row = (k: string, label: string, v: string) => (
    <div className="flex items-center justify-between gap-2 text-sm"><span className="text-white/60 shrink-0">{label}</span>
      <button className="font-mono text-right break-all" onClick={() => copy(k, v)}>{v} <span className="text-xs text-dorado">{copied === k ? '✔' : '⧉'}</span></button></div>);
  const paypalUrl = m.paypal?.includes('@') ? null : m.paypal ? (m.paypal.startsWith('http') ? m.paypal : `https://${m.paypal}`).replace(/\/$/, '') + (amount ? `/${amount}EUR` : '') : null;
  const any = bizum || m.paypal || m.iban || m.card_url;
  if (!any && !other) return null;
  return (
    <div className="rounded-xl bg-noche border border-dorado/50 p-3 space-y-3 text-left">
      <p className="font-semibold">Cómo pagar{amount != null && <> · <span className="text-dorado">{euros(amount)}</span></>}</p>
      {row('concepto', 'Concepto', concept)}
      {bizum && <div className="space-y-1 border-t border-borde pt-2"><p className="text-sm font-semibold">📱 Bizum</p>{row('bizum', 'Al teléfono', bizum)}</div>}
      {m.paypal && <div className="space-y-1 border-t border-borde pt-2"><p className="text-sm font-semibold">🅿️ PayPal</p>
        {paypalUrl ? <a href={paypalUrl} target="_blank" rel="noreferrer" className="block rounded-lg bg-[#0070ba] px-3 py-2 text-center text-sm font-semibold">Pagar con PayPal</a> : row('paypal', 'Enviar a', m.paypal)}</div>}
      {m.iban && <div className="space-y-1 border-t border-borde pt-2"><p className="text-sm font-semibold">🏦 Transferencia</p>
        {row('iban', 'IBAN', m.iban.replace(/\s/g, '').replace(/(.{4})/g, '$1 ').trim())}{m.holder && row('holder', 'Titular', m.holder)}</div>}
      {m.card_url && <div className="space-y-1 border-t border-borde pt-2"><p className="text-sm font-semibold">💳 Tarjeta</p>
        <a href={m.card_url} target="_blank" rel="noreferrer" className="block rounded-lg bg-white/10 border border-borde px-3 py-2 text-center text-sm font-semibold">Pagar con tarjeta ↗</a></div>}
      {other && <p className="text-sm text-white/70 border-t border-borde pt-2">{other}</p>}
      <p className="text-[11px] text-white/45">Pon siempre el concepto para que el organizador identifique tu pago. PBL Sorteos no cobra nada ni interviene en el pago.</p>
    </div>
  );
}
