/**
 * Home intro timeline (GSAP). Markup and initial states: components/Intro.astro; the decision to play it
 * is taken earlier by components/IntroGate.astro (adds `html.intro-on`).
 *
 * 0.1–1.7 s   the caqui hairline frame is drawn around the screen
 * 0.35–1.85 s signature: each letter's outline is drawn left → right, then its fill fades in
 * 1.1 s       the caqui line opens from the center under the logo
 * 0.2–2.4 s   a dusty-blue satin ribbon slides in from the left and ties a loose loop under the logo; all along its tails
 *             sway like fabric, it turns over once on itself, the loop tightens with a small spring (1.3 s) and a glint
 *             runs along the satin (2.1 s)
 * 1.55 s      tagline opens from the center (clip-path) while it fades in
 * 3.2 s       the ribbon slides on and out to the right while it lifts and flutters harder; logo block lifts and fades; the champán curtain rises (clip-path), the marfil one follows 0.14 s
 *             later; the hero photo settles from scale 1.08 → 1 ([data-intro-zoom])
 * 3.9 s       hero texts ([data-intro-rise="1|2"]) rise, 0.18 s apart
 *
 * "Skip intro" and Esc close it at any time. At the end the node is removed and focus goes to <main>.
 */
import {gsap} from 'gsap';
import {addRibbon} from './intro-ribbon';

export const INTRO_CONFIG = {
	frame: {start: 0.1, duration: 1.6, ease: 'power2.inOut'},
	sign: {start: 0.35, strokeEnd: 1.85, fillDuration: 0.5, fillOverlap: 0.15},
	pen: {start: 1.1, duration: 1.1, ease: 'expo.inOut'},
	tagline: {start: 1.55, duration: 1.2},
	ribbon: {start: 0.2, duration: 2.2, ease: 'power2.inOut', outDuration: 1.3, outEase: 'power2.in'},
	exit: {start: 3.2, contentLift: 28, contentDuration: 0.6, curtain: 1.15, curtainEase: 'expo.inOut', backDelay: 0.14},
	heroZoom: {duration: 1.9, ease: 'power3.out'},
	heroRise: {start: 3.9, gap: 0.18, y: 16, duration: 1, ease: 'power3.out'},
	skip: {duration: 0.4},
};

