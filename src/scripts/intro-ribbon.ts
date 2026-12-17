/**
 * Satin ribbon of the home intro (markup: components/Intro.astro, `svg.intro__ribbon[data-ribbon]`).
 *
 * The ribbon is drawn as a real band, not a stroke, so it can turn over: every frame its centre line is rebuilt from
 * the base route (cubic Béziers, 1440 × 900 canvas), sampled, and outlined at a width that follows the twist angle
 * (|cos|): where the angle passes 90° the band is seen edge-on, past it the lighter reverse side shows.
 *
 * Life of the ribbon:
 * - it slides in along its route from the left (`slide` 0 → 1) and out past the right end (1 → 2), like material
 *   pulled through; the twist belongs to the material, so it travels with it (through the loop) and leaves with it;
 * - one full turn on itself, a short way behind its head;
 * - its tails sway on a travelling wave; the loop starts loose and is pulled tight with a small spring;
 * - a light glint runs along the satin; on the way out it lifts and flutters harder.
 */
import type {gsap as Gsap} from 'gsap';

type Timeline = ReturnType<typeof Gsap.timeline>;

export const RIBBON_CONFIG = {
	halfWidth: 6.5, // canvas units (the band is 13 wide)
	samplesPerSegment: 56,
	twist: {at: -0.26, length: 0.16, turns: 1}, // material position behind the head (route fractions) and length
	knot: {x: 800, y: 765}, // centre of the loop: it stays still, the tails move
	sway: 18, // tail wave height while laid
	swayOut: 44, // wave height while it flies away
	waveLength: 0.0075, // radians per unit of x
	speed: 2.4, // wave travel, radians per second
	loopFrom: 1.45, // the loop starts loose (scaled around the knot) …
	loopAt: 1.3, // … and is pulled tight at this time
	loopDuration: 1.1,
	glintAt: 2.1,
	glintDuration: 1.2,
	glintLength: 0.07,
	lift: 90, // upward drift while leaving
};

export interface RibbonTiming {
	start: number;
	duration: number;
	ease: string;
	outAt: number;
	outDuration: number;
	outEase: string;
}

type Point = [number, number];

