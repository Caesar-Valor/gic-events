import type {ApiError, GalleryItem, Me, RequestDetail, RequestList, Settings} from '../../shared/panel-types';
import type {State} from '../../shared/requests';

export type Reason = 'offline' | 'session' | 'other';

export class ApiFailure extends Error {
	constructor(
		readonly reason: Reason,
		message: string,
	) {
		super(message);
	}
}

async function call<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
	const isFile = body instanceof Blob;
	let r: Response;
	try {
		r = await fetch(`/api${path}`, {
			method,
			// When the session ends, Cloudflare Access redirects to its entry page: it is noticed instead of followed.
			redirect: 'manual',
			signal: AbortSignal.timeout(isFile ? 60_000 : 20_000),
			...(method !== 'GET' && {headers: {'Content-Type': isFile ? body.type : 'application/json', 'X-Panel': '1'}, body: isFile ? body : JSON.stringify(body ?? {})}),
		});
	} catch {
		throw new ApiFailure('offline', 'No hay conexión. Revisa el internet y toca otra vez.');
	}
	if (r.type === 'opaqueredirect' || r.status === 401) throw new ApiFailure('session', 'Tu sesión venció. Entra otra vez.');
	const data = (await r.json().catch(() => null)) as T | ApiError | null;
	if (r.ok && data !== null) return data as T;
	throw new ApiFailure('other', (data as ApiError | null)?.error?.mensaje ?? 'Algo falló de nuestro lado. Inténtalo otra vez.');
}

export interface RequestQuery {
	q: string;
	estado: State | '';
	pagina: number;
}
const queryString = ({q, estado, pagina}: RequestQuery) => new URLSearchParams({...(q && {q}), ...(estado && {estado}), ...(pagina > 1 && {pagina: String(pagina)})}).toString();

type Items = {items: GalleryItem[]};
export type NewItem = {categoria: string} & ({tipo: 'foto'; grande: string; pequena: string; ancho: number; alto: number} | {tipo: 'video'; enlace: string});

export const api = {
	me: () => call<Me>('/yo'),
	requests: (query: RequestQuery) => call<RequestList>(`/solicitudes?${queryString(query)}`),
	csvUrl: (query: RequestQuery) => `/api/solicitudes.csv?${queryString({...query, pagina: 1})}`,
	request: (id: string) => call<RequestDetail>(`/solicitudes/${id}`),
	setState: (id: string, estado: State) => call<RequestDetail>(`/solicitudes/${id}`, 'PATCH', {estado}),
	addNote: (id: string, texto: string) => call<RequestDetail>(`/solicitudes/${id}/notas`, 'POST', {texto}),
	resend: (id: string) => call<RequestDetail>(`/solicitudes/${id}/aviso`, 'POST'),
	erase: (id: string) => call<RequestDetail>(`/solicitudes/${id}/datos`, 'DELETE'),
	gallery: () => call<Items>('/galeria'),
	uploadFile: (file: Blob) => call<{archivo: string}>('/galeria/archivos', 'POST', file),
	addItem: (item: NewItem) => call<Items>('/galeria', 'POST', item),
	changeItem: (id: string, changes: Partial<GalleryItem>) => call<Items>(`/galeria/${id}`, 'PATCH', changes),
	deleteItem: (id: string) => call<Items>(`/galeria/${id}`, 'DELETE'),
	order: (ids: string[]) => call<Items>('/galeria/orden', 'PUT', {ids}),
	settings: () => call<Settings>('/ajustes'),
	saveSettings: (s: Settings) => call<Settings>('/ajustes', 'PUT', s),
	testEmail: () => call<{ok: true}>('/ajustes/prueba', 'POST'),
};

export const asFailure = (e: unknown): ApiFailure => (e instanceof ApiFailure ? e : new ApiFailure('other', 'Algo falló. Inténtalo otra vez.'));