export function initIntro(config = INTRO_CONFIG) {
	const root = document.documentElement;
	const intro = document.querySelector<HTMLElement>('[data-intro]');
	if (!intro) return;
	if (!root.classList.contains('intro-on')) {
		intro.remove();
		return;
	}

	const frame = intro.querySelector<SVGRectElement>('.intro__frame rect');
	const front = intro.querySelector<HTMLElement>('.intro__layer--front');
	const back = intro.querySelector<HTMLElement>('.intro__layer--back');
	const ribbonSvg = intro.querySelector<SVGSVGElement>('.intro__ribbon');
	const content = intro.querySelector<HTMLElement>('.intro__center-block');
	const zoom = document.querySelector<HTMLElement>('[data-intro-zoom]');
	const glyphs = [...intro.querySelectorAll<SVGPathElement>('.intro__glyph')];
	const pen = intro.querySelector<HTMLElement>('.intro__pen');
	const tagline = intro.querySelector<HTMLElement>('.intro__tagline');
	const skip = intro.querySelector<HTMLButtonElement>('[data-intro-skip]');
	const rise = [...document.querySelectorAll<HTMLElement>('[data-intro-rise]')].sort(
		(a, b) => Number(a.dataset.introRise) - Number(b.dataset.introRise),
	);

	// The page underneath is loaded but not reachable while the intro plays.
	const behind = [...document.body.children].filter((el) => el !== intro && !el.contains(intro)) as HTMLElement[];
	behind.forEach((el) => (el.inert = true));

	// Scroll lock without overflow: hidden (keeps the scrollbar, so nothing shifts when the intro ends).
	const SCROLL_KEYS = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ']);
	const block = (e: Event) => e.preventDefault();
	const blockKeys = (e: KeyboardEvent) => SCROLL_KEYS.has(e.key) && !(e.target instanceof HTMLButtonElement) && e.preventDefault();
	window.addEventListener('wheel', block, {passive: false});
	window.addEventListener('touchmove', block, {passive: false});
	window.addEventListener('keydown', blockKeys);
	const unlockScroll = () => {
		window.removeEventListener('wheel', block);
		window.removeEventListener('touchmove', block);
		window.removeEventListener('keydown', blockKeys);
	};

	const tl = gsap.timeline();

	// 1. Invitation frame
	if (frame) tl.to(frame, {strokeDashoffset: 0, duration: config.frame.duration, ease: config.frame.ease}, config.frame.start);

	// 1b. Ribbon: slides in turning over once, ties its loop, and slides out (scripts/intro-ribbon.ts).
	if (ribbonSvg) {
		const {ribbon} = config;
		addRibbon(tl, ribbonSvg, {...ribbon, outAt: config.exit.start - 0.35});
	}

	// 2. Signature: one letter after another, time proportional to the length of its outline.
	const lengths = glyphs.map((g) => g.getTotalLength());
	const total = lengths.reduce((a, b) => a + b, 0) || 1;
	const signWindow = config.sign.strokeEnd - config.sign.start;
	let at = config.sign.start;
	glyphs.forEach((g, i) => {
		const duration = (signWindow * lengths[i]) / total;
		tl.to(g, {strokeDashoffset: 0, duration, ease: 'none'}, at);
		at += duration;
		tl.to(g, {fillOpacity: 1, duration: config.sign.fillDuration, ease: 'power1.out'}, at - config.sign.fillOverlap);
	});
	// The line opens from its center.
	if (pen) tl.to(pen, {scaleX: 1, duration: config.pen.duration, ease: config.pen.ease}, config.pen.start);

	// 3. Tagline: opens from the center like the line above it (clip-path: no layout work, no shift).
	if (tagline) {
		tl.fromTo(
			tagline,
			{opacity: 0, clipPath: 'inset(0% 50% 0% 50%)'},
			{opacity: 1, clipPath: 'inset(0% 0% 0% 0%)', duration: config.tagline.duration, ease: 'expo.inOut'},
			config.tagline.start,
		);
	}

	// 4. Exit: the content lifts, the two curtains rise and the photo settles underneath.
	const {exit} = config;
	tl.add(() => leave(), exit.start);
	if (content) tl.to(content, {y: -exit.contentLift, opacity: 0, duration: exit.contentDuration, ease: 'power2.in'}, exit.start);
	if (frame) tl.to(frame, {opacity: 0, duration: exit.contentDuration, ease: 'power1.in'}, exit.start);
	if (skip) tl.to(skip, {opacity: 0, duration: exit.contentDuration * 0.6, ease: 'power1.in'}, exit.start);
	const curtainAt = exit.start + exit.contentDuration * 0.5;
	if (front) tl.to(front, {clipPath: 'inset(0% 0% 100% 0%)', duration: exit.curtain, ease: exit.curtainEase}, curtainAt);
	if (back) tl.to(back, {clipPath: 'inset(0% 0% 100% 0%)', duration: exit.curtain, ease: exit.curtainEase}, curtainAt + exit.backDelay);
	if (zoom) tl.fromTo(zoom, {scale: 1.08}, {scale: 1, duration: config.heroZoom.duration, ease: config.heroZoom.ease, clearProps: 'transform'}, curtainAt + exit.backDelay);
	rise.forEach((el, i) => {
		tl.fromTo(
			el,
			{opacity: 0, y: config.heroRise.y},
			{opacity: 1, y: 0, duration: config.heroRise.duration, ease: config.heroRise.ease},
			config.heroRise.start + i * config.heroRise.gap,
		);
	});
	tl.add(() => finish());

	let left = false;
	/** The page becomes usable as soon as the intro starts fading. */
	function leave() {
		if (left) return;
		left = true;
		root.classList.add('intro-leaving');
		intro!.style.pointerEvents = 'none';
		behind.forEach((el) => (el.inert = false));
		unlockScroll();
	}

	let done = false;
	function finish() {
		if (done) return;
		done = true;
		document.removeEventListener('keydown', onKey);
		intro!.remove();
		root.classList.remove('intro-on', 'intro-leaving');
		document.getElementById('main')?.focus({preventScroll: true});
		window.dispatchEvent(new Event('intro:done'));
		window.dispatchEvent(new Event('layout:changed'));
	}

	function skipIntro() {
		if (done) return;
		tl.kill();
		leave();
		gsap.to(rise, {opacity: 1, y: 0, duration: config.skip.duration, ease: 'power2.out'});
		if (zoom) gsap.to(zoom, {scale: 1, duration: config.skip.duration, ease: 'power2.out', clearProps: 'transform'});
		gsap.to(intro, {opacity: 0, duration: config.skip.duration, ease: 'power1.out', onComplete: finish});
	}

	function onKey(e: KeyboardEvent) {
		if (e.key === 'Escape') skipIntro();
	}
	skip?.addEventListener('click', skipIntro);
	document.addEventListener('keydown', onKey);
}
