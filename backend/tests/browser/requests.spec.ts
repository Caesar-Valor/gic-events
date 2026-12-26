import {checkAccessibility, emailsWith, expect, fillQuote, sendButton, test} from './helpers';

test.describe.configure({mode: 'serial'});

const people = {
	es: {name: 'Ana', surname: 'Pérez Prueba', email: 'ana.prueba@correo.com'},
	en: {name: 'Emily', surname: 'Stone', email: 'emily.stone@correo.com'},
};

for (const lang of ['es', 'en'] as const) {
	test(`a quote in ${lang}: Turnstile loads on the first touch, it is stored and the notice goes out`, async ({page, at}) => {
		const cloudflare: string[] = [];
		page.on('request', (r) => r.url().includes('challenges.cloudflare.com') && cloudflare.push(r.url()));
		await page.goto(`${at.site}${lang === 'es' ? '/' : '/en/'}`);
		await page.locator('[data-quote-form]').scrollIntoViewIfNeeded();
		await page.waitForLoadState('networkidle');
		expect(cloudflare).toEqual([]);
		await fillQuote(page, lang, people[lang]);
		expect(cloudflare.length).toBeGreaterThan(0);
		await sendButton(page, lang).click();
		await expect(page.getByRole('heading', {name: lang === 'es' ? '¡Gracias! Recibimos tu solicitud.' : 'Thank you! We received your request.'})).toBeVisible({timeout: 15_000});
		await expect.poll(() => emailsWith(at.mail, people[lang].email).length).toBe(1);
		const [email] = emailsWith(at.mail, people[lang].email);
		expect(email).toContain(`Asunto: Nueva solicitud: Boda · 12 jun 2030 · ${people[lang].name} ${people[lang].surname[0]}.`);
		expect(email).toContain(`Responder a: ${people[lang].email}`);
		expect(email).toMatch(new RegExp(`${at.panel}/solicitudes/[a-f0-9]{32}`));
	});
}

test('if the answer is lost, sending again does not store it twice', async ({page, at, errors}) => {
	await page.goto(`${at.site}/nueva-solicitud`);
	let first = true;
	await page.route('**/api/solicitudes', async (route) => {
		if (!first) return route.continue();
		first = false;
		await route.fetch(); // it reaches the server…
		await route.abort(); // …but the visitor never knows
	});
	await fillQuote(page, 'es', {name: 'Luis', surname: 'Repetido', email: 'luis@correo.com'});
	await sendButton(page, 'es').click();
	await expect(page.getByRole('heading', {name: 'No pudimos enviar tu solicitud.'})).toBeVisible({timeout: 15_000});
	const whatsapp = page.getByRole('link', {name: 'Enviar por WhatsApp'});
	expect(new URL((await whatsapp.getAttribute('href'))!).searchParams.get('text')).toContain('*Nombre:* Luis Repetido');
	await sendButton(page, 'es').click();
	await expect(page.getByRole('heading', {name: '¡Gracias! Recibimos tu solicitud.'})).toBeVisible({timeout: 15_000});
	await page.goto(at.panel);
	await page.getByRole('searchbox').fill('repetido');
	await expect(page.getByText('1 solicitud', {exact: true})).toBeVisible();
	errors.length = 0; // the call cut on purpose
});

test('if Turnstile does not arrive, WhatsApp is offered', async ({page, at, errors}) => {
	await page.route('https://challenges.cloudflare.com/**', (route) => route.abort());
	await page.goto(`${at.site}/nueva-solicitud`);
	await fillQuote(page, 'es', {name: 'Sin', surname: 'Comprobar', email: 'sin@correo.com'});
	await sendButton(page, 'es').click();
	await expect(page.getByRole('link', {name: 'Enviar por WhatsApp'})).toBeVisible({timeout: 10_000});
	errors.length = 0;
});

test('without JavaScript: a page with WhatsApp already written', async ({browser, at}, info) => {
	const context = await browser.newContext({...info.project.use, javaScriptEnabled: false} as object);
	const page = await context.newPage();
	await page.goto(`${at.site}/en/request`);
	await page.locator('#tipo_evento').selectOption('boda');
	for (const [id, value] of Object.entries({invitados: '80', nombre: '<b>Mia</b>', apellido: 'NoScript', celular: '8095551234', correo: 'mia@correo.com', mensaje: 'Hi'})) await page.locator(`#${id}`).fill(value);
	await sendButton(page, 'en').click();
	await expect(page.getByRole('heading', {name: 'We could not send your request.'})).toBeVisible();
	expect(new URL((await page.getByRole('link', {name: 'Send via WhatsApp'}).getAttribute('href'))!).searchParams.get('text')).toContain('*Name:* <b>Mia</b> NoScript');
	await context.close();
});

