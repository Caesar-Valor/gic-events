/* npm run migrar [-- --remoto] */
import {parseArgs} from 'node:util';
import {main, migrate} from './wrangler';

await main(() => {
	const {values} = parseArgs({options: {remoto: {type: 'boolean', default: false}}});
	migrate(values.remoto);
	console.log(`✓ Base al día (${values.remoto ? 'Cloudflare' : 'local'})`);
});
