/**
 * Shrinks the path data of a vector logo: coordinates are rounded to whole units and the spaces around commands removed.
 * The official wordmark already comes in whole units (viewBox 4758 wide, never shown wider than ~460 px), so it is not altered.
 */
export const compactPathData = (d: string) =>
	d
		.replace(/-?\d*\.\d+/g, (n) => String(Math.round(Number(n))))
		.replace(/\s*([A-Za-z])\s*/g, '$1')
		.replace(/\s*,\s*/g, ',')
		.replace(/\s{2,}/g, ' ')
		.trim();

/** Same SVG with every `d="…"` compacted. */
export const compactSvg = (svg: string) => svg.replace(/ d="([^"]+)"/g, (_, d: string) => ` d="${compactPathData(d)}"`);
