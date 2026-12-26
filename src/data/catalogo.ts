/**
 * Catalog data (phase 7, quote 003-2026): rentals and decor for events, ordered by WhatsApp (views/CatalogPage.astro).
 * Same idea as Fecafe's menu-data.js: this file is the only source of the catalog.
 *
 * TODO(cliente): every product and price below is an EXAMPLE, written while GIC sends its real list
 * (products per category, prices, units and one photo per product). When it arrives, only this file changes.
 *
 * Each product:
 *   id           fixed: never change it (the order saved in the visitor's browser uses it)
 *   nombre       name in Spanish and English
 *   descripcion  one short line in Spanish and English
 *   precio       price in RD$ (whole pesos)
 *   unidad       what the price counts: 'unidad' (c/u), 'persona', 'docena', 'set' or 'evento' (labels in the dictionaries)
 *   desde        true = the price is a "from" price (packages)
 *   activo       false = hidden without deleting it
 * Each category: id (fixed, used in the page anchors), nombre, and a photo from src/assets/fotos with its alt text.
 * `prefijo` is written before the product name in the WhatsApp message ("Paquete Cumpleaños").
 */
import type {ImageMetadata} from 'astro';
import ceremonia from '../assets/fotos/servicio-ceremonia.jpg';
import lounge from '../assets/fotos/servicio-lounge.jpg';
import mesas from '../assets/fotos/video-portada.png';
import velas from '../assets/fotos/servicio-velas.jpg';
import arco from '../assets/fotos/servicio-decoracion.jpg';
import salon from '../assets/fotos/galeria-1.png';
import evento from '../assets/fotos/video-trabajo.jpg';

/** Settings of the catalog page. */
export const CATALOGO_CONFIG = {
	/**
	 * true = example data: shows the lino notice "Productos y precios de ejemplo…" and keeps the page out of search
	 * engines (noindex), the sitemap, the menu and the footer. Set it to false once the real list is in: the website then
	 * links to it.
	 */
	demo: true,
	/** Highest quantity of one product in an order. */
	maxCantidad: 9999,
	/** Photo under the "CATÁLOGO" title. */
	foto: {src: ceremonia, alt: {es: 'Ceremonia al aire libre bajo un marco de follaje y flores blancas', en: 'Outdoor ceremony under a frame of greenery and white flowers'}},
} as const;

export type Bilingual = {es: string; en: string};
export const UNIDADES = ['unidad', 'persona', 'docena', 'set', 'evento'] as const;
export type Unidad = (typeof UNIDADES)[number];

export interface Producto {
	id: string;
	nombre: Bilingual;
	descripcion: Bilingual;
	precio: number;
	unidad: Unidad;
	desde?: boolean;
	activo?: boolean;
}

export interface Categoria {
	id: string;
	nombre: Bilingual;
	foto: {src: ImageMetadata; alt: Bilingual; /** Which side of the photo to keep when it is cropped (default: the center). */ pos?: 'izquierda' | 'derecha'};
	prefijo?: Bilingual;
	productos: Producto[];
}

