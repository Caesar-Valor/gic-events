/* npm run usuario -- --correo <correo> --rol admin|contenido [--baja] [--remoto] */
import {parseArgs} from 'node:util';
import {UsageError, literal, main, openStore} from './wrangler';

await main(async () => {
	const {values: v} = parseArgs({options: {correo: {type: 'string'}, rol: {type: 'string'}, baja: {type: 'boolean', default: false}, remoto: {type: 'boolean', default: false}}});
	const email = v.correo?.trim().toLowerCase() ?? '';
	if (!/^[^\s@]+@[^\s@]+$/.test(email)) throw new UsageError('Falta --correo, o no es un correo válido');
	if (!v.baja && v.rol !== 'admin' && v.rol !== 'contenido') throw new UsageError('Falta --rol admin o --rol contenido');

	const sql = v.baja
		? `UPDATE usuarios SET activo = 0 WHERE correo = ${literal(email)} RETURNING correo`
		: `INSERT INTO usuarios (correo, rol) VALUES (${literal(email)}, ${literal(v.rol as string)}) ON CONFLICT (correo) DO UPDATE SET rol = excluded.rol, activo = 1 RETURNING correo`;
	const store = await openStore(v.remoto);
	const rows = await store.rows(sql).finally(store.close);
	if (!rows.length) throw new UsageError(`${email} no estaba dado de alta`);
	console.log(v.baja ? `✓ ${email} ya no entra al panel` : `✓ ${email} entra al panel como ${v.rol}`);
	if (v.remoto) console.log(`  Recuerda ${v.baja ? 'quitarlo de' : 'agregarlo a'} la política «Equipo GIC» de Cloudflare Access.`);
});
