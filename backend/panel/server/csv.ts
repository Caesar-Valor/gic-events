/** A cell that starts like a formula gets an apostrophe in front, so that Excel shows it instead of running it. */
export function csvCell(value: string | null): string {
	const text = value ?? '';
	const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
	return `"${safe.replaceAll('"', '""')}"`;
}

/** UTF-8 with BOM: without it Excel breaks the accents. */
export const csvFile = (name: string, rows: (string | null)[][]) =>
	new Response(`\uFEFF${rows.map((r) => r.map(csvCell).join(',')).join('\r\n')}\r\n`, {
		headers: {'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="${name}"`},
	});
