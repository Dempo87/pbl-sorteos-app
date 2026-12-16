import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';

export type RulesTopic = 'all' | 'raffle';

const H = ({ children }: { children: ReactNode }) => <h3 className="font-display text-xl text-dorado pt-2">{children}</h3>;

/** Normas de los sorteos de PBL Sorteos. Las bases de cada sorteo (premio, fechas, entrega) se ven en su página. */
export function GameRules(_: { topic?: RulesTopic }) {
  return (
    <div className="space-y-2 text-sm leading-relaxed seleccionable">
      <H>🎟 Cómo se participa</H>
      <ul className="list-disc pl-5 space-y-1">
        <li>Cada sorteo tiene sus <b>bases</b> (premio, precio, fecha y entrega): están en su página, en «Bases de la rifa».</li>
        <li>Cada sorteo se vende <b>de una sola forma</b>, que indican sus bases: <b>en papel</b>, con los peñistas, o <b>en la app</b>. No se mezclan en un mismo sorteo.</li>
        <li><b>Venta en papel:</b> la peña registra en la app los números vendidos. Guarda tu papeleta: es tu justificante.</li>
        <li><b>Venta en la app:</b> los números se reservan sin crear cuenta y se pagan por Bizum o transferencia con el concepto que indica la papeleta. Una reserva sin pagar caduca a las horas indicadas y sus números vuelven a quedar libres. Guarda el código de tu papeleta digital: sirve para comprobar en «¿He ganado?» si tu número ha salido.</li>
        <li>Solo entran en el bombo los números <b>vendidos</b>: los de papel los registra la peña y los de la app, cuando se confirma el pago.</li>
      </ul>
      <H>🔒 Lista cerrada y sorteo limpio</H>
      <ul className="list-disc pl-5 space-y-1">
        <li>Antes del sorteo se cierra la lista de números y se publican los rangos que entran, con una huella digital (SHA-256) que demuestra que la lista no cambia después.</li>
        <li>Al cerrar se sella también una semilla secreta. Al terminar se publica y cualquiera puede recalcular los resultados en «Verificar».</li>
        <li>Si la lista se reabre por un error, queda a la vista el motivo y qué habría salido con la lista anterior.</li>
        <li>Pasada la fecha, el sorteo queda bloqueado: los organizadores no pueden cambiar sus datos ni aplazarlo. Los números extraídos no se pueden modificar y cualquiera puede comprobarlos en «Verificar».</li>
      </ul>
      <H>🏆 Ganador y suplentes</H>
      <ul className="list-disc pl-5 space-y-1">
        <li>Se extraen varios números en orden: el primero gana y los siguientes son suplentes.</li>
        <li>El ganador tiene el plazo que fijan las bases para reclamar. Si no lo hace, el premio pasa al siguiente número, con su propio plazo, y así hasta agotar la lista.</li>
        <li>Para cobrar hay que demostrar el número: la papeleta en papel o, si compraste en la app, la papeleta digital con su código QR.</li>
      </ul>
      <H>🛡 Conducta</H>
      <p>No se permite, y supone anular la reserva o la participación:</p>
      <ul className="list-disc pl-5 space-y-0.5">
        <li>Reservar números en nombre de otra persona sin su permiso o con datos falsos.</li>
        <li>Reservar muchos números sin intención de pagarlos.</li>
        <li>Intentar falsificar una papeleta o un justificante de pago.</li>
      </ul>
      <p>La peña puede anular una reserva o una participación que incumpla estas normas.</p>
      <p className="text-xs text-white/50 pt-2">Condiciones de uso de la app: <Link to="/condiciones" className="underline">Condiciones</Link> · <Link to="/privacidad" className="underline">Privacidad</Link>.</p>
    </div>
  );
}

/** Botón cuadrado «Normas» que abre las normas en una hoja. */
export function RulesButton(_: { topic?: RulesTopic }) {
  const [open, setOpen] = useState(false);
  return <>
    <button onClick={() => setOpen(true)} aria-label="Normas" title="Normas"
      className="flex flex-col items-center justify-center rounded-xl w-14 h-12 text-lg leading-none bg-white/5 border border-borde shrink-0">
      <span>📜</span><span className="text-[9px] mt-0.5 text-white/70">Normas</span>
    </button>
    {open && (
      <div className="fixed inset-0 z-[90] bg-black/75 flex items-end sm:items-center justify-center" onClick={() => setOpen(false)}>
        <div className="w-full max-w-2xl max-h-[88dvh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-panel border border-borde p-4 text-left" onClick={(e) => e.stopPropagation()}>
          <div className="flex items-center justify-between sticky -top-4 bg-panel py-2 -mt-2"><h2 className="font-display text-2xl">📜 Normas</h2>
            <button className="text-xl px-2" onClick={() => setOpen(false)}>✕</button></div>
          <GameRules />
        </div>
      </div>)}
  </>;
}

export default function RulesPage() {
  return (
    <main className="mx-auto max-w-3xl p-4 pb-24 space-y-3">
      <h1 className="font-display text-4xl">📜 Normas de los sorteos</h1>
      <p className="text-sm text-white/60">Cómo se participa, cómo se garantiza que el sorteo es limpio y cómo se reclama el premio.</p>
      <GameRules />
    </main>
  );
}
