/**
 * All site animations (GSAP + ScrollTrigger + SplitText + ScrollSmoother).
 *
 * Each effect is an isolated function with its own config object, so any of them can be tuned
 * or replaced without touching the others. `initAnimations()` wires them up; it is loaded lazily
 * from BaseLayout (dynamic import) and does nothing with `prefers-reduced-motion: reduce`.
 *
 * Markup hooks:
 *   .title-anim        heading revealed line by line
 *   .fade-left         slides in from the left (staggered per group)
 *   .img-anim          curtain reveal (wrapper + its <img>)
 *   [data-counter]     odometer counter (data-counter="25")
 *   [data-marquee]     infinite marquee (track = first child, duplicated)
 *   [data-hero]        hero: photo crossfade (only with 2+ photos) + text entrance
 *   [data-header]      fixed header after scrolling
 *   [data-scroll-top]  back-to-top ring progress
 */
import {gsap} from 'gsap';
import {ScrollSmoother} from 'gsap/ScrollSmoother';
import {ScrollTrigger} from 'gsap/ScrollTrigger';
import {SplitText} from 'gsap/SplitText';
import {FLAGS} from '../config';

gsap.registerPlugin(ScrollTrigger, SplitText, ScrollSmoother);

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const $$ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => [...root.querySelectorAll<T>(sel)];

/* ------------------------------------------------------------------ 1. Titles */

export const TITLE_CONFIG = {
	perspective: 400,
	from: {opacity: 0, rotationX: -80, transformOrigin: 'top center -50'},
	duration: 1,
	delay: 0.3,
	stagger: 0.1,
	start: 'top 90%',
};

export function titleAnimation(config = TITLE_CONFIG) {
	$$('.title-anim').forEach((el) => {
		el.style.perspective = `${config.perspective}px`;
		const split = SplitText.create(el, {type: 'lines', linesClass: 'split-line'});
		gsap.from(split.lines, {
			...config.from,
			duration: config.duration,
			delay: config.delay,
			stagger: config.stagger,
			scrollTrigger: {trigger: el, start: config.start, once: true},
		});
	});
}

/* ------------------------------------------------------------------ 2. Fade from the left */

export const FADE_LEFT_CONFIG = {x: -50, duration: 1, ease: 'power2.out', start: 'top center+=300', step: 0.2};

export function fadeLeft(config = FADE_LEFT_CONFIG) {
	// Elements are staggered within their closest section (0.2 s each), like the original.
	const groups = new Map<Element, HTMLElement[]>();
	$$('.fade-left').forEach((el) => {
		const key = el.closest('section') ?? document.body;
		groups.set(key, [...(groups.get(key) ?? []), el]);
	});
	groups.forEach((els) =>
		els.forEach((el, i) =>
			gsap.from(el, {
				x: config.x,
				opacity: 0,
				duration: config.duration,
				ease: config.ease,
				delay: i * config.step,
				scrollTrigger: {trigger: el, start: config.start, once: true},
			}),
		),
	);
}

/* ------------------------------------------------------------------ 3. Image curtain reveal */

export const IMG_REVEAL_CONFIG = {duration: 1.5, ease: 'power2.out', toggleActions: 'restart none none reset', start: 'top 85%'};

export function imageReveal(config = IMG_REVEAL_CONFIG) {
	$$('.img-anim').forEach((wrap) => {
		const img = wrap.querySelector('img');
		wrap.style.overflow = 'hidden';
		const tl = gsap.timeline({scrollTrigger: {trigger: wrap, start: config.start, toggleActions: config.toggleActions}});
		tl.from(wrap, {xPercent: -100, duration: config.duration, ease: config.ease});
		if (img) tl.from(img, {xPercent: 100, duration: config.duration, ease: config.ease}, 0);
	});
}

/* ------------------------------------------------------------------ 4. Smooth scroll */

export const SMOOTH_CONFIG = {smooth: 1.2, effects: false, smoothTouch: false as const};

export function smoothScroll(config = SMOOTH_CONFIG) {
	if (!document.getElementById('smooth-wrapper')) return null;
	return ScrollSmoother.create({wrapper: '#smooth-wrapper', content: '#smooth-content', ...config});
}

/* ------------------------------------------------------------------ 5. Odometer counters */

export const COUNTER_CONFIG = {duration: 2, ease: 'power3.out', start: 'top 85%', digitStagger: 0.12};

export function counters(config = COUNTER_CONFIG) {
	$$('[data-counter]').forEach((el) => {
		const target = String(el.dataset.counter ?? '0');
		// Build one rolling column (0–9) per digit; the real value stays readable for assistive tech.
		el.setAttribute('aria-label', el.textContent?.trim() ?? target);
		el.textContent = '';
		const columns = [...target].map((digit) => {
			const col = document.createElement('span');
			col.className = 'odometer__digit';
			col.setAttribute('aria-hidden', 'true');
			const strip = document.createElement('span');
			strip.className = 'odometer__strip';
			strip.innerHTML = Array.from({length: 10}, (_, n) => `<span>${n}</span>`).join('');
			col.append(strip);
			el.append(col);
			return {strip, digit: Number(digit)};
		});
		gsap.set(columns.map((c) => c.strip), {yPercent: 0});
		ScrollTrigger.create({
			trigger: el,
			start: config.start,
			once: true,
			onEnter: () =>
				columns.forEach((c, i) =>
					gsap.to(c.strip, {yPercent: -c.digit * 10, duration: config.duration, ease: config.ease, delay: i * config.digitStagger}),
				),
		});
	});
}

