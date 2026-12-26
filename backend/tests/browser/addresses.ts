export const COPIES: Record<string, {site: number; panel: number; mail: number; folder: string}> = {
	telefono: {site: 8810, panel: 8811, mail: 8812, folder: '.local/pruebas-telefono'},
	computadora: {site: 8820, panel: 8821, mail: 8822, folder: '.local/pruebas-computadora'},
};
export function addressesOf(project: string) {
	const c = COPIES[project];
	if (!c) throw new Error(`Unknown project: ${project}`);
	return {site: `http://localhost:${c.site}`, panel: `http://localhost:${c.panel}`, mail: `${c.folder}/correos`};
}
export const READY_PORT = 8830;
