import type { Species } from './types';

/**
 * Normativa de pesca recreativa en Andalucía, especie por especie.
 * Cada dato sale del texto oficial, nunca de memoria. Al cambiar algo, cambia también REVIEWED.
 * Fuentes: ver RULE_SOURCES y docs/normativa.md.
 */
export const REVIEWED = '29 de diciembre de 2026';

export interface SpeciesRule {
  /** Talla mínima en el Golfo de Cádiz (Atlántico). */
  golfo?: string;
  /** Talla mínima en el Mediterráneo. */
  med?: string;
  /** Talla mínima en río y embalse. */
  rio?: string;
  season?: string;
  /** Dónde pide la Junta declarar la captura (Decreto 205/2023, anexo III). */
  declare?: 'ambas' | 'golfo' | 'mediterraneo';
  /** Especie del anexo II del RD 347/2011: PescaREC siempre, y permiso desde barco. */
  special?: true;
  notes?: string[];
}

const BARBO: SpeciesRule = { season: 'Del 1 de julio al 25 de febrero. El resto del año, veda.', notes: ['Captura y suelta obligatoria: devuélvelo al agua en el momento.'] };
const FUERA_DE_ZONA = 'Fuera de las zonas autorizadas no se puede devolver al agua: hay que sacrificarlo en el momento.';
const SOLO_MUERTO = 'Solo se puede transportar muerto.';
const INVASORA: SpeciesRule = { notes: ['No está en la lista de especies que se pueden pescar en Andalucía.', 'Si cae por accidente, no lo devuelvas al agua: sacrifícalo en el momento y retíralo.', SOLO_MUERTO] };

export const RULES: Record<string, SpeciesRule> = {
  // ---------- Agua dulce: Orden de 13 de enero de 2023 ----------
  'barbo-gitano': BARBO,
  'barbo-comizo': BARBO,
  'boga-guadiana': { season: 'Del 1 de mayo al 31 de enero. El resto del año, veda.', notes: ['Captura y suelta obligatoria: devuélvela al agua en el momento.'] },
  'trucha-comun': { season: 'Del 1 de mayo al 15 de octubre. En las aguas libres del río Zumeta, del 1 de abril al 30 de septiembre; los cotos compartidos con Castilla-La Mancha tienen fechas propias.', notes: ['Captura y suelta obligatoria: devuélvela al agua en el momento.', 'Solo en cotos de trucha común y aguas trucheras que no sean refugio de pesca.', 'Una sola caña y cebo artificial sin muerte, con un anzuelo sin flecha.'] },
  'black-bass': { season: 'Todo el año.', notes: ['Solo en las aguas que la Junta tiene autorizadas para esta especie.', FUERA_DE_ZONA, SOLO_MUERTO] },
  lucio: { season: 'Todo el año.', notes: ['Solo en las aguas que la Junta tiene autorizadas para esta especie.', FUERA_DE_ZONA, SOLO_MUERTO] },
  carpa: { season: 'Todo el año.', notes: ['Prohibida en aguas trucheras y refugios de pesca, salvo algunos embalses como Canales, Quéntar, Bermejales, Béznar, Tranco de Beas, Francisco Abellán, La Bolera y San Clemente.', FUERA_DE_ZONA, SOLO_MUERTO] },
  carpin: { season: 'Todo el año.', notes: ['Se puede en todas las aguas libres, menos en aguas trucheras y refugios de pesca.', SOLO_MUERTO] },
  'trucha-arcoiris': { season: 'La que marque cada coto, igual que el cupo.', notes: ['Solo en los cotos de trucha arcoíris.', 'Si la pescas fuera de esos cotos, sacrifícala en el momento: no se devuelve al agua.', SOLO_MUERTO] },
  lucioperca: INVASORA,
  siluro: INVASORA,
  'pez-sol': INVASORA,
  alburno: INVASORA,
  'pez-gato': INVASORA,
  gambusia: INVASORA,
  gobio: { notes: ['No está en la lista de especies que se pueden pescar en Andalucía.', 'La orden no lo nombra ni dice qué hacer si cae por accidente: pregunta a la Junta.'] },

  // ---------- Mar ----------
  lisas: { golfo: '20 cm', med: '16 cm', rio: '25 cm', declare: 'ambas' },
  dorada: { golfo: '19 cm', med: '20 cm', declare: 'ambas' },
  sargo: { med: '23 cm', declare: 'ambas' },
  'sargo-picudo': { med: '18 cm', declare: 'ambas' },
  'sargo-breado': { med: '15 cm', declare: 'ambas' },
  mojarra: { med: '18 cm', declare: 'ambas' },
  raspallon: { med: '12 cm', declare: 'ambas' },
  herrera: { med: '20 cm', declare: 'golfo' },
  salema: { golfo: '15 cm', med: '15 cm' },
  oblada: { declare: 'golfo' },
  boga: { golfo: '11 cm', med: '11 cm', declare: 'golfo' },
  chopa: { golfo: '23 cm', declare: 'golfo' },
  breca: { med: '15 cm', declare: 'ambas' },
  aligote: { med: '17 cm' },
  besugo: { golfo: '33 cm', med: 'Pesca recreativa prohibida', special: true, notes: ['Prohibido en el mar de Alborán, que va del Estrecho a Almería.', 'La prohibición es del reglamento europeo de 2026, que se renueva cada enero.'] },
  pargo: { golfo: '15 cm', med: '18 cm', declare: 'ambas' },
  urta: { declare: 'golfo' },
  denton: { declare: 'ambas' },
  sama: { declare: 'ambas' },
  lubina: { golfo: '36 cm', med: '25 cm', rio: '36 cm', declare: 'ambas', special: true },
  baila: { rio: '36 cm', declare: 'ambas', notes: ['Los 36 cm valen en río, embalse y marisma sin marea.'] },
  corvina: { declare: 'mediterraneo' },
  verrugato: {},
  lenguado: { golfo: '24 cm', med: '20 cm', special: true },
  salmonete: { golfo: '15 cm', med: '11 cm' },
  serrano: {},
  vaquilla: {},
  mero: { med: '45 cm', notes: ['Esta ficha es del mero común. En aguas interiores del Mediterráneo andaluz están prohibidos el mero dentón y el falso abadejo: si dudas, suéltalo.'] },
  cabracho: { declare: 'mediterraneo' },
  rascacio: {},
  'pez-arana': {},
  congrio: { golfo: '58 cm', declare: 'ambas' },
  morena: {},
  'pez-ballesta': {},
  pejerrey: {},
  doncella: {},
  fredi: {},
  raya: { notes: ['En aguas interiores de Andalucía están prohibidas, entre otras, la raya mosaico, la falsa vela, la raya látigo (chucho), el águila marina, las tremielgas y las mantas.', 'Si no estás seguro de cuál es, suéltala.'] },
  caballa: { golfo: '20 cm', med: '18 cm' },
  jurel: { golfo: '15 cm', med: '15 cm' },
  anjova: { declare: 'golfo' },
  'palometa-blanca': { declare: 'mediterraneo' },
  lecha: {},
  'pez-limon': {},
  bonito: { declare: 'mediterraneo' },
  melva: { declare: 'golfo' },
  barracuda: { declare: 'golfo', notes: ['En aguas exteriores solo está autorizado el espetón (Sphyraena sphyraena).'] },
  aguja: { golfo: '25 cm', med: '25 cm' },
  'pez-sable': {},
  'atun-rojo': { season: 'Solo mientras está abierta: en 2026, desde el 16 de junio, y se cerró ese mismo mes. Con la pesquería cerrada no vale ni la captura y suelta.', special: true, notes: ['Solo captura y suelta, y con autorización específica.', 'Mira las fechas del año antes de salir: cambian y pueden cerrar en días.'] },
  choco: { declare: 'golfo', notes: ['Si solo coges cefalópodos, máximo 6 piezas por licencia y día.', 'Se marca cortando una de las aletas.'] },
  calamar: { declare: 'ambas', notes: ['Si solo coges cefalópodos, máximo 6 piezas por licencia y día.', 'No puedes poner luces tuyas para atraerlo.', 'Se marca cortando una de las aletas.'] },
  blenio: {},
};

