import sharp from 'sharp';
import {checkAccessibility, expect, test} from './helpers';

test.describe.configure({mode: 'serial'});

type Item = {grande: string; pequena: string; ancho: number; alto: number; categoria: string};

/** A large photo with a location inside, like the ones a phone takes. */
const phonePhoto = (width: number, height: number, background: string) =>
	sharp({create: {width, height, channels: 3, background}})
		.withExif({IFD0: {Make: 'Telefono'}, IFD3: {GPSLatitudeRef: 'N', GPSLatitude: '18/1 28/1 0/1'}})
		.jpeg()
		.toBuffer();

test('uploading several photos: they are reduced, lose their location and show on the website', async ({page, at}) => {
	const [wide, small] = await Promise.all([phonePhoto(3000, 2000, '#837568'), phonePhoto(600, 900, '#c4b7a7')]);
	expect((await sharp(wide).metadata()).exif).toBeTruthy();
	await page.goto(`${at.panel}/galeria`);
	await expect(page.getByText(/^8 elementos/)).toBeVisible();
	await checkAccessibility(page);
	await page.getByLabel('Fotos para subir').setInputFiles([
		{name: 'boda.jpg', mimeType: 'image/jpeg', buffer: wide},
		{name: 'mesa.jpg', mimeType: 'image/jpeg', buffer: small},
		{name: 'no-es-foto.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('<html>')},
	]);
	await page.getByRole('button', {name: 'Subir 3 fotos'}).click();
	await expect(page.getByRole('alert')).toContainText('Elige una categoría.');
	await page.getByText('Bodas', {exact: true}).first().click();
	await page.getByRole('button', {name: 'Subir 3 fotos'}).click();
	await expect(page.getByText('2 fotos subidas. Están al final de la galería.')).toBeVisible({timeout: 20_000});
	await expect(page.getByText('No se pudo abrir esta foto.')).toBeVisible();
	await expect(page.getByText(/^10 elementos/)).toBeVisible();
	await page.getByRole('button', {name: 'Quitar no-es-foto.jpg'}).click();

	const {items} = (await (await page.request.get(`${at.site}/api/galeria`)).json()) as {items: Item[]};
	const added = items.slice(-2);
	expect(added.map((i) => [i.ancho, i.alto])).toEqual([[2000, 1333], [600, 900]]);
	const sizes = [];
	for (const path of added.flatMap((i) => [i.grande, i.pequena])) {
		const file = await sharp(await (await page.request.get(at.site + path)).body()).metadata();
		expect(file.format).toBe('webp');
		expect(file.exif).toBeUndefined();
		sizes.push([file.width, file.height]);
	}
	// None is enlarged
	expect(sizes).toEqual([[2000, 1333], [800, 533], [600, 900], [533, 800]]);

	await page.goto(at.site);
	const cells = page.locator('#galeria .gallery__cell:visible');
	await expect(cells).toHaveCount(10);
	const last = cells.last().locator('img');
	await last.scrollIntoViewIfNeeded();
	await expect.poll(() => last.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
	await expect(cells.last().getByRole('button')).toHaveAccessibleName('Ampliar: Boda');
});

test('in Safari, which cannot make WebP, the photo goes up as JPEG', async ({page, at}) => {
	await page.addInitScript(() => {
		const original = HTMLCanvasElement.prototype.toBlob;
		HTMLCanvasElement.prototype.toBlob = function (done, type, quality) {
			original.call(this, done, type === 'image/webp' ? 'image/png' : type, quality);
		};
	});
	await page.goto(`${at.panel}/galeria`);
	await page.getByLabel('Fotos para subir').setInputFiles({name: 'iphone.jpg', mimeType: 'image/jpeg', buffer: await phonePhoto(1200, 900, '#54483b')});
	await page.getByText('Corporativos', {exact: true}).first().click();
	await page.getByRole('button', {name: 'Subir 1 foto'}).click();
	await expect(page.getByText('1 foto subida. Está al final de la galería.')).toBeVisible({timeout: 20_000});
	const {items} = (await (await page.request.get(`${at.site}/api/galeria`)).json()) as {items: Item[]};
	expect(items.at(-1)!.grande).toMatch(/\.jpg$/);
});

test('order, hide, change, video and delete', async ({page, at, errors}) => {
	await page.goto(`${at.panel}/galeria`);
	const list = page.locator('.gallery > li');
	await expect(list).toHaveCount(11);
	const titles = () => list.locator('.about strong').allTextContents();
	expect((await titles()).slice(0, 2)).toEqual(['Boda entre palmas', 'Salón floral']);

	const after = page.getByRole('button', {name: 'Después: mover «Boda entre palmas»'});
	await after.click();
	await expect.poll(async () => (await titles()).slice(0, 2)).toEqual(['Salón floral', 'Boda entre palmas']);
	await expect(after).toBeFocused();
	await page.getByRole('button', {name: 'Cambiar «Rincón lounge»'}).click();
	await page.getByRole('button', {name: 'Al principio'}).click();
	await expect.poll(async () => (await titles())[0]).toBe('Rincón lounge');

	await page.getByLabel('Tamaño en la página').selectOption('wide');
	await page.getByLabel('Título en español').fill('Sala de Ana');
	await page.getByRole('button', {name: 'Guardar cambios'}).click();
	await expect(list.first()).toContainText('Sala de Ana');
	await checkAccessibility(page);
	await page.getByRole('button', {name: 'Ocultar', exact: true}).click();
	await expect(list.first()).toContainText('Oculta');
	const site = async () => ((await (await page.request.get(`${at.site}/api/galeria`)).json()) as {items: {titulo: {es: string}; youtube_id: string | null}[]}).items;
	expect((await site()).map((i) => i.titulo.es)).not.toContain('Sala de Ana');

	await page.getByText('Eventos sociales', {exact: true}).first().click();
	await page.getByLabel('Enlace del video').fill('https://vimeo.com/1');
	await page.getByRole('button', {name: 'Agregar video'}).click();
	await expect(page.getByRole('alert')).toContainText('no es de un video de YouTube');
	expect(errors.splice(0)).toEqual([expect.stringContaining('400')]); // the link refused on purpose
	await page.route('https://i.ytimg.com/**', (route) => route.fulfill({status: 200, contentType: 'image/png', body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64')}));
	await page.getByLabel('Enlace del video').fill('https://www.youtube.com/shorts/aqz-KE-bpKQ');
	await page.getByRole('button', {name: 'Agregar video'}).click();
	await expect(list).toHaveCount(12);
	expect((await site()).at(-1)!.youtube_id).toBe('aqz-KE-bpKQ');

	await page.getByRole('button', {name: 'Borrar', exact: true}).click();
	await page.getByRole('dialog').getByRole('button', {name: 'Borrar'}).click();
	await expect(list).toHaveCount(11);
	expect(await titles()).not.toContain('Sala de Ana');
});

test('the website: filters and lightbox work with the photos of the panel', async ({page, at}) => {
	await page.route('https://i.ytimg.com/**', (route) => route.fulfill({status: 200, contentType: 'image/png', body: Buffer.alloc(0)}));
	await page.goto(`${at.site}/en/`);
	const gallery = page.locator('#gallery');
	const cells = gallery.locator('.gallery__cell:visible');
	await expect(cells).toHaveCount(11);
	await gallery.getByRole('button', {name: 'Corporate', exact: true}).click();
	await expect(cells).toHaveCount(2);
	await cells.last().getByRole('button').click();
	const box = page.getByRole('dialog', {name: 'Photo gallery'});
	await expect(box).toContainText('Corporate event · 2 of 2');
	await box.getByRole('button', {name: 'Next'}).click();
	await expect(box).toContainText('1 of 2');
	await page.keyboard.press('Escape');
	await expect(box).toBeHidden();
});

for (const [name, answer] of [['fails', {status: 500, body: '{}'}], ['is empty', {status: 200, contentType: 'application/json', body: '{"items":[]}'}]] as const) {
	test(`if the API ${name}, the photos built into the page stay`, async ({page, at, errors}) => {
		await page.route('**/api/galeria', (route) => route.fulfill(answer));
		const answered = page.waitForResponse('**/api/galeria');
		await page.goto(at.site);
		await answered;
		await expect(page.locator('#galeria .gallery__cell:visible')).toHaveCount(8);
		errors.length = 0;
	});
}

test('`contenido` only sees the gallery', async ({page, at}) => {
	await page.route('**/api/yo', (route) => route.fulfill({json: {correo: 'contenido@prueba.local', rol: 'contenido'}}));
	await page.goto(at.panel);
	await expect(page.getByRole('heading', {name: 'Galería'})).toBeVisible();
	await expect(page.getByRole('navigation')).toHaveCount(0);
});

test('both videos play from R2', async ({page, at}) => {
	await page.goto(at.site);
	const video = page.locator('#video video');
	await video.scrollIntoViewIfNeeded();
	const src = await video.locator('source').getAttribute('src');
	expect(src).toMatch(/^\/media\/video\/trabajo-[a-f0-9]{12}\.mp4$/);
	expect((await page.request.get(at.site + src, {headers: {Range: 'bytes=100-199'}})).status()).toBe(206);
	expect(await page.locator('video source[data-src], video source[src*="hero"]').first().evaluate((s) => s.getAttribute('data-src') ?? s.getAttribute('src'))).toMatch(/^\/media\/video\/hero-/);
});