test('the panel: list, search, detail, state, notes and CSV', async ({page, at}) => {
	await page.goto(at.panel);
	await expect(page.getByRole('heading', {name: 'Solicitudes'})).toBeVisible();
	await expect(page.getByRole('link', {name: /Emily Stone/})).toBeVisible();
	await checkAccessibility(page);

	await page.getByRole('searchbox', {name: 'Buscar por nombre, celular o correo'}).fill('perez');
	await expect(page.getByText('1 solicitud', {exact: true})).toBeVisible();
	await page.getByRole('link', {name: /Ana Pérez Prueba/}).click();
	await expect(page.getByRole('heading', {name: 'Ana Pérez Prueba'})).toBeVisible();
	for (const text of ['Boda', '12 jun 2030', '120', '+1 8095551234', 'ana.prueba@correo.com', 'Queremos flores blancas']) await expect(page.getByText(text).first()).toBeVisible();
	await expect(page.getByRole('link', {name: 'Escribir por WhatsApp'})).toHaveAttribute('href', 'https://wa.me/18095551234');
	await expect(page.getByRole('link', {name: 'Responder por correo'})).toHaveAttribute('href', /^mailto:ana\.prueba@correo\.com\?subject=/);

	await page.getByLabel('Estado').selectOption('contactada');
	await expect(page.getByText('Estado guardado.')).toBeVisible();
	await page.getByLabel('Nueva nota').fill('Llamar el lunes');
	await page.getByRole('button', {name: 'Guardar nota'}).click();
	await expect(page.getByText('Llamar el lunes')).toBeVisible();
	await expect(page.getByText(/admin@prueba\.local ·/)).toBeVisible();
	await expect(page.getByLabel('Nueva nota')).toHaveValue('');
	await checkAccessibility(page);
	await page.reload();
	await expect(page.getByLabel('Estado')).toHaveValue('contactada');

	await page.getByRole('link', {name: '← Solicitudes'}).click();
	await page.getByRole('button', {name: /^Contactada 1/}).click();
	await expect(page.getByRole('link', {name: /Ana Pérez Prueba/})).toBeVisible();
	await expect(page.getByRole('link', {name: /Emily Stone/})).toBeHidden();
	const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('link', {name: 'Descargar CSV'}).click()]);
	expect(download.suggestedFilename()).toBe('solicitudes-gic.csv');
});

test('erasing the data of a person asks first', async ({page, at}) => {
	await page.goto(at.panel);
	await page.getByRole('link', {name: /Emily Stone/}).click();
	const erase = page.getByRole('button', {name: 'Borrar datos de la persona'});
	await erase.click();
	const dialog = page.getByRole('dialog', {name: '¿Borrar los datos de Emily Stone?'});
	await expect(dialog).toContainText('sigue en la bandeja');
	await checkAccessibility(page);
	await page.keyboard.press('Escape');
	await expect(dialog).toBeHidden();
	await erase.click();
	await dialog.getByRole('button', {name: 'Borrar datos'}).click();
	await expect(page.getByRole('heading', {name: 'Datos borrados', exact: true})).toBeVisible();
	await expect(page.locator('main')).not.toContainText(/Emily|Stone|8095551234|flores blancas/);
	await page.goto(at.panel);
	await expect(page.getByRole('link', {name: /Datos borrados/})).toBeVisible();
});

test('settings: saving, the test e-mail and the warning before keeping requests for less time', async ({page, at}) => {
	await page.goto(`${at.panel}/ajustes`);
	await page.getByLabel('Correo que recibe los avisos').fill('equipo@prueba.local');
	await page.getByRole('button', {name: 'Guardar ajustes'}).click();
	await expect(page.getByText('Ajustes guardados.')).toBeVisible();
	await page.getByRole('button', {name: 'Enviar correo de prueba'}).click();
	await expect(page.getByText('Correo de prueba enviado.')).toBeVisible();
	expect(emailsWith(at.mail, 'Para: equipo@prueba.local')).toHaveLength(1);
	await page.getByLabel('Meses que se guardan las solicitudes').fill('24');
	await page.getByRole('button', {name: 'Guardar ajustes'}).click();
	await checkAccessibility(page);
	await page.getByRole('dialog').getByRole('button', {name: 'Guardar'}).click();
	await expect(page.getByText('Ajustes guardados.')).toBeVisible();
	await page.reload();
	await expect(page.getByLabel('Meses que se guardan las solicitudes')).toHaveValue('24');
});
