/**
 * Browser behaviour of the catalog page (views/CatalogPage.astro), after Fecafe's menu.js without its table mode,
 * open/closed state, dark mode and animations:
 * - search: quick searches on focus, highlights, also in descriptions, clear button, empty state with suggestions;
 * - category chips: the one on screen is solid chocolate; a click jumps to its section (no smooth scrolling: nothing moves);
 * - rows: "+" adds one, then the row shows "− n +"; the row itself opens the product sheet (quantity + "Agregar 2 · RD$ 350");
 * - the order (product id + quantity) is kept in localStorage; prices always come from the current data;
 * - order bar, order panel with "Vaciar" and the event details, toasts with "Deshacer" instead of confirmations;
 * - "Enviar por WhatsApp" opens wa.me with the message written, then "¡Gracias!".
 */
import {buildMessage, createMatcher, fillText, formatRD, formatShortDate, highlight, type MessageTexts} from './catalog';

interface Product {
	id: string;
	name: string;
	description: string;
	category: string;
	price: number;
	from: boolean;
	unit: string;
	prefix: string;
}

interface Config {
	localeTag: string;
	whatsapp: string;
	max: number;
	products: Product[];
	texts: {
		from: string;
		addLabel: string;
		addMoreLabel: string;
		removeLabel: string;
		qtyLabel: string;
		add: string;
		addCount: string;
		resultsOne: string;
		resultsMany: string;
		resultsNone: string;
		empty: string;
		errors: {name: string; date: string; datePast: string; guests: string};
		toastAdded: string;
		toastCleared: string;
		toastEmpty: string;
		toastUndone: string;
		toastDone: string;
		message: MessageTexts;
	};
}

interface Line {
	id: string;
	q: number;
}

const STORAGE_KEY = 'gic-catalogo-pedido-v1';
const TOAST_MS = 5000;
const PLUS = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
const MINUS = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><path d="M5 12h14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[c] ?? c);
const cssId = (id: string) => CSS.escape(id);
/** Free text for the WhatsApp message: no control characters (line breaks become spaces), trimmed, at most `max` characters. */
const cleanText = (value: string, max: number) =>
	Array.from(value.replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]+/g, ' ').replace(/\s+/g, ' ').trim())
		.slice(0, max)
		.join('');
