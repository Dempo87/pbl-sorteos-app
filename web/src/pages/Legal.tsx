import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { APP_NAME, CONTACT_EMAIL, LEGAL_UPDATED } from '../lib/brand';

function Doc({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="mx-auto max-w-2xl p-4 sm:p-8 space-y-4 text-sm leading-relaxed text-white/80 [&_h2]:font-display [&_h2]:text-2xl [&_h2]:text-white [&_h2]:pt-3 [&_li]:ml-5 [&_li]:list-disc">
      <h1 className="font-display text-4xl text-white">{title}</h1>
      <p className="text-xs text-white/50">Última actualización: {LEGAL_UPDATED}</p>
      {children}
    </main>
  );
}

export function PrivacyPage() {
  return (
    <Doc title="Política de privacidad">
      <h2>Quién trata tus datos</h2>
      <p>{APP_NAME} es la app de sorteos de la Peña Bendita Locura. La peña organiza los sorteos y es responsable de los datos de quienes compran papeletas. La app la desarrolla y mantiene Dempo Studio87 ({CONTACT_EMAIL}), que solo trata los datos por cuenta de la peña.</p>
      <h2>Qué datos se recogen</h2>
      <ul>
        <li><b>Al reservar números:</b> el nombre y el teléfono o correo que escribes, los números, el importe y si está pagado. No hace falta crear cuenta.</li>
        <li><b>Organizadores:</b> el correo y la contraseña (cifrada) de las pocas personas de la peña que gestionan los sorteos.</li>
        <li><b>En tu móvil:</b> si lo marcas, tu nombre y contacto para la próxima compra, y los códigos de tus papeletas. Se guardan solo en tu navegador.</li>
        <li><b>Espectadores:</b> un identificador anónimo para contar cuántas personas ven el sorteo en directo.</li>
      </ul>
      <h2>Para qué</h2>
      <p>Para gestionar tu reserva, confirmar tu pago, saber si has ganado y contactarte para entregarte el premio. No se usan para publicidad ni se ceden a nadie.</p>
      <h2>Qué se publica</h2>
      <p>Solo los números que entran en el bombo y los números ganadores. Nunca tu nombre ni tu contacto.</p>
      <h2>Cuánto tiempo</h2>
      <p>Mientras dure el sorteo y el plazo para reclamar y entregar el premio, y después el tiempo que exija la ley. Los resultados y el registro de auditoría se conservan para que el sorteo siga pudiendo comprobarse.</p>
      <h2>Tus derechos</h2>
      <p>Puedes pedir acceder a tus datos, corregirlos o borrarlos escribiendo a {CONTACT_EMAIL}. También puedes reclamar ante la Agencia Española de Protección de Datos.</p>
      <h2>Menores</h2>
      <p>Las papeletas solo pueden comprarlas mayores de edad.</p>
      <h2>Dónde se guardan</h2>
      <p>En los servidores de Supabase en la Unión Europea, con acceso cifrado.</p>
    </Doc>
  );
}

export function TermsPage() {
  return (
    <Doc title="Condiciones de uso">
      <h2>Qué es {APP_NAME}</h2>
      <p>Una herramienta para que la Peña Bendita Locura venda las papeletas de sus sorteos y los celebre en directo de forma comprobable. La app no cobra ni guarda dinero: los pagos van directos a la peña por Bizum o transferencia.</p>
      <h2>Bases de cada sorteo</h2>
      <p>El premio, el precio, la fecha, cómo se reclama y cómo se entrega están en las bases de cada sorteo, que se ven en su página. Si algo de estas condiciones no coincide con las bases, mandan las bases.</p>
      <h2>Reservas y pagos</h2>
      <ul>
        <li>Al reservar declaras que eres mayor de edad, que tus datos son ciertos y que aceptas las bases.</li>
        <li>Una reserva sin pagar caduca en el plazo indicado y sus números vuelven a quedar libres.</li>
        <li>Solo entran en el sorteo los números pagados y confirmados por la peña.</li>
      </ul>
      <h2>Normas</h2>
      <p>Hay que respetar las <Link to="/reglas" className="text-dorado underline">normas de los sorteos</Link>. La peña puede anular reservas hechas con datos falsos o sin intención de pagar.</p>
      <h2>Responsabilidad</h2>
      <p>La peña es la única responsable del sorteo y del premio. Dempo Studio87 solo proporciona la herramienta.</p>
      <h2>Contacto</h2>
      <p>{CONTACT_EMAIL}</p>
    </Doc>
  );
}