const MUST_RELEASE = new Set(['barbo-gitano', 'barbo-comizo', 'boga-guadiana', 'trucha-comun', 'atun-rojo']);

/** Qué pasa con el pez al registrarlo: lo prohibido y lo de captura y suelta se libera; las invasoras no vuelven al agua. */
export function catchFate(s: Species | undefined): 'liberado' | 'retirado' | null {
  if (!s) return null;
  if (RULES[s.id] === INVASORA) return 'retirado';
  return s.legal === 'protegida' || MUST_RELEASE.has(s.id) ? 'liberado' : null;
}

export const FATE_LABEL = { liberado: 'Liberado', retirado: 'Retirado del agua' };
export const FATE_HELP = {
  liberado: 'Hay que soltarlo en el momento: foto rápida y al agua. Se guardará como «Liberado».',
  retirado: 'Es invasora: no se devuelve al agua. Se guardará como «Retirado del agua».',
};

export const RULE_SOURCES = {
  mar: [
    { label: 'Tallas mínimas 2026, Junta de Andalucía', url: 'https://www.juntadeandalucia.es/sites/default/files/inline-files/2026/04/v1%20Tallas%20minimas%202026.pdf' },
    { label: 'Pesca recreativa en Andalucía, Decreto 205/2023', url: 'https://www.juntadeandalucia.es/boja/2023/169/1' },
    { label: 'Pesca de recreo, Real Decreto 347/2011', url: 'https://www.boe.es/buscar/act.php?id=BOE-A-2011-6099' },
  ],
  dulce: [
    { label: 'Vedas de río y embalse, Junta de Andalucía', url: 'https://www.juntadeandalucia.es/medioambiente/portal/web/caza-y-pesca/pesca-continental/vedas-periodos-habiles' },
  ],
};
