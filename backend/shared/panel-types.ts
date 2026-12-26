/* What the panel's API and its page exchange. Types and constants only: the browser loads this file too. */
import type {RequestRow, State} from './requests';

export type Role = 'admin' | 'contenido';
export type Category = 'bodas' | 'sociales' | 'corporativos';
export type Format = 'normal' | 'tall' | 'wide';

export interface Me {
	correo: string;
	rol: Role;
}
export type RequestSummary = Pick<RequestRow, 'id' | 'creada_en' | 'nombre' | 'apellido' | 'tipo_evento' | 'fecha' | 'invitados' | 'estado' | 'aviso' | 'borrada_en'>;
export interface RequestList {
	items: RequestSummary[];
	pagina: number;
	por_pagina: number;
	/** Requests that match the search, in total and by state. */
	total: number;
	conteos: Record<State, number>;
}
export interface Note {
	id: number;
	texto: string;
	autor: string;
	creada_en: string;
}
export interface RequestDetail {
	solicitud: RequestRow;
	notas: Note[];
}
export interface GalleryItem {
	id: string;
	tipo: 'foto' | 'video';
	categoria: Category;
	formato: Format;
	/** Keys in R2: the panel serves them at /media/<key>. */
	r2_grande: string | null;
	r2_pequena: string | null;
	ancho: number | null;
	alto: number | null;
	youtube_id: string | null;
	titulo_es: string;
	titulo_en: string;
	alt_es: string;
	alt_en: string;
	orden: number;
	visible: boolean;
}
export interface Settings {
	correo_destino: string | null;
	meses_conservacion: number | null;
}
export interface ApiError {
	error: {codigo: string; mensaje: string};
}
