/**
 * Scroll animations (GSAP + ScrollTrigger), deliberately sober. The intro lives in scripts/intro.ts.
 *
 * Each effect is an isolated function with its own config object. `initAnimations()` wires them up;
 * it is loaded lazily from BaseLayout and does nothing with `prefers-reduced-motion: reduce`.
 *
 * Markup hooks:
 *   .reveal            titles and blocks rise 14 px while fading in (1 s, power2.out, at 85 % of the screen)
 *   .curtain           photo wrapper revealed like a soft curtain (clip-path) while its <img> settles
 *   [data-counter]     number that counts up from 0 (data-counter="25", optional data-prefix="+")
 *   .reveal.t-section, .reveal.t-statement, .reveal.team-band__title
 *                      large titles: each line slides up out of a mask (SplitText) instead of the plain rise
 *   .line-list         its 1 px caqui lines draw from left to right, one after another
 */
import {gsap} from 'gsap';
import {ScrollTrigger} from 'gsap/ScrollTrigger';
import {SplitText} from 'gsap/SplitText';

gsap.registerPlugin(ScrollTrigger, SplitText);

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const $$ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => [...root.querySelectorAll<T>(sel)];

/* ------------------------------------------------------------------ 0. Title lines out of a mask */

export const TITLE_CONFIG = {
	selector: '.reveal.t-section, .reveal.t-statement, .reveal.team-band__title',
	duration: 1.2,
	ease: 'expo.out',
	stagger: 0.09,
	start: 'top 88%',
};

/** Runs before reveal(): the titles it takes lose the .reveal class so they are animated only once. */
export function titleLines(config = TITLE_CONFIG) {
	$$(config.selector).forEach((el) => {
		el.classList.remove('reveal');
		// SplitText keeps the full text for screen readers (aria-label) and hides the line wrappers.
		const split = SplitText.create(el, {type: 'lines', mask: 'lines', linesClass: 'split-line'});
		gsap.set(split.lines, {yPercent: 105});
		ScrollTrigger.create({
			trigger: el,
			start: config.start,
			once: true,
			onEnter: () => gsap.to(split.lines, {yPercent: 0, duration: config.duration, ease: config.ease, stagger: config.stagger}),
		});
	});
}

/* ------------------------------------------------------------------ 1. Rise + fade */

export const REVEAL_CONFIG = {y: 14, duration: 1, ease: 'power2.out', start: 'top 85%', stagger: 0.12};

export function reveal(config = REVEAL_CONFIG) {
	const items = $$('.reveal');
	if (!items.length) return;
	// Siblings entering together are staggered slightly.
	ScrollTrigger.batch(items, {
		start: config.start,
		once: true,
		onEnter: (els) => gsap.fromTo(els, {y: config.y, opacity: 0}, {y: 0, opacity: 1, duration: config.duration, ease: config.ease, stagger: config.stagger}),
	});
	gsap.set(items, {opacity: 0});
}

/* ------------------------------------------------------------------ 2. Soft curtain on photos */

export const CURTAIN_CONFIG = {duration: 1.6, ease: 'power3.out', imageScale: 1.06, start: 'top 85%'};

export function curtain(config = CURTAIN_CONFIG) {
	$$('.curtain').forEach((wrap) => {
		const img = wrap.querySelector('img');
		const tl = gsap.timeline({scrollTrigger: {trigger: wrap, start: config.start, once: true}});
		tl.fromTo(wrap, {clipPath: 'inset(0 100% 0 0)'}, {clipPath: 'inset(0 0% 0 0)', duration: config.duration, ease: config.ease});
		if (img) tl.fromTo(img, {scale: config.imageScale}, {scale: 1, duration: config.duration + 0.4, ease: config.ease}, 0);
	});
}

/* ------------------------------------------------------------------ 3. Lines that draw themselves */

export const LINES_CONFIG = {duration: 0.9, ease: 'power2.inOut', stagger: 0.08, start: 'top 85%'};

/** .line-list items draw their caqui lines through the --line custom property (see base.css). */
export function drawLines(config = LINES_CONFIG) {
	$$('.line-list').forEach((list) => {
		const items = [...list.children] as HTMLElement[];
		gsap.set(items, {'--line': '0%'});
		ScrollTrigger.create({
			trigger: list,
			start: config.start,
			once: true,
			onEnter: () => gsap.to(items, {'--line': '100%', duration: config.duration, ease: config.ease, stagger: config.stagger}),
		});
	});
}

/* ------------------------------------------------------------------ 4. Counters */

export const COUNTER_CONFIG = {duration: 2, ease: 'power2.out', start: 'top 85%'};

export function counters(config = COUNTER_CONFIG) {
	$$('[data-counter]').forEach((el) => {
		const target = Number(el.dataset.counter ?? 0);
		const prefix = el.dataset.prefix ?? '';
		const value = {n: 0};
		el.textContent = `${prefix}0`;
		ScrollTrigger.create({
			trigger: el,
			start: config.start,
			once: true,
			onEnter: () =>
				gsap.to(value, {
					n: target,
					duration: config.duration,
					ease: config.ease,
					onUpdate: () => (el.textContent = `${prefix}${Math.round(value.n)}`),
				}),
		});
	});
}

/* ------------------------------------------------------------------ anchors */

/**
 * ScrollTrigger measures the page by scrolling it to the top and back. When the page was opened with an anchor
 * (e.g. /#cotizar from another page), Chrome treats that as a script scroll and drops its pending jump to the
 * anchor, so the visitor stays at the top. Put the section back in view once the measurements are done.
 */
function restoreHashTarget() {
	const id = decodeURIComponent(location.hash.slice(1));
	const target = id ? document.getElementById(id) : null;
	if (target && Math.abs(target.getBoundingClientRect().top) > 120) target.scrollIntoView({block: 'start'});
}

/* ------------------------------------------------------------------ init */

export async function initAnimations() {
	document.documentElement.classList.add('anim-ready');
	if (reducedMotion()) return; // static page: every element and number is already in its final state
	await document.fonts.ready;
	titleLines();
	reveal();
	curtain();
	drawLines();
	counters();
	ScrollTrigger.refresh();
	restoreHashTarget();
	// Components that change the page height (gallery filters, quote steps) and the intro announce it.
	window.addEventListener('layout:changed', () => ScrollTrigger.refresh());
	window.addEventListener('intro:done', () => ScrollTrigger.refresh());
}
