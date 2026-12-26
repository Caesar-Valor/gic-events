/**
 * Gallery photos built into the page, shaped like the `galeria` D1 table. They show until GET /api/galeria answers (and stay if
 * it fails). `npm run media:inicial` copies them into the panel, so both start the same.
 * Order and sizes follow the approved proposal (docs/rediseno/referencia/inicio-equipo.dc.html).
 * TODO(cliente): real photos/videos and their categories (the categories below are provisional).
 */
import type {ImageMetadata} from 'astro';
import bodaPalmas from '../assets/fotos/galeria-boda-palmas.jpg';
import salonFloral from '../assets/fotos/galeria-1.png';
import bodaPiedra from '../assets/fotos/galeria-boda-piedra.jpg';
import anillos from '../assets/fotos/galeria-2.png';
import corporativo from '../assets/fotos/servicio-logistica.png';
import bodaNoche from '../assets/fotos/video-portada.png';
import arco from '../assets/fotos/servicio-decoracion.jpg';
import lounge from '../assets/fotos/servicio-lounge.jpg';

export const GALLERY_CATEGORIES = ['bodas', 'sociales', 'corporativos'] as const;
export type GalleryCategory = (typeof GALLERY_CATEGORIES)[number];

/** Mosaic cell: `tall` spans two rows, `wide` two columns. Column `formato` of the `galeria` table. */
export type GalleryFormat = 'normal' | 'tall' | 'wide';

export interface GalleryItem {
	id: string;
	tipo: 'foto' | 'video';
	categoria: GalleryCategory;
	formato?: GalleryFormat;
	/** Local image. Videos use the YouTube thumbnail. */
	image?: ImageMetadata;
	youtube_url?: string;
	titulo_es: string;
	titulo_en: string;
	alt_es: string;
	alt_en: string;
}

export const PLACEHOLDER_GALLERY: GalleryItem[] = [
	{id: 'g1', tipo: 'foto', categoria: 'bodas', formato: 'tall', image: bodaPalmas, titulo_es: 'Boda entre palmas', titulo_en: 'Wedding among palm trees', alt_es: 'Novios caminando entre palmas', alt_en: 'Couple walking among palm trees'},
	{id: 'g2', tipo: 'foto', categoria: 'sociales', formato: 'wide', image: salonFloral, titulo_es: 'Salón floral', titulo_en: 'Floral ballroom', alt_es: 'Salón con techo de flores y candelabros', alt_en: 'Ballroom with a ceiling of flowers and chandeliers'},
	{id: 'g3', tipo: 'foto', categoria: 'bodas', formato: 'tall', image: bodaPiedra, titulo_es: 'Novios en la escalinata', titulo_en: 'Couple on the stone steps', alt_es: 'Pareja de novios sentada en una escalinata de piedra', alt_en: 'Bride and groom sitting on stone steps'},
	{id: 'g4', tipo: 'foto', categoria: 'bodas', image: anillos, titulo_es: 'Anillos', titulo_en: 'Rings', alt_es: 'Anillos e invitaciones sobre una mesa de madera', alt_en: 'Rings and invitations on a wooden table'},
	{id: 'g5', tipo: 'foto', categoria: 'corporativos', image: corporativo, titulo_es: 'Evento corporativo', titulo_en: 'Corporate event', alt_es: 'Montaje de evento corporativo con mesas altas', alt_en: 'Corporate event setup with high tables'},
	{id: 'g6', tipo: 'foto', categoria: 'bodas', formato: 'wide', image: bodaNoche, titulo_es: 'Recepción nocturna', titulo_en: 'Evening reception', alt_es: 'Novios junto al pastel en una recepción nocturna', alt_en: 'Couple next to the cake at an evening reception'},
	{id: 'g7', tipo: 'foto', categoria: 'bodas', image: arco, titulo_es: 'Arco floral', titulo_en: 'Floral arch', alt_es: 'Arco floral blanco en una ceremonia al aire libre', alt_en: 'White floral arch at an outdoor ceremony'},
	{id: 'g8', tipo: 'foto', categoria: 'sociales', image: lounge, titulo_es: 'Rincón lounge', titulo_en: 'Lounge corner', alt_es: 'Rincón lounge con sillones verdes y flores', alt_en: 'Lounge corner with green armchairs and flowers'},
];