/* ------------------------------------------------------------------ 6. Marquee */

export const MARQUEE_CONFIG = {pixelsPerSecond: 60};

export function marquee(config = MARQUEE_CONFIG) {
	$$('[data-marquee]').forEach((wrap) => {
		const track = wrap.firstElementChild as HTMLElement | null;
		if (!track) return;
		// Repeat the content until it is at least twice the viewport, then loop over exactly half (no jumps).
		const original = track.innerHTML;
		while (track.scrollWidth < wrap.clientWidth * 2) track.insertAdjacentHTML('beforeend', original);
		track.insertAdjacentHTML('beforeend', track.innerHTML);
		const half = track.scrollWidth / 2;
		gsap.to(track, {x: -half, duration: half / config.pixelsPerSecond, ease: 'none', repeat: -1});
	});
}

/* ------------------------------------------------------------------ 7. Hero */

export const HERO_CONFIG = {interval: 5, fade: 1.2, textFrom: {y: 40, opacity: 0}, textDuration: 0.9, textStagger: 0.15};

export function hero(config = HERO_CONFIG) {
	const root = document.querySelector<HTMLElement>('[data-hero]');
	if (!root) return;
	const slides = $$('[data-hero-slide]', root);
	const texts = $$('[data-hero-text]', root);
	const enterTexts = () => gsap.fromTo(texts, config.textFrom, {y: 0, opacity: 1, duration: config.textDuration, stagger: config.textStagger, ease: 'power2.out'});
	enterTexts();
	if (slides.length < 2) return; // one photo: static
	let current = 0;
	gsap.set(slides, {opacity: 0});
	gsap.set(slides[0], {opacity: 1});
	window.setInterval(() => {
		const next = (current + 1) % slides.length;
		gsap.to(slides[current], {opacity: 0, duration: config.fade});
		gsap.to(slides[next], {opacity: 1, duration: config.fade});
		current = next;
		enterTexts();
	}, config.interval * 1000);
}

/* ------------------------------------------------------------------ 8. Header */

export const HEADER_CONFIG = {offset: 158};

export function stickyHeader(config = HEADER_CONFIG) {
	const header = document.querySelector<HTMLElement>('[data-header]');
	if (!header) return;
	const update = (scroll: number) => header.classList.toggle('is-sticky', scroll > config.offset);
	ScrollTrigger.create({start: 0, end: 'max', onUpdate: (self) => update(self.scroll())});
	update(window.scrollY);
}

/* ------------------------------------------------------------------ 9. Back-to-top ring */

export function scrollTopProgress() {
	const btn = document.querySelector<HTMLElement>('[data-scroll-top]');
	const ring = btn?.querySelector<SVGCircleElement>('[data-scroll-ring]');
	if (!btn || !ring) return;
	const length = ring.getTotalLength();
	ring.style.strokeDasharray = `${length}`;
	ScrollTrigger.create({
		start: 0,
		end: 'max',
		onUpdate: (self) => {
			ring.style.strokeDashoffset = `${length * (1 - self.progress)}`;
			btn.classList.toggle('is-visible', self.scroll() > 300);
		},
	});
}

/* ------------------------------------------------------------------ 10. Custom cursor (flag, off) */

export const CURSOR_CONFIG = {size: 30, lag: 0.15};

export function customCursor(config = CURSOR_CONFIG) {
	if (!FLAGS.ENABLE_CUSTOM_CURSOR || !window.matchMedia('(pointer: fine)').matches) return;
	const dot = document.createElement('div');
	dot.className = 'custom-cursor';
	Object.assign(dot.style, {width: `${config.size}px`, height: `${config.size}px`});
	document.body.append(dot);
	const xTo = gsap.quickTo(dot, 'x', {duration: config.lag * 3});
	const yTo = gsap.quickTo(dot, 'y', {duration: config.lag * 3});
	window.addEventListener('pointermove', (e) => {
		xTo(e.clientX - config.size / 2);
		yTo(e.clientY - config.size / 2);
	});
}

/* ------------------------------------------------------------------ init */

export async function initAnimations() {
	document.documentElement.classList.add('anim-ready');
	if (reducedMotion()) {
		// Static page: counters show their final value and nothing moves.
		scrollTopProgress();
		stickyHeader();
		return;
	}
	await document.fonts.ready; // SplitText must measure the final font
	smoothScroll();
	stickyHeader();
	hero();
	titleAnimation();
	fadeLeft();
	imageReveal();
	counters();
	marquee();
	scrollTopProgress();
	customCursor();
	ScrollTrigger.refresh();
	// Components that change the page height (gallery filters, accordions) announce it.
	window.addEventListener('layout:changed', () => ScrollTrigger.refresh());
}
