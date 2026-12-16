import { useEffect, useState } from 'react';
import { mediaUrl } from '../lib/supabase';
import { raffleTrust, sponsorsOf, type Sponsor } from '../lib/extra';

/** Patrocinadores como logos pequeños abajo en el centro de la pantalla en directo, sin tapar el sorteo. */
export default function SponsorLogos({ raffleId, token }: { raffleId: string; token?: string | null }) {
  const [list, setList] = useState<Sponsor[]>([]);
  useEffect(() => { raffleTrust(raffleId, token).then((t) => setList(sponsorsOf(t.sponsor))).catch(() => {}); }, [raffleId, token]);
  if (!list.length) return null;
  return (
    <div className="pointer-events-none fixed bottom-2 left-16 right-16 z-30 flex justify-center">
      <div className="pointer-events-auto flex max-w-full items-center gap-2 overflow-x-auto rounded-full bg-black/45 px-3 py-1.5 backdrop-blur-sm">
        <span className="shrink-0 text-[9px] uppercase tracking-widest text-white/50">Patrocinan</span>
        {list.map((s, k) => {
          const href = s.url ? (s.url.startsWith('http') ? s.url : `https://${s.url}`) : undefined;
          const inner = s.logo_path
            ? <img src={mediaUrl(s.logo_path) ?? ''} alt={s.name} title={s.name} className="h-8 w-8 rounded-md bg-white object-contain" />
            : <span className="whitespace-nowrap text-xs text-white/80">{s.name}</span>;
          return href ? <a key={k} href={href} target="_blank" rel="noreferrer" className="shrink-0">{inner}</a> : <span key={k} className="shrink-0">{inner}</span>;
        })}
      </div>
    </div>
  );
}
