/* npm run media:inicial [-- --remoto] */
import {parseArgs} from 'node:util';
import {uploadInitialMedia} from './media';
import {main, openStore} from './wrangler';

await main(async () => {
	const {values} = parseArgs({options: {remoto: {type: 'boolean', default: false}}});
	const store = await openStore(values.remoto);
	const {photos, videos} = await uploadInitialMedia(store).finally(store.close);
	console.log(photos ? `✓ ${photos} fotos en la galería` : '✓ La galería ya tenía fotos: no se tocó');
	console.log(`✓ ${videos.length} videos subidos (${values.remoto ? 'Cloudflare' : 'local'})`);
	if (values.remoto) console.log(`\n  Pon estas líneas en .env.production:\n${videos.map((v) => `  ${v.variable}=${v.url}`).join('\n')}`);
});
