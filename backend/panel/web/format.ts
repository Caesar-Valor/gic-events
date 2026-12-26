import type {State} from '../../shared/requests';
import es from '../../../src/i18n/es.json';

const dateTime = new Intl.DateTimeFormat('es', {timeZone: 'America/Santo_Domingo', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true});
const shortDate = new Intl.DateTimeFormat('es', {timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric'});

export const when = (iso: string) => dateTime.format(new Date(iso));
export const eventDate = (iso: string | null) => (iso ? shortDate.format(new Date(`${iso}T00:00:00Z`)) : 'Sin fecha');
export const count = (n: number, one: string, many: string) => `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`;
export const eventLabel = (type: string) => (es.request.eventTypes as Record<string, string>)[type] ?? type;

export const STATE_LABELS: Record<State, string> = {nueva: 'Nueva', contactada: 'Contactada', cotizada: 'Cotizada', cerrada: 'Cerrada', descartada: 'Descartada'};
export const STATE_LIST = Object.keys(STATE_LABELS) as State[];
export const CATEGORY_LABELS = {bodas: 'Bodas', sociales: 'Eventos sociales', corporativos: 'Corporativos'} as const;
export const FORMAT_LABELS = {normal: 'Normal', tall: 'Alta', wide: 'Ancha'} as const;
