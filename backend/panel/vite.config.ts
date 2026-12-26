import path from 'node:path';
import react from '@vitejs/plugin-react';
import {defineConfig} from 'vite';

const here = import.meta.dirname;

export default defineConfig({
	root: path.join(here, 'web'),
	// The panel has no variables: it must not read the page's .env files.
	envDir: false,
	plugins: [react()],
	build: {
		outDir: path.join(here, 'dist'),
		emptyOutDir: true,
		// The security policy does not allow embedded files (data:) in the fonts.
		assetsInlineLimit: 0,
	},
});