/** Adds the ribbon's tweens to the intro timeline. */
export function addRibbon(tl: Timeline, svg: SVGSVGElement, timing: RibbonTiming, cfg = RIBBON_CONFIG) {
	const base = svg.dataset.ribbon;
	const front = svg.querySelector<SVGPathElement>('.intro__ribbon-front');
	const back = svg.querySelector<SVGPathElement>('.intro__ribbon-back');
	const sheen = svg.querySelector<SVGPathElement>('.intro__ribbon-sheen');
	const glint = svg.querySelector<SVGPathElement>('.intro__ribbon-glint');
	if (!base || !front || !back) return;

	// Base route: M p0 C h h p C h h p … → points 0, 3, 6 … are anchors, the others handles.
	const numbers = (base.match(/-?\d*\.?\d+/g) ?? []).map(Number);
	const points: Point[] = [];
	for (let i = 0; i + 1 < numbers.length; i += 2) points.push([numbers[i], numbers[i + 1]]);
	const segments = Math.floor((points.length - 1) / 3);
	// Each handle moves with its anchor, so the curve stays smooth at every anchor whatever the motion.
	const anchorOf = points.map((_, i) => (i % 3 === 0 ? i : i % 3 === 1 ? i - 1 : i + 1));
	const {x: kx, y: ky} = cfg.knot;
	const loopWeight = points.map(([x, y]) => Math.min(1, Math.max(0, (170 - Math.hypot(x - kx, y - ky)) / 70)));
	const swayWeight = points.map(([x]) => Math.min(1, Math.max(0, (Math.abs(x - kx) - 120) / 520)));

	const state = {slide: 0, amp: 0, loop: cfg.loopFrom, t: 0, glint: -1};

	const shaped = (): Point[] => {
		const shift = points.map(([x, y], i): Point => {
			if (i % 3 !== 0) return [0, 0];
			const k = 1 + (state.loop - 1) * loopWeight[i];
			return [(x - kx) * (k - 1), (y - ky) * (k - 1) + state.amp * swayWeight[i] * Math.sin(state.t * cfg.speed - x * cfg.waveLength)];
		});
		return points.map(([x, y], i) => [x + shift[anchorOf[i]][0], y + shift[anchorOf[i]][1]]);
	};

	const bezier = (p: Point[], s: number, t: number): Point => {
		const [a, b, c, d] = [p[s * 3], p[s * 3 + 1], p[s * 3 + 2], p[s * 3 + 3]];
		const u = 1 - t;
		const w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
		return [w[0] * a[0] + w[1] * b[0] + w[2] * c[0] + w[3] * d[0], w[0] * a[1] + w[1] * b[1] + w[2] * c[1] + w[3] * d[1]];
	};

	const f = (n: number) => n.toFixed(1);
	const twistStart = cfg.twist.at - cfg.twist.length / 2;

	const draw = () => {
		const p = shaped();
		// Samples of the centre line with their position along it (0 → 1).
		const pts: Point[] = [];
		for (let s = 0; s < segments; s++) for (let i = 0; i < cfg.samplesPerSegment; i++) pts.push(bezier(p, s, i / cfg.samplesPerSegment));
		pts.push(p[segments * 3]);
		const cum = [0];
		for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
		const total = cum[cum.length - 1];

		const head = state.slide;
		const tail = state.slide - 1;
		const frontD: string[] = [];
		const backD: string[] = [];
		const sheenD: string[] = [];
		const glintD: string[] = [];

		// Visible samples, each with its normal, half width and face (+1 front, -1 reverse).
		type Sample = {x: number; y: number; nx: number; ny: number; h: number; face: number; u: number};
		const visible: Sample[] = [];
		for (let i = 0; i < pts.length; i++) {
			const u = cum[i] / total;
			if (u < tail || u > head) continue;
			const a = pts[Math.max(0, i - 1)];
			const b = pts[Math.min(pts.length - 1, i + 1)];
			const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
			// Twist angle: 0 outside the twist, one full turn (2π per turn) across it, eased at both ends.
			const m = Math.min(1, Math.max(0, (u - head - twistStart) / cfg.twist.length));
			const angle = 2 * Math.PI * cfg.twist.turns * (m * m * (3 - 2 * m));
			const c = Math.cos(angle);
			visible.push({x: pts[i][0], y: pts[i][1], nx: -(b[1] - a[1]) / len, ny: (b[0] - a[0]) / len, h: Math.max(0.35, cfg.halfWidth * Math.abs(c)), face: c >= 0 ? 1 : -1, u});
		}

		// Runs of the same face become one closed band each.
		let run: Sample[] = [];
		const flush = () => {
			if (run.length > 1) {
				const left = run.map((q) => `${f(q.x + q.nx * q.h)} ${f(q.y + q.ny * q.h)}`);
				const right = run.map((q) => `${f(q.x - q.nx * q.h)} ${f(q.y - q.ny * q.h)}`).reverse();
				(run[run.length - 1].face > 0 ? frontD : backD).push(`M${left.join('L')}L${right.join('L')}Z`);
				if (run[run.length - 1].face > 0) sheenD.push('M' + run.map((q) => `${f(q.x + q.nx * q.h * 0.5)} ${f(q.y + q.ny * q.h * 0.5)}`).join('L'));
			}
		};
		visible.forEach((q, i) => {
			if (run.length && q.face !== run[run.length - 1].face) {
				flush();
				run = [visible[i - 1]];
			}
			run.push(q);
		});
		flush();

		// Glint: a short light streak on the front face.
		const g = visible.filter((q) => q.face > 0 && q.u <= state.glint && q.u >= state.glint - cfg.glintLength);
		if (g.length > 1) glintD.push('M' + g.map((q) => `${f(q.x + q.nx * q.h * 0.2)} ${f(q.y + q.ny * q.h * 0.2)}`).join('L'));

		front.setAttribute('d', frontD.join(''));
		back.setAttribute('d', backD.join(''));
		sheen?.setAttribute('d', sheenD.join(''));
		glint?.setAttribute('d', glintD.join(''));
	};

	const end = timing.outAt + timing.outDuration;
	// Clock of the wave: runs for the whole life of the ribbon and redraws it every frame.
	tl.fromTo(state, {t: 0}, {t: end - timing.start, duration: end - timing.start, ease: 'none', onUpdate: draw}, timing.start);
	tl.to(state, {slide: 1, duration: timing.duration, ease: timing.ease}, timing.start);
	tl.to(state, {amp: cfg.sway, duration: 1.2, ease: 'sine.out'}, timing.start);
	tl.to(state, {loop: 1, duration: cfg.loopDuration, ease: 'back.out(2.2)'}, cfg.loopAt);
	tl.fromTo(state, {glint: -0.05}, {glint: 1.1, duration: cfg.glintDuration, ease: 'power1.inOut'}, cfg.glintAt);
	tl.to(state, {slide: 2, duration: timing.outDuration, ease: timing.outEase}, timing.outAt);
	tl.to(state, {amp: cfg.swayOut, duration: timing.outDuration, ease: 'power1.in'}, timing.outAt);
	tl.to(svg, {y: -cfg.lift, duration: timing.outDuration, ease: 'power2.in'}, timing.outAt);
}