/** Field limits (also set as maxlength / max in CatalogPage.astro). */
const LIMITS = {name: 80, place: 120, notes: 500, guests: 5000};
/** Today as YYYY-MM-DD in the visitor's time zone. */
const todayIso = () => {
	const d = new Date();
	return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export function initCatalog() {
	const root = document.querySelector<HTMLElement>('[data-catalog]');
	if (!root) return;
	const cfg = JSON.parse(root.dataset.config ?? '{}') as Config;
	// The order only ever goes to wa.me with this number: digits only, or the catalog does not start.
	if (!/^\d{8,15}$/.test(String(cfg.whatsapp))) return;
	const T = cfg.texts;
	const PROD = new Map(cfg.products.map((p) => [p.id, p]));
	const $ = <E extends Element = HTMLElement>(sel: string, scope: ParentNode = document) => scope.querySelector<E>(sel)!;
	const $$ = <E extends Element = HTMLElement>(sel: string, scope: ParentNode = document) => [...scope.querySelectorAll<E>(sel)];

	const bar = $('[data-bar]', root);
	const search = $<HTMLInputElement>('[data-search]', root);
	const clearBtn = $<HTMLButtonElement>('[data-clear]', root);
	const suggest = $('[data-suggest]', root);
	const catsNav = $('[data-cats]', root);
	const chips = $$<HTMLAnchorElement>('[data-cat]', root);
	const sections = $$('[data-section]', root);
	const empty = $('[data-empty]', root);
	const results = $('[data-results]', root);
	const orderBar = $('[data-order-bar]');
	const toastEl = $('[data-toast]');
	const productDialog = $<HTMLDialogElement>('[data-product-dialog]');
	const orderDialog = $<HTMLDialogElement>('[data-order-dialog]');
	const html = document.documentElement;

	/* ---------- Rows: the name becomes the button that opens the product sheet ---------- */
	$$('.item', root).forEach((li) => {
		const h = $('.item__name', li);
		const btn = document.createElement('button');
		btn.type = 'button';
		btn.className = 'item__open';
		btn.dataset.open = li.dataset.id;
		btn.append(...h.childNodes);
		h.append(btn);
	});

	/* ---------- Order ---------- */
	let order: Line[] = [];
	const valid = (l: unknown): l is Line =>
		!!l && typeof (l as Line).id === 'string' && PROD.has((l as Line).id) && Number.isInteger((l as Line).q) && (l as Line).q > 0 && (l as Line).q <= cfg.max;
	try {
		const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
		order = Array.isArray(saved) ? saved.filter(valid) : [];
	} catch {
		order = [];
	}
	const save = () => {
		try {
			localStorage.setItem(STORAGE_KEY, JSON.stringify(order));
		} catch {
			/* storage full or blocked: the order lives only on this page */
		}
	};
	const qtyOf = (id: string) => order.find((l) => l.id === id)?.q ?? 0;
	const total = () => order.reduce((sum, l) => sum + PROD.get(l.id)!.price * l.q, 0);
	const setQty = (id: string, q: number) => {
		const n = Math.min(Math.max(Math.floor(q), 0), cfg.max);
		const line = order.find((l) => l.id === id);
		if (!n) order = order.filter((l) => l.id !== id);
		else if (line) line.q = n;
		else order.push({id, q: n});
	};
	const amountHtml = (p: Product, value: number) => `${p.from ? `<small>${esc(T.from)} </small>` : ''}${formatRD(value)}`;

	const controlHtml = (p: Product) => {
		const n = qtyOf(p.id);
		const name = {name: p.name};
		if (!n) return `<button type="button" class="add" data-act="more" data-id="${esc(p.id)}" aria-label="${esc(fillText(T.addLabel, name))}">${PLUS}</button>`;
		return (
			`<div class="qty" role="group" aria-label="${esc(fillText(T.qtyLabel, name))}">` +
			`<button type="button" data-act="less" data-id="${esc(p.id)}" aria-label="${esc(fillText(T.removeLabel, name))}">${MINUS}</button>` +
			`<output aria-live="polite">${n}</output>` +
			`<button type="button" data-act="more" data-id="${esc(p.id)}" aria-label="${esc(fillText(T.addMoreLabel, name))}"${n >= cfg.max ? ' disabled' : ''}>${PLUS}</button></div>`
		);
	};
	const renderControls = (ids: Iterable<string>) => {
		for (const id of ids) {
			const box = root.querySelector<HTMLElement>(`.item[data-id="${cssId(id)}"] [data-control]`);
			if (box) box.innerHTML = controlHtml(PROD.get(id)!);
		}
	};
	const renderBar = () => {
		const has = order.length > 0;
		orderBar.hidden = !has;
		html.classList.toggle('has-order', has);
		$('[data-order-count]', orderBar).textContent = String(order.length);
		$('[data-order-total]', orderBar).textContent = formatRD(total());
	};
	/** After any change: rows, bar, storage and the open order panel. */
	const refresh = (ids: Iterable<string>) => {
		renderControls(ids);
		renderBar();
		save();
		if (orderDialog.open) renderLines();
	};

	/* ---------- Toast with "Deshacer" (instead of asking for confirmation) ---------- */
	let toastTimer = 0;
	let undo: {snapshot: Line[]; ids: string[]} | null = null;
	const hideToast = () => {
		toastEl.hidden = true;
		$('[data-toast-text]', toastEl).textContent = '';
		undo = null;
	};
	const toast = (text: string, snapshot?: Line[], ids: string[] = []) => {
		$('[data-toast-text]', toastEl).textContent = text;
		undo = snapshot ? {snapshot, ids} : null;
		$<HTMLButtonElement>('[data-toast-undo]', toastEl).hidden = !undo;
		toastEl.hidden = false;
		window.clearTimeout(toastTimer);
		toastTimer = window.setTimeout(() => {
			if (!toastEl.contains(document.activeElement)) hideToast();
		}, TOAST_MS);
	};
	toastEl.addEventListener('focusout', (e) => {
		if (!toastEl.contains(e.relatedTarget as Node)) toastTimer = window.setTimeout(hideToast, TOAST_MS);
	});
	$('[data-toast-undo]', toastEl).addEventListener('click', () => {
		if (!undo) return;
		const ids = new Set([...undo.ids, ...order.map((l) => l.id), ...undo.snapshot.map((l) => l.id)]);
		order = undo.snapshot;
		refresh(ids);
		toast(T.toastUndone);
	});
	const snapshot = () => order.map((l) => ({...l}));

	const add = (p: Product, q: number) => {
		const before = snapshot();
		setQty(p.id, qtyOf(p.id) + q);
		refresh([p.id]);
		toast(fillText(T.toastAdded, {item: q > 1 ? `${q} × ${p.name}` : p.name}), before, [p.id]);
	};

	/* Row controls: "+" adds one, "−" removes one; focus stays on the same control of that row. */
	root.addEventListener('click', (e) => {
		const target = e.target as HTMLElement;
		const act = target.closest<HTMLButtonElement>('[data-act]');
		if (act) {
			const p = PROD.get(act.dataset.id ?? '');
			if (!p) return;
			if (act.dataset.act === 'more') add(p, 1);
			else {
				setQty(p.id, qtyOf(p.id) - 1);
				refresh([p.id]);
			}
			const row = root.querySelector(`.item[data-id="${cssId(p.id)}"]`);
			(row?.querySelector<HTMLElement>(`[data-act="${act.dataset.act}"]:not(:disabled)`) ?? row?.querySelector<HTMLElement>('[data-control] button:not(:disabled)'))?.focus();
			return;
		}
		const open = target.closest<HTMLButtonElement>('[data-open]');
		if (open) openProduct(PROD.get(open.dataset.open ?? '')!, open);
	});

	/* ---------- Dialogs: focus goes back to what opened them ---------- */
	const openDialog = (d: HTMLDialogElement) => {
		d.showModal();
		html.classList.add('sheet-open');
	};
	[productDialog, orderDialog].forEach((d) => {
		d.addEventListener('close', () => {
			if (!productDialog.open && !orderDialog.open) html.classList.remove('sheet-open');
		});
		$$('[data-close]', d).forEach((b) => b.addEventListener('click', () => d.close()));
		// Tab wraps inside the dialog instead of leaving for the browser's toolbar.
		d.addEventListener('keydown', (e) => {
			if (e.key !== 'Tab') return;
			const items = $$<HTMLElement>('button, input, textarea, a[href]', d).filter((el) => !el.closest('[hidden]') && !(el as HTMLButtonElement).disabled);
			const first = items[0];
			const last = items[items.length - 1];
			if (e.shiftKey && document.activeElement === first) {
				e.preventDefault();
				last.focus();
			} else if (!e.shiftKey && document.activeElement === last) {
				e.preventDefault();
				first.focus();
			}
		});
		// A click on the backdrop closes it (the inner wrapper fills the dialog box).
		d.addEventListener('click', (e) => {
			if (e.target === d) d.close();
		});
	});

	/* ---------- Product sheet ---------- */
	let current: Product | null = null;
	let productOpener: HTMLElement | null = null;
	const pQty = $<HTMLInputElement>('[data-p-qty]', productDialog);
	const pLess = $<HTMLButtonElement>('[data-p-less]', productDialog);
	const pMore = $<HTMLButtonElement>('[data-p-more]', productDialog);
	const pAdd = $<HTMLButtonElement>('[data-p-add]', productDialog);
	const sheetQty = () => {
		const n = Number.parseInt(pQty.value, 10);
		return Number.isFinite(n) ? Math.min(Math.max(n, 1), cfg.max) : 1;
	};
	const renderSheetButton = () => {
		if (!current) return;
		const n = sheetQty();
		pLess.disabled = n <= 1;
		pMore.disabled = n >= cfg.max;
		const label = n > 1 ? fillText(T.addCount, {n}) : T.add;
		pAdd.innerHTML = `${esc(label)} · ${current.from ? `${esc(T.from)} ` : ''}${formatRD(current.price * n)}`;
	};
	function openProduct(p: Product, opener: HTMLElement) {
		current = p;
		productOpener = opener;
		$('[data-p-category]', productDialog).textContent = p.category;
		$('[data-p-name]', productDialog).textContent = p.name;
		$('[data-p-price]', productDialog).innerHTML = `${amountHtml(p, p.price)} <small>${esc(p.unit)}</small>`;
		$('[data-p-desc]', productDialog).textContent = p.description;
		pQty.value = '1';
		renderSheetButton();
		openDialog(productDialog);
	}
	pQty.addEventListener('input', renderSheetButton);
	pQty.addEventListener('change', () => {
		pQty.value = String(sheetQty());
		renderSheetButton();
	});
	pLess.addEventListener('click', () => {
		pQty.value = String(Math.max(sheetQty() - 1, 1));
		renderSheetButton();
	});
	pMore.addEventListener('click', () => {
		pQty.value = String(Math.min(sheetQty() + 1, cfg.max));
		renderSheetButton();
	});
	$('[data-product-form]', productDialog).addEventListener('submit', (e) => {
		e.preventDefault();
		if (!current) return;
		add(current, sheetQty());
		productDialog.close();
	});
	productDialog.addEventListener('close', () => {
		if (!current) return;
		const row = root.querySelector(`.item[data-id="${cssId(current.id)}"]`);
		const back = productOpener?.isConnected ? productOpener : row?.querySelector<HTMLElement>('[data-open]');
		back?.focus();
		current = null;
	});

	/* ---------- Order panel ---------- */
	const linesEl = $('[data-lines]', orderDialog);
	const form = $<HTMLFormElement>('[data-order-form]', orderDialog);
	const build = $('[data-order-build]', orderDialog);
	const done = $('[data-order-done]', orderDialog);
	const reopen = $<HTMLAnchorElement>('[data-order-reopen]', orderDialog);
	function renderLines() {
		linesEl.innerHTML = order
			.map((l) => {
				const p = PROD.get(l.id)!;
				const name = {name: p.name};
				return (
					`<li data-line="${esc(p.id)}"><div class="line__info"><span class="line__name">${esc(p.name)}</span>` +
					`<span class="line__unit">${p.from ? `${esc(T.from)} ` : ''}${formatRD(p.price)} ${esc(p.unit)}</span></div>` +
					`<div class="qty" role="group" aria-label="${esc(fillText(T.qtyLabel, name))}">` +
					`<button type="button" data-l="less" aria-label="${esc(fillText(T.removeLabel, name))}">${MINUS}</button>` +
					`<input type="number" inputmode="numeric" min="1" max="${cfg.max}" value="${l.q}" data-l="qty" aria-label="${esc(fillText(T.qtyLabel, name))}">` +
					`<button type="button" data-l="more" aria-label="${esc(fillText(T.addMoreLabel, name))}"${l.q >= cfg.max ? ' disabled' : ''}>${PLUS}</button></div>` +
					`<span class="line__amount">${amountHtml(p, p.price * l.q)}</span></li>`
				);
			})
			.join('');
		$('[data-lines-total]', orderDialog).textContent = formatRD(total());
	}
	/** Line change; keeps the focus on the same control (or the next line when this one is gone). */
	const changeLine = (id: string, q: number, control: string) => {
		const index = order.findIndex((l) => l.id === id);
		setQty(id, q);
		refresh([id]);
		if (!order.length) {
			orderDialog.close();
			toast(T.toastEmpty);
			return;
		}
		const same = linesEl.querySelector<HTMLElement>(`[data-line="${cssId(id)}"] [data-l="${control}"]:not(:disabled)`);
		const next = linesEl.querySelectorAll<HTMLElement>('li')[Math.min(index, order.length - 1)];
		(same ?? next?.querySelector<HTMLElement>('[data-l="less"]'))?.focus();
	};
	linesEl.addEventListener('click', (e) => {
		const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-l]');
		const id = b?.closest<HTMLElement>('[data-line]')?.dataset.line;
		if (!b || !id) return;
		changeLine(id, qtyOf(id) + (b.dataset.l === 'more' ? 1 : -1), b.dataset.l!);
	});
	linesEl.addEventListener('change', (e) => {
		const input = (e.target as HTMLElement).closest<HTMLInputElement>('input[data-l="qty"]');
		const id = input?.closest<HTMLElement>('[data-line]')?.dataset.line;
		if (!input || !id) return;
		const n = Number.parseInt(input.value, 10);
		changeLine(id, Number.isFinite(n) && n > 0 ? n : 1, 'qty');
	});
	const showDone = (isDone: boolean) => {
		build.hidden = isDone;
		done.hidden = !isDone;
	};
	$('[data-order-open]').addEventListener('click', () => {
		renderLines();
		showDone(false);
		clearErrors();
		$<HTMLInputElement>('#co-date', form).min = todayIso();
		openDialog(orderDialog);
	});
	orderDialog.addEventListener('close', () => {
		const opener = $<HTMLButtonElement>('[data-order-open]');
		if (!orderBar.hidden) opener.focus();
		else $('#main').focus({preventScroll: true});
	});
	const clearAll = (text: string, withUndo: boolean) => {
		const before = snapshot();
		const ids = order.map((l) => l.id);
		order = [];
		refresh(ids);
		orderDialog.close();
		toast(text, withUndo ? before : undefined, ids);
	};
	$('[data-order-clear]', orderDialog).addEventListener('click', () => clearAll(T.toastCleared, true));
	$('[data-order-finish]', orderDialog).addEventListener('click', () => clearAll(T.toastDone, true));
	$('[data-order-back]', orderDialog).addEventListener('click', () => {
		showDone(false);
		$('#catalog-order-title', orderDialog).focus();
	});

	/* Event details: name and date are required; guests, if written, must be a whole number. */
	const fields = {
		name: $<HTMLInputElement>('#co-name', form),
		date: $<HTMLInputElement>('#co-date', form),
		guests: $<HTMLInputElement>('#co-guests', form),
		place: $<HTMLInputElement>('#co-place', form),
		notes: $<HTMLTextAreaElement>('#co-notes', form),
	};
	const setError = (input: HTMLInputElement, message: string) => {
		const err = $(`#${input.id}-error`, form);
		err.textContent = message;
		err.hidden = !message;
		if (message) {
			input.setAttribute('aria-invalid', 'true');
			input.setAttribute('aria-describedby', err.id);
		} else {
			input.removeAttribute('aria-invalid');
			input.removeAttribute('aria-describedby');
		}
	};
	function clearErrors() {
		[fields.name, fields.date, fields.guests].forEach((f) => setError(f, ''));
	}
	form.addEventListener('submit', (e) => {
		e.preventDefault();
		clearErrors();
		const name = cleanText(fields.name.value, LIMITS.name);
		const date = /^\d{4}-\d{2}-\d{2}$/.test(fields.date.value) ? fields.date.value : '';
		const guests = fields.guests.value.trim();
		const invalid: HTMLInputElement[] = [];
		if (!name) setError(fields.name, T.errors.name), invalid.push(fields.name);
		if (!date) setError(fields.date, T.errors.date), invalid.push(fields.date);
		else if (date < todayIso()) setError(fields.date, T.errors.datePast), invalid.push(fields.date);
		if (guests && !(/^\d+$/.test(guests) && Number(guests) > 0 && Number(guests) <= LIMITS.guests)) setError(fields.guests, T.errors.guests), invalid.push(fields.guests);
		if (invalid.length) {
			invalid[0].focus();
			return;
		}
		const text = buildMessage(
			T.message,
			T.from,
			order.map((l) => {
				const p = PROD.get(l.id)!;
				return {quantity: l.q, name: p.prefix ? `${p.prefix} ${p.name}` : p.name, amount: p.price * l.q, from: p.from};
			}),
			{
				date: formatShortDate(date, cfg.localeTag),
				place: cleanText(fields.place.value, LIMITS.place),
				guests: String(Number(guests) || ''),
				name,
				notes: cleanText(fields.notes.value, LIMITS.notes),
			},
		);
		const url = `https://wa.me/${cfg.whatsapp}?text=${encodeURIComponent(text)}`;
		reopen.href = url;
		window.open(url, '_blank', 'noopener,noreferrer');
		showDone(true);
		$('[data-done-title]', orderDialog).focus();
	});

	/* ---------- Search ---------- */
	const showSuggestions = () => {
		suggest.hidden = !(document.activeElement === search && !search.value);
	};
	const applySearch = () => {
		const m = createMatcher(search.value, cfg.products);
		root.classList.toggle('is-searching', m.active);
		clearBtn.hidden = !search.value;
		let count = 0;
		sections.forEach((sec) => {
			let visible = 0;
			$$('.item', sec).forEach((li) => {
				const p = PROD.get(li.dataset.id ?? '')!;
				const ok = m.test(p);
				li.hidden = !ok;
				if (ok) visible++;
				$('[data-name]', li).innerHTML = highlight(p.name, ok ? m.terms : []);
				$('[data-desc]', li).innerHTML = highlight(p.description, ok ? m.terms : []);
			});
			sec.hidden = !visible;
			count += visible;
		});
		chips.forEach((a) => ((a.parentElement as HTMLElement).hidden = !!document.getElementById(a.dataset.cat ?? '')?.hidden));
		empty.hidden = count > 0;
		if (!count) $('[data-empty-title]', empty).textContent = fillText(T.empty, {q: search.value.trim()});
		results.textContent = !m.active ? '' : count === 0 ? T.resultsNone : count === 1 ? T.resultsOne : fillText(T.resultsMany, {n: count});
		// Back to the top of the list when the results start above the screen.
		const listTop = $('[data-list]', root).getBoundingClientRect().top + window.scrollY - topOffset();
		if (window.scrollY > listTop) window.scrollTo({top: Math.max(listTop, 0)});
		markVisible();
	};
	search.addEventListener('input', () => {
		showSuggestions();
		applySearch();
	});
	search.addEventListener('focus', showSuggestions);
	search.addEventListener('keydown', (e) => {
		if (e.key === 'Enter') search.blur();
		// Esc: first clears the search, then closes the quick searches.
		if (e.key === 'Escape') {
			if (search.value) {
				search.value = '';
				applySearch();
				showSuggestions();
			} else suggest.hidden = true;
		}
	});
	// Quick searches hide only when focus leaves the search area (so they can be reached with Tab).
	$('[data-search-area]', root).addEventListener('focusout', (e) => {
		if (!(e.currentTarget as HTMLElement).contains(e.relatedTarget as Node)) suggest.hidden = true;
	});
	clearBtn.addEventListener('click', () => {
		search.value = '';
		applySearch();
		search.focus();
	});
	root.addEventListener('click', (e) => {
		const s = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-suggestion]');
		if (!s) return;
		search.value = s.dataset.suggestion ?? '';
		suggest.hidden = true;
		applySearch();
		search.focus();
		suggest.hidden = true;
	});

	/* ---------- Categories: the one on screen is marked; a click jumps to it ---------- */
	const topOffset = () => (document.querySelector('[data-header]')?.getBoundingClientRect().height ?? 0) + bar.getBoundingClientRect().height;
	let marked = '';
	let lockUntil = 0;
	const mark = (id: string) => {
		if (id === marked) return;
		marked = id;
		chips.forEach((a) => {
			const on = a.dataset.cat === id;
			if (on) {
				a.setAttribute('aria-current', 'true');
				// Bring the chip into view inside the sideways list (instantly).
				const nav = catsNav.getBoundingClientRect();
				const r = a.getBoundingClientRect();
				if (r.left < nav.left || r.right > nav.right) catsNav.scrollLeft += r.left - nav.left - (nav.width - r.width) / 2;
			} else a.removeAttribute('aria-current');
		});
	};
	const onScreen: Record<string, boolean> = {};
	function markVisible() {
		if (Date.now() < lockUntil) return;
		const first = sections.find((s) => !s.hidden && onScreen[s.id]);
		if (first) mark(first.id);
	}
	let observer: IntersectionObserver | null = null;
	const watch = () => {
		observer?.disconnect();
		observer = new IntersectionObserver(
			(entries) => {
				entries.forEach((en) => (onScreen[en.target.id] = en.isIntersecting));
				markVisible();
			},
			{rootMargin: `-${Math.round(topOffset() + 4)}px 0px -55% 0px`},
		);
		sections.forEach((s) => observer!.observe(s));
	};
	// After a chip click the mark stays on it for a moment; the visitor's own scrolling releases it at once.
	const release = () => {
		lockUntil = 0;
	};
	window.addEventListener('wheel', release, {passive: true});
	window.addEventListener('touchstart', release, {passive: true});
	let ticking = false;
	window.addEventListener(
		'scroll',
		() => {
			if (ticking) return;
			ticking = true;
			requestAnimationFrame(() => {
				ticking = false;
				markVisible();
			});
		},
		{passive: true},
	);
	catsNav.addEventListener('click', (e) => {
		const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('[data-cat]');
		const sec = a && document.getElementById(a.dataset.cat ?? '');
		if (!a || !sec) return;
		e.preventDefault();
		mark(sec.id);
		lockUntil = Date.now() + 600;
		// Lists off screen are laid out only once they come near (content-visibility), which can move the
		// section after the jump: aim again on the next two frames.
		const aim = () => window.scrollTo({top: sec.getBoundingClientRect().top + window.scrollY - topOffset() + 1});
		aim();
		requestAnimationFrame(() => {
			aim();
			requestAnimationFrame(aim);
		});
		history.replaceState(null, '', `#${sec.id}`);
		$('.cat__title', sec).focus({preventScroll: true});
	});

	/* The bar height (search + quick searches + chips) feeds the sticky photo and the section offsets. */
	const syncBar = () => {
		root.style.setProperty('--catalog-bar-h', `${Math.round(bar.getBoundingClientRect().height)}px`);
		watch();
	};
	new ResizeObserver(syncBar).observe(bar);

	/* ---------- Start ---------- */
	renderControls(PROD.keys());
	renderBar();
	syncBar();
	if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
}