export const CATALOGO: Categoria[] = [
	{
		id: 'mobiliario',
		nombre: {es: 'Mobiliario', en: 'Furniture'},
		foto: {src: lounge, alt: {es: 'Zona lounge con banco de terciopelo verde y mesa blanca entre columnas de flores', en: 'Lounge area with a green velvet bench and a white table between flower columns'}},
		productos: [
			{id: 'silla-tiffany-dorada', nombre: {es: 'Silla Tiffany dorada', en: 'Gold Tiffany chair'}, descripcion: {es: 'La silla clásica de las bodas, en acabado dorado.', en: 'The classic wedding chair, in a gold finish.'}, precio: 175, unidad: 'unidad'},
			{id: 'silla-tiffany-transparente', nombre: {es: 'Silla Tiffany transparente', en: 'Clear Tiffany chair'}, descripcion: {es: 'La misma silla Tiffany en acrílico transparente: ligera y moderna.', en: 'The same Tiffany chair in clear acrylic: light and modern.'}, precio: 200, unidad: 'unidad'},
			{id: 'silla-crossback-madera', nombre: {es: 'Silla crossback de madera', en: 'Wooden crossback chair'}, descripcion: {es: 'Silla de madera con respaldo en X, de estilo rústico.', en: 'Wooden chair with an X-shaped back, rustic style.'}, precio: 225, unidad: 'unidad'},
			{id: 'mesa-redonda-10', nombre: {es: 'Mesa redonda (10 personas)', en: 'Round table (10 guests)'}, descripcion: {es: 'Mesa redonda para diez invitados, lista para vestir con mantel.', en: 'Round table for ten guests, ready to dress with a tablecloth.'}, precio: 600, unidad: 'unidad'},
			{id: 'mesa-imperial-madera', nombre: {es: 'Mesa imperial de madera (10 personas)', en: 'Wooden banquet table (10 guests)'}, descripcion: {es: 'Mesa larga de madera a la vista, para diez invitados.', en: 'Long table in bare wood, for ten guests.'}, precio: 2500, unidad: 'unidad'},
			{id: 'periquera-forro', nombre: {es: 'Periquera con forro', en: 'Cocktail table with cover'}, descripcion: {es: 'Mesa alta para cóctel, con forro de tela.', en: 'Tall cocktail table with a fabric cover.'}, precio: 750, unidad: 'unidad'},
			{id: 'set-lounge', nombre: {es: 'Set lounge (sofá, 2 butacas y mesa de centro)', en: 'Lounge set (sofa, 2 armchairs and coffee table)'}, descripcion: {es: 'Una zona de descanso para que los invitados conversen.', en: 'A seating area where guests can sit and talk.'}, precio: 6500, unidad: 'set'},
		],
	},
	{
		id: 'manteleria',
		nombre: {es: 'Mantelería', en: 'Table linens'},
		foto: {src: mesas, alt: {es: 'Mesas vestidas con manteles y flores en una recepción de boda', en: 'Tables dressed with linens and flowers at a wedding reception'}, pos: 'izquierda'},
		productos: [
			{id: 'mantel-redondo-lino', nombre: {es: 'Mantel redondo de lino', en: 'Round linen tablecloth'}, descripcion: {es: 'Mantel de lino que viste la mesa redonda hasta el piso.', en: 'Linen tablecloth that dresses the round table down to the floor.'}, precio: 450, unidad: 'unidad'},
			{id: 'camino-mesa', nombre: {es: 'Camino de mesa', en: 'Table runner'}, descripcion: {es: 'Tira de tela a lo largo del centro de la mesa.', en: 'A strip of fabric along the center of the table.'}, precio: 250, unidad: 'unidad'},
			{id: 'servilletas-tela', nombre: {es: 'Servilletas de tela', en: 'Cloth napkins'}, descripcion: {es: 'Servilletas de tela en el color de tu evento.', en: 'Cloth napkins in the color of your event.'}, precio: 600, unidad: 'docena'},
		],
	},
	{
		id: 'vajilla',
		nombre: {es: 'Vajilla y cristalería', en: 'Tableware and glassware'},
		foto: {src: velas, alt: {es: 'Mesa larga con copas, velas encendidas y flores blancas', en: 'Long table with glasses, lit candles and white flowers'}},
		productos: [
			{id: 'plato-base-dorado', nombre: {es: 'Plato base dorado', en: 'Gold charger plate'}, descripcion: {es: 'Plato decorativo que va debajo de la vajilla.', en: 'Decorative plate that sits under the dinnerware.'}, precio: 75, unidad: 'unidad'},
			{id: 'vajilla-completa', nombre: {es: 'Vajilla completa', en: 'Full dinnerware'}, descripcion: {es: 'Plato llano, plato hondo y plato de postre para cada invitado.', en: 'Dinner, soup and dessert plates for each guest.'}, precio: 250, unidad: 'persona'},
			{id: 'cubiertos-dorados', nombre: {es: 'Cubiertos dorados', en: 'Gold flatware'}, descripcion: {es: 'Tenedor, cuchillo y cucharas en acabado dorado para cada invitado.', en: 'Fork, knife and spoons in a gold finish for each guest.'}, precio: 120, unidad: 'persona'},
			{id: 'copa-vino-agua', nombre: {es: 'Copa de vino o de agua', en: 'Wine or water glass'}, descripcion: {es: 'Copa de cristal para la mesa de los invitados.', en: 'Crystal glass for the guests’ table.'}, precio: 45, unidad: 'unidad'},
			{id: 'copa-champan', nombre: {es: 'Copa de champán', en: 'Champagne flute'}, descripcion: {es: 'Copa alta para el brindis.', en: 'Tall glass for the toast.'}, precio: 50, unidad: 'unidad'},
		],
	},
	{
		id: 'floral',
		nombre: {es: 'Decoración floral', en: 'Floral design'},
		foto: {src: arco, alt: {es: 'Arco de flores blancas y follaje al final de un pasillo en el jardín', en: 'Arch of white flowers and greenery at the end of a garden aisle'}},
		productos: [
			{id: 'centro-mesa-bajo', nombre: {es: 'Centro de mesa floral bajo', en: 'Low floral centerpiece'}, descripcion: {es: 'Arreglo bajo que deja conversar de un lado a otro de la mesa.', en: 'A low arrangement that lets guests talk across the table.'}, precio: 2800, unidad: 'unidad'},
			{id: 'centro-mesa-alto', nombre: {es: 'Centro de mesa alto con candelabro', en: 'Tall centerpiece with candelabra'}, descripcion: {es: 'Candelabro alto coronado de flores.', en: 'A tall candelabra crowned with flowers.'}, precio: 4500, unidad: 'unidad'},
			{id: 'arco-floral', nombre: {es: 'Arco floral para ceremonia', en: 'Floral ceremony arch'}, descripcion: {es: 'Arco cubierto de flores y follaje para el altar.', en: 'An arch covered in flowers and greenery for the altar.'}, precio: 18000, unidad: 'evento'},
			{id: 'pasillo-ceremonia', nombre: {es: 'Decoración del pasillo de ceremonia', en: 'Ceremony aisle decor'}, descripcion: {es: 'Arreglos de flores a lo largo del pasillo hasta el altar.', en: 'Flower arrangements along the aisle up to the altar.'}, precio: 9500, unidad: 'evento'},
			{id: 'backdrop-floral', nombre: {es: 'Backdrop floral para fotos', en: 'Floral photo backdrop'}, descripcion: {es: 'Pared de flores para las fotos de los invitados.', en: 'A flower wall for the guests’ photos.'}, precio: 12000, unidad: 'evento'},
		],
	},
	{
		id: 'iluminacion',
		nombre: {es: 'Iluminación y ambientación', en: 'Lighting and ambiance'},
		foto: {src: salon, alt: {es: 'Salón con techo de flores, candelabros de cristal y luces cálidas', en: 'Ballroom with a ceiling of flowers, crystal chandeliers and warm lights'}},
		productos: [
			{id: 'guirnalda-luces', nombre: {es: 'Guirnalda de luces cálidas (10 m)', en: 'Warm string lights (10 m)'}, descripcion: {es: 'Bombillos de luz cálida para techos, árboles y terrazas.', en: 'Warm bulbs for ceilings, trees and terraces.'}, precio: 1200, unidad: 'unidad'},
			{id: 'candelabro-cristal', nombre: {es: 'Candelabro de cristal de 3 brazos', en: 'Three-arm crystal candelabra'}, descripcion: {es: 'Para velas, sobre la mesa de los invitados.', en: 'For candles, on the guests’ tables.'}, precio: 650, unidad: 'unidad'},
			{id: 'velas-led', nombre: {es: 'Velas LED', en: 'LED candles'}, descripcion: {es: 'Velas sin llama, seguras en cualquier salón.', en: 'Flameless candles, safe in any venue.'}, precio: 500, unidad: 'docena'},
			{id: 'letras-love', nombre: {es: 'Letras luminosas "LOVE"', en: 'Light-up "LOVE" letters'}, descripcion: {es: 'Letras grandes iluminadas para la pista o la zona de fotos.', en: 'Large lit letters for the dance floor or the photo area.'}, precio: 5500, unidad: 'evento'},
		],
	},
	{
		id: 'paquetes',
		nombre: {es: 'Paquetes', en: 'Packages'},
		prefijo: {es: 'Paquete', en: 'Package:'},
		foto: {src: evento, alt: {es: 'Vista desde arriba de una ceremonia en el jardín con un arco de flores e invitados', en: 'View from above of a garden ceremony with a flower arch and guests'}},
		productos: [
			{id: 'paquete-baby-shower', nombre: {es: 'Baby shower (decoración y mesa de postres para 30)', en: 'Baby shower (decor and dessert table for 30)'}, descripcion: {es: 'Decoración del espacio y mesa de postres montada para 30 invitados.', en: 'Decor for the space and a dessert table set up for 30 guests.'}, precio: 28000, unidad: 'evento', desde: true},
			{id: 'paquete-cumpleanos', nombre: {es: 'Cumpleaños', en: 'Birthday'}, descripcion: {es: 'Decoración a tu medida para celebrar en casa o en un salón.', en: 'Decor made for you, for a party at home or in a venue.'}, precio: 22000, unidad: 'evento', desde: true},
			{id: 'paquete-bautizo', nombre: {es: 'Bautizo', en: 'Baptism'}, descripcion: {es: 'Decoración para la recepción después de la ceremonia.', en: 'Decor for the reception after the ceremony.'}, precio: 25000, unidad: 'evento', desde: true},
			{id: 'paquete-propuesta', nombre: {es: 'Propuesta de matrimonio (montaje íntimo)', en: 'Marriage proposal (intimate setup)'}, descripcion: {es: 'Un montaje íntimo con flores y velas para el gran momento.', en: 'An intimate setup with flowers and candles for the big moment.'}, precio: 15000, unidad: 'evento', desde: true},
			{id: 'paquete-mesa-postres', nombre: {es: 'Mesa de postres (30 personas)', en: 'Dessert table (30 guests)'}, descripcion: {es: 'Mesa de postres decorada para 30 invitados.', en: 'A decorated dessert table for 30 guests.'}, precio: 12000, unidad: 'evento', desde: true},
		],
	},
];

/** Categories with only their visible products (activo !== false); empty categories are dropped. */
export const categoriasVisibles = () =>
	CATALOGO.map((c) => ({...c, productos: c.productos.filter((p) => p.activo !== false)})).filter((c) => c.productos.length > 0);
