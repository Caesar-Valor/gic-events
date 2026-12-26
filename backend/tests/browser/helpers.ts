import {readFileSync, readdirSync} from 'node:fs';
import {createRequire} from 'node:module';
import path from 'node:path';
import {expect, test as base, type Page} from '@playwright/test';
import {ROOT} from '../../tools/wrangler';
import {addressesOf} from './addresses';

const AXE = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');

/** `site`, `panel` and `mail` of this screen size, and a check that the browser complained about nothing. */
export const test = base.extend<{at: ReturnType<typeof addressesOf>; errors: string[]}>({
	at: async ({}, use, info) => use(addressesOf(info.project.name)),
	errors: [
		async ({page}, use) => {
			const errors: string[] = [];
			page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
			page.on('pageerror', (e) => errors.push(String(e)));
			await use(errors);
			expect(errors).toEqual([]);
		},
		{auto: true},
	],
});
export {expect};

export async function checkAccessibility(page: Page) {
	// evaluate() is not subject to the page's security policy; a <script> would be.
	await page.evaluate(AXE);
	const violations = await page.evaluate(async () => {
		const axe = (globalThis as unknown as {axe: {run: () => Promise<{violations: {id: string; nodes: {target: unknown; failureSummary?: string}[]}[]}>}}).axe;
		return (await axe.run()).violations.map((v) => `${v.id}: ${v.nodes.map((n) => `${JSON.stringify(n.target)} ${n.failureSummary ?? ''}`).join(' | ')}`);
	});
	expect(violations).toEqual([]);
	const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
	expect(overflow, 'the page scrolls sideways').toBe(0);
}

export interface Visitor {
	name: string;
	surname: string;
	email: string;
}
/** Fills the three steps of the quote form, without sending it. */
export async function fillQuote(page: Page, lang: 'es' | 'en', v: Visitor) {
	const next = page.getByRole('button', {name: lang === 'es' ? 'Continuar' : 'Continue'});
	await page.getByRole('button', {name: lang === 'es' ? 'Boda' : 'Wedding', exact: true}).click();
	await next.click();
	await page.locator('#fecha').fill('2030-06-12');
	await page.locator('#invitados').fill('120');
	await next.click();
	await page.locator('#nombre').fill(v.name);
	await page.locator('#apellido').fill(v.surname);
	await page.locator('#celular').fill('(809) 555-1234');
	await page.locator('#correo').fill(v.email);
	await page.locator('#mensaje').fill('Queremos flores blancas\ny música en vivo.');
}
export const sendButton = (page: Page, lang: 'es' | 'en') => page.getByRole('button', {name: lang === 'es' ? 'Enviar solicitud' : 'Send request'});

/** The e-mails that mention this text. */
export const emailsWith = (folder: string, text: string) => {
	const full = path.join(ROOT, folder);
	return readdirSync(full)
		.filter((f) => f.endsWith('.txt'))
		.map((f) => readFileSync(path.join(full, f), 'utf8'))
		.filter((t) => t.includes(text));
};
