/* The scheduled task, every 15 minutes: retries the notices, cleans the submission counters and, once a day, erases the old data. */
import type {SharedEnv} from '../shared/environment';
import {readSetting, sendNotice} from '../shared/notice';
import {SYSTEM, eraseData} from '../shared/requests';

/** Notices per run; Resend remembers a key for 24 hours, so inside that time a retry never sends the e-mail twice. */
const PER_RUN = 10;
/** 08:00 UTC = 04:00 in the Dominican Republic. */
const CLEANING_HOUR = 8;

export async function runScheduled(env: SharedEnv, time: Date): Promise<void> {
	const {results} = await env.DB.prepare(
		`SELECT id FROM solicitudes
		  WHERE aviso <> 'enviado' AND borrada_en IS NULL AND creada_en > strftime('%Y-%m-%dT%H:%M:%SZ', ?1, '-24 hours')
		  ORDER BY aviso_intentos, creada_en LIMIT ${PER_RUN}`,
	)
		.bind(time.toISOString())
		.all<{id: string}>();
	for (const {id} of results) await sendNotice(env, id);

	await env.DB.prepare(`DELETE FROM limites WHERE hora < strftime('%Y-%m-%dT%H', ?1, '-1 day')`).bind(time.toISOString()).run();

	if (time.getUTCHours() === CLEANING_HOUR && time.getUTCMinutes() < 15) {
		const months = Number(await readSetting(env.DB, 'meses_conservacion'));
		if (Number.isInteger(months) && months >= 6) {
			await env.DB.batch(eraseData(env.DB, `creada_en < strftime('%Y-%m-%dT%H:%M:%SZ', ?1, ?2)`, [time.toISOString(), `-${months} months`], SYSTEM));
		}
	}
}
