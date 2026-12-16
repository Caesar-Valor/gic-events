/**
 * Placeholder gallery data, shaped like the `galeria` D1 table (phase 5 replaces it with GET /api/galeria).
 * While there is no data, the site shows the three photos of the current site plus other client photos.
 * TODO(cliente): real photos/videos and their categories (the categories below are provisional).
 */
import type {ImageMetadata} from 'astro';
import g1 from '../assets/fotos/galeria-1.png';
import g2 from '../assets/fotos/galeria-2.png';
import g3 from '../assets/fotos/galeria-3.png';
import hero from '../assets/fotos/hero-gabriela-abraham.jpg';
import catering from '../assets/fotos/servicio-catering.jpg';
import logistica from '../assets/fotos/servicio-logistica.png';

export const GALLERY_CATEGORIES = ['bodas', 'sociales', 'corporativos'] as const;
export type GalleryCategory = (typeof GALLERY_CATEGORIES)[number];

export interface GalleryItem {
	id: string;
	tipo: 'foto' | 'video';
	categoria: GalleryCategory;
	/** Local image (placeholder data); R2 key in phase 5. Videos use the YouTube thumbnail. */
	image?: ImageMetadata;
	youtube_url?: string;
	titulo_es: string;
	titulo_en: string;
	alt_es: string;
	alt_en: string;
}

export const PLACEHOLDER_GALLERY: GalleryItem[] = [
	{id: 'g1', tipo: 'foto', categoria: 'bodas', image: g1, titulo_es: 'Recepción de boda', titulo_en: 'Wedding reception', alt_es: 'Recepción de boda con candelabros y arreglos florales colgantes', alt_en: 'Wedding reception with chandeliers and hanging floral arrangements'},
	{id: 'g2', tipo: 'foto', categoria: 'bodas', image: g2, titulo_es: 'Anillos', titulo_en: 'Rings', alt_es: 'Detalle de anillos y decoración', alt_en: 'Rings and decor detail'},
	{id: 'g3', tipo: 'foto', categoria: 'sociales', image: g3, titulo_es: 'Centro de mesa', titulo_en: 'Centerpiece', alt_es: 'Centro de mesa con velas y flores', alt_en: 'Centerpiece with candles and flowers'},
	{id: 'g4', tipo: 'foto', categoria: 'bodas', image: hero, titulo_es: 'Mesa de boda', titulo_en: 'Wedding table', alt_es: 'Mesa de boda decorada con velas y flores blancas', alt_en: 'Wedding table decorated with candles and white flowers'},
	{id: 'g5', tipo: 'foto', categoria: 'sociales', image: catering, titulo_es: 'Mesa de postres', titulo_en: 'Dessert table', alt_es: 'Detalle de una mesa de postres', alt_en: 'Dessert table detail'},
	{id: 'g6', tipo: 'foto', categoria: 'corporativos', image: logistica, titulo_es: 'Montaje de evento', titulo_en: 'Event setup', alt_es: 'Montaje de un evento con mesas decoradas', alt_en: 'Event setup with decorated tables'},
];
