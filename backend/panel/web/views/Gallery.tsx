import {useCallback, useEffect, useState} from 'react';
import type {GalleryItem} from '../../../shared/panel-types';
import {api, asFailure, type ApiFailure} from '../api';
import {AddMedia} from '../components/AddMedia';
import {Confirm} from '../components/Confirm';
import {EditItem} from '../components/EditItem';
import {ErrorNotice} from '../components/Notice';
import {CATEGORY_LABELS, count} from '../format';

const cover = (g: GalleryItem) => (g.youtube_id ? `https://i.ytimg.com/vi/${g.youtube_id}/hqdefault.jpg` : `/media/${g.r2_pequena}`);

export function Gallery() {
	const [items, setItems] = useState<GalleryItem[] | null>(null);
	const [loadError, setLoadError] = useState<ApiFailure | null>(null);
	/** The error of a change, next to the item it belongs to. */
	const [error, setError] = useState<{id: string; failure: ApiFailure} | null>(null);
	const [busy, setBusy] = useState(false);
	const [done, setDone] = useState('');
	const [open, setOpen] = useState<string | null>(null);
	const [deleting, setDeleting] = useState<GalleryItem | null>(null);
	/** The button to go back to after moving an item: the browser loses the focus when it moves. */
	const [focusOn, setFocusOn] = useState<string[] | null>(null);

	const load = useCallback(() => {
		setLoadError(null);
		api.gallery().then((r) => setItems(r.items), (e) => setLoadError(asFailure(e)));
	}, []);
	useEffect(load, [load]);
	useEffect(() => {
		if (!focusOn || busy) return;
		const button = focusOn.map((id) => document.getElementById(id) as HTMLButtonElement | null).find((b) => b && !b.disabled);
		button?.focus();
		setFocusOn(null);
	}, [focusOn, busy]);

	const act = async (id: string, change: () => Promise<{items: GalleryItem[]}>, message: string): Promise<boolean> => {
		setBusy(true);
		setError(null);
		setDone('');
		try {
			setItems((await change()).items);
			setDone(message);
			return true;
		} catch (e) {
			setError({id, failure: asFailure(e)});
			return false;
		} finally {
			setBusy(false);
		}
	};
	const move = (from: number, to: number, button: string) => {
		if (!items) return;
		const ids = items.map((g) => g.id);
		const [id] = ids.splice(from, 1) as [string];
		ids.splice(to, 0, id);
		void act(id, () => api.order(ids), `«${items[from]!.titulo_es}» está ahora en el puesto ${to + 1} de ${items.length}.`).then((ok) => ok && setFocusOn([`${button}-${id}`, `before-${id}`, `after-${id}`]));
	};

	return (
		<>
			<h1>Galería</h1>
			<AddMedia onItems={setItems} />
			<section>
				<h2>En la página</h2>
				{loadError && <ErrorNotice error={loadError} retry={load} />}
				{!items && !loadError && <p role="status">Cargando…</p>}
				{items && (
					<p className="muted">
						{items.length ? `${count(items.length, 'elemento', 'elementos')}, en el orden en que se ven. Los cambios tardan hasta un minuto en verse.` : 'La galería está vacía: la página muestra las fotos con las que se publicó.'}
					</p>
				)}
				<p className="sr-only" role="status">
					{done}
				</p>
				<ol className="gallery">
					{items?.map((g, i) => (
						<li key={g.id} className={g.visible ? undefined : 'is-hidden'}>
							<img src={cover(g)} alt="" width={112} height={112} loading="lazy" />
							<div className="about">
								<strong>{g.titulo_es}</strong>
								<span>
									{CATEGORY_LABELS[g.categoria]}
									{g.tipo === 'video' && ' · Video'}
									{!g.visible && ' · Oculta'}
								</span>
								<div className="order">
									<button id={`before-${g.id}`} type="button" className="button small" disabled={busy || i === 0} onClick={() => move(i, i - 1, 'before')} aria-label={`Antes: mover «${g.titulo_es}»`}>
										Antes
									</button>
									<button id={`after-${g.id}`} type="button" className="button small" disabled={busy || i === items.length - 1} onClick={() => move(i, i + 1, 'after')} aria-label={`Después: mover «${g.titulo_es}»`}>
										Después
									</button>
									<button type="button" className="button small" aria-expanded={open === g.id} onClick={() => setOpen(open === g.id ? null : g.id)} aria-label={`Cambiar «${g.titulo_es}»`}>
										Cambiar
									</button>
								</div>
							</div>
							{open === g.id && (
								<div className="more">
									<div className="actions">
										<button id={`first-${g.id}`} type="button" className="button small" disabled={busy || i === 0} onClick={() => move(i, 0, 'first')}>
											Al principio
										</button>
										<button type="button" className="button small" disabled={busy} onClick={() => void act(g.id, () => api.changeItem(g.id, {visible: !g.visible}), g.visible ? 'Ya no se ve en la página.' : 'Ya se ve en la página.')}>
											{g.visible ? 'Ocultar' : 'Mostrar'}
										</button>
										<button type="button" className="button small" disabled={busy} onClick={() => setDeleting(g)}>
											Borrar
										</button>
									</div>
									<EditItem item={g} busy={busy} save={(changes) => act(g.id, () => api.changeItem(g.id, changes), 'Cambios guardados.')} />
								</div>
							)}
							{error?.id === g.id && <ErrorNotice error={error.failure} retry={error.failure.reason === 'other' ? load : undefined} />}
						</li>
					))}
				</ol>
			</section>
			{deleting && (
				<Confirm
					title={`¿Borrar «${deleting.titulo_es}»?`}
					action="Borrar"
					busy={busy}
					onCancel={() => setDeleting(null)}
					onConfirm={async () => {
						await act(deleting.id, () => api.deleteItem(deleting.id), `«${deleting.titulo_es}» se borró.`);
						setDeleting(null);
					}}
				>
					<img src={cover(deleting)} alt="" />
					<p>Sale de la página y no se puede recuperar. Si solo quieres quitarla un tiempo, usa «Ocultar».</p>
				</Confirm>
			)}
		</>
	);
}
