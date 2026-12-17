/**
 * Shrinks the path data of the potrace logos (the source files keep 3 decimals): coordinates are rounded to whole
 * units and the spaces around commands removed. The wordmark viewBox is 4500 units wide and is never shown wider than
 * ~460 px, so one unit is ~0.1 px: the rounding is invisible and the markup is half the size.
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
