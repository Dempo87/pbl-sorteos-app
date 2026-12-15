// Marco legal de cada sorteo: comunidad autónoma (España) u otro país.
// Texto orientativo: la responsabilidad de cumplir la normativa es del organizador.

export interface Jurisdiction { code: string; name: string; provinces?: string[]; authority: string; note?: string; law?: string; url?: string }

export const JURISDICTIONS: Jurisdiction[] = [
  { code: 'ES-AN', name: 'Andalucía', provinces: ['Almería', 'Cádiz', 'Córdoba', 'Granada', 'Huelva', 'Jaén', 'Málaga', 'Sevilla'], authority: 'Junta de Andalucía (órgano competente en materia de juego)' , law: 'Reglamento de Rifas, Tómbolas y Combinaciones Aleatorias de Andalucía (Decreto 325/1988)'},
  { code: 'ES-AR', name: 'Aragón', provinces: ['Huesca', 'Teruel', 'Zaragoza'], authority: 'Gobierno de Aragón (órgano competente en materia de juego)' , law: 'Ley 2/2000, del Juego de la Comunidad Autónoma de Aragón', note: 'Tasa fiscal sobre rifas y tómbolas: 20 % del importe total de los boletos ofrecidos (10 % si las organiza una entidad sin ánimo de lucro).', url: 'https://www.aragon.es/tramitador/-/tramite/gestion-de-autorizaciones-para-rifas-y-sorteos-y-comunicacion-de-combinaciones-aleatorias/autorizacion-de-rifas-y-tombolas'},
  { code: 'ES-AS', name: 'Asturias', provinces: ['Asturias'], authority: 'Principado de Asturias (órgano competente en materia de juego)' },
  { code: 'ES-IB', name: 'Illes Balears', provinces: ['Baleares'], authority: 'Govern de les Illes Balears (órgano competente en materia de juego)' , note: 'La autorización la resuelve la Consejería de Empresa, Autónomos y Energía; plazo máximo de resolución: 1 mes. Se tramita por vía electrónica.', url: 'https://www.caib.es/seucaib/es/200/personas%20/tramites/tramite/1448378'},
  { code: 'ES-CN', name: 'Canarias', provinces: ['Las Palmas', 'Santa Cruz de Tenerife'], authority: 'Gobierno de Canarias (órgano competente en materia de juego)' , note: 'Autorización del Servicio de Gestión del Juego (Viceconsejería de Administraciones y Transparencia). Las rifas se clasifican en de beneficencia, de utilidad pública y de interés particular. Plazo de resolución: 3 meses (silencio desestimatorio). Además se autoliquida la tasa fiscal sobre el juego.', url: 'https://sede.gobiernodecanarias.org/sede/tramitador/tramites/2214'},
  { code: 'ES-CB', name: 'Cantabria', provinces: ['Cantabria'], authority: 'Gobierno de Cantabria (órgano competente en materia de juego)' },
  { code: 'ES-CL', name: 'Castilla y León', provinces: ['Ávila', 'Burgos', 'León', 'Palencia', 'Salamanca', 'Segovia', 'Soria', 'Valladolid', 'Zamora'], authority: 'Junta de Castilla y León (órgano competente en materia de juego)' , law: 'Reglamento de rifas, tómbolas y combinaciones aleatorias con fines publicitarios de Castilla y León (Decreto 3/2025)', note: 'Las rifas y tómbolas requieren autorización preceptiva.'},
  { code: 'ES-CM', name: 'Castilla-La Mancha', provinces: ['Albacete', 'Ciudad Real', 'Cuenca', 'Guadalajara', 'Toledo'], authority: 'Junta de Comunidades de Castilla-La Mancha (órgano competente en materia de juego)' , law: 'Ley 5/2021, del Régimen Administrativo y Fiscal del Juego en Castilla-La Mancha', note: 'La celebración de rifas y tómbolas requiere autorización administrativa previa; los organizadores se inscriben en el Registro General de Juegos y Apuestas.'},
  { code: 'ES-CT', name: 'Cataluña', provinces: ['Barcelona', 'Girona', 'Lleida', 'Tarragona'], authority: 'Generalitat de Catalunya (órgano competente en materia de juego)' , law: 'Reglamento de rifas, tómbolas y combinaciones aleatorias (Decreto 397/2011)', note: 'Necesitan autorización las rifas y tómbolas cuyos premios superan los 3.000 €; las tómbolas de fiestas locales las autoriza el ayuntamiento.', url: 'https://tramits.gencat.cat/es/tramits/tramits-temes/Autoritzacio-de-rifes-i-tomboles'},
  { code: 'ES-VC', name: 'Comunitat Valenciana', provinces: ['Alicante', 'Castellón', 'Valencia'], authority: 'Generalitat Valenciana (órgano competente en materia de juego)' , law: 'Ley 1/2020, de regulación del juego y de prevención de la ludopatía en la Comunitat Valenciana; Decreto 129/1989 de rifas, tómbolas y combinaciones aleatorias'},
  { code: 'ES-EX', name: 'Extremadura', provinces: ['Badajoz', 'Cáceres'], authority: 'Junta de Extremadura (órgano competente en materia de juego)' },
  { code: 'ES-GA', name: 'Galicia', provinces: ['A Coruña', 'Lugo', 'Ourense', 'Pontevedra'], authority: 'Xunta de Galicia (órgano competente en materia de juego)' },
  { code: 'ES-MD', name: 'Comunidad de Madrid', provinces: ['Madrid'], authority: 'Comunidad de Madrid (órgano competente en materia de juego)' , law: 'Ley 6/2001, del Juego de la Comunidad de Madrid', note: 'Las rifas y tómbolas requieren autorización y devengan la tasa sobre rifas, tómbolas, apuestas y combinaciones aleatorias (modelo 042).'},
  { code: 'ES-MC', name: 'Región de Murcia', provinces: ['Murcia'], authority: 'Comunidad Autónoma de la Región de Murcia (la autorización y la tasa de rifas las gestiona la Agencia Tributaria de la Región de Murcia)' , note: 'Las rifas con pago requieren autorización y la tasa correspondiente; el sorteo puede vincularse a un sorteo oficial (Lotería Nacional / ONCE).'},
  { code: 'ES-NC', name: 'Navarra', provinces: ['Navarra'], authority: 'Gobierno de Navarra (órgano competente en materia de juego)' },
  { code: 'ES-PV', name: 'País Vasco', provinces: ['Álava', 'Gipuzkoa', 'Bizkaia'], authority: 'Gobierno Vasco (órgano competente en materia de juego)' },
  { code: 'ES-RI', name: 'La Rioja', provinces: ['La Rioja'], authority: 'Gobierno de La Rioja (órgano competente en materia de juego)' , law: 'Ley 5/1999, reguladora del Juego y Apuestas de La Rioja; tasa regulada en la Ley 10/2017'},
  { code: 'ES-CE', name: 'Ceuta', provinces: ['Ceuta'], authority: 'Ciudad Autónoma de Ceuta' },
  { code: 'ES-ML', name: 'Melilla', provinces: ['Melilla'], authority: 'Ciudad Autónoma de Melilla' },
  ...([['PT', 'Portugal'], ['FR', 'Francia'], ['IT', 'Italia'], ['DE', 'Alemania'], ['GB', 'Reino Unido'], ['US', 'Estados Unidos'],
    ['MX', 'México'], ['AR', 'Argentina'], ['CO', 'Colombia'], ['CL', 'Chile'], ['PE', 'Perú']] as const).map(([c, n]) => ({
    code: c, name: n, authority: `Autoridad competente en materia de juego de ${n}`,
    note: 'Las rifas y sorteos con pago están regulados en casi todos los países y suelen requerir permiso o estar reservados a entidades sin ánimo de lucro: consulta la normativa local antes de vender papeletas.',
  })),
  { code: 'XX', name: 'Otro país', authority: 'Autoridad competente del país donde se organiza', note: 'Consulta la normativa local sobre rifas, sorteos y loterías antes de vender papeletas.' },
];

export const jurisdictionByCode = (code?: string | null) => JURISDICTIONS.find((j) => j.code === code);
export const jurisdictionForProvince = (province?: string | null) =>
  JURISDICTIONS.find((j) => j.provinces?.some((p) => p.toLowerCase() === (province ?? '').toLowerCase()));

/** Texto del marco legal para el acta y la papeleta. */
export function legalText(j: Jurisdiction | undefined, paid: boolean, authorization?: string | null): string {
  if (!paid) return 'Sorteo sin pago por participar. El organizador es responsable de sus bases y de la entrega del premio.';
  const where = j ? (j.code === 'XX' ? 'el país donde se organiza' : j.name) : 'la comunidad autónoma donde se organiza';
  const base = `Rifa con pago por participar sujeta a la normativa de juego de ${where}` +
    (j ? `; órgano competente: ${j.authority}.` : '.') + (j?.law ? ` Normativa: ${j.law}.` : '');
  return authorization ? `${base} Autorización: ${authorization}.`
    : `${base} Las rifas con pago suelen requerir autorización previa; el organizador declara ser responsable de obtenerla.`;
}
