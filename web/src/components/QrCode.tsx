import { useMemo } from 'react';
import { qrSvg } from '../lib/qr';

export default function QrCode({ text, size = 160, className = '' }: { text: string; size?: number; className?: string }) {
  const svg = useMemo(() => { try { return qrSvg(text, size); } catch { return ''; } }, [text, size]);
  return <div className={`inline-block rounded-lg overflow-hidden bg-white ${className}`} aria-label="Código QR" dangerouslySetInnerHTML={{ __html: svg }} />;
}
