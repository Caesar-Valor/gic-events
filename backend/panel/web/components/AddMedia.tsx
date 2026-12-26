import {useEffect, useRef, useState, type FormEvent} from 'react';
import type {Category, GalleryItem} from '../../../shared/panel-types';
import {ApiFailure, api, asFailure} from '../api';
import {CATEGORY_LABELS, count} from '../format';
import {preparePhoto} from '../photos';
import {ErrorNotice} from './Notice';

interface Pending {
	key: number;
	file: File;
	state: 'waiting' | 'uploading' | 'done' | 'failed';
	message?: string;
}
const STATE_TEXT = {waiting: 'En espera', uploading: 'Subiendo…', done: 'Lista'};
let nextKey = 0;

/** Adds photos (several at once) or a YouTube video. Only the category is required. */
export function AddMedia({onItems}: {onItems: (items: GalleryItem[]) => void}) {
	const [category, setCategory] = useState<Category | ''>('');
	const [photos, setPhotos] = useState<Pending[]>([]);
	const [link, setLink] = useState('');
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState<ApiFailure | null>(null);
	const [done, setDone] = useState('');
	const input = useRef<HTMLInputElement>(null);

	useEffect(() => {
		if (!busy) return;
		// Closing now would leave photos halfway.
		const warn = (e: BeforeUnloadEvent) => e.preventDefault();
		addEventListener('beforeunload', warn);
		return () => removeEventListener('beforeunload', warn);
	}, [busy]);

	const start = (): boolean => {
		setDone('');
		setError(category ? null : new ApiFailure('other', 'Elige una categoría.'));
		return category !== '';
	};
	const mark = (key: number, state: Pending['state'], message?: string) => setPhotos((all) => all.map((p) => (p.key === key ? {...p, state, message} : p)));
	const waiting = photos.filter((p) => p.state === 'waiting' || p.state === 'failed');

	const uploadPhotos = async () => {
		if (!start() || !waiting.length) return;
		setBusy(true);
		let ready = 0;
		// One at a time: a phone does not have memory for several large photos.
		for (const {key, file} of waiting) {
			mark(key, 'uploading');
			try {
				const {large, small} = await preparePhoto(file).catch(() => {
					throw new ApiFailure('other', 'No se pudo abrir esta foto. Elige una JPG, PNG o WebP.');
				});
				const grande = (await api.uploadFile(large.blob)).archivo;
				const pequena = (await api.uploadFile(small.blob)).archivo;
				onItems((await api.addItem({tipo: 'foto', categoria: category as Category, grande, pequena, ancho: large.width, alto: large.height})).items);
				mark(key, 'done');
				ready++;
			} catch (e) {
				const failure = asFailure(e);
				mark(key, 'failed', failure.message);
				if (failure.reason === 'session') {
					setError(failure);
					break;
				}
			}
		}
		setBusy(false);
		setPhotos((all) => all.filter((p) => p.state !== 'done'));
		if (ready) setDone(`${count(ready, 'foto subida', 'fotos subidas')}. ${ready === 1 ? 'Está' : 'Están'} al final de la galería.`);
	};
	const addVideo = async (e: FormEvent) => {
		e.preventDefault();
		if (!start()) return;
		setBusy(true);
		try {
			onItems((await api.addItem({tipo: 'video', categoria: category as Category, enlace: link})).items);
			setLink('');
			setDone('Video agregado al final de la galería.');
		} catch (x) {
			setError(asFailure(x));
		} finally {
			setBusy(false);
		}
	};

	return (
		<section className="add">
			<h2>Agregar</h2>
			<fieldset className="chips" disabled={busy}>
				<legend>Categoría</legend>
				{(Object.keys(CATEGORY_LABELS) as Category[]).map((c) => (
					<label key={c} className="chip">
						<input type="radio" name="category" checked={category === c} onChange={() => (setCategory(c), setError(null))} />
						{CATEGORY_LABELS[c]}
					</label>
				))}
			</fieldset>

			<div className="stack">
				<h3>Fotos</h3>
				<input
					ref={input}
					className="sr-only"
					type="file"
					accept="image/*"
					multiple
					tabIndex={-1}
					aria-label="Fotos para subir"
					onChange={(e) => {
						const files = [...(e.currentTarget.files ?? [])];
						setDone('');
						setPhotos((all) => [...all, ...files.map((file) => ({key: nextKey++, file, state: 'waiting' as const}))]);
						e.currentTarget.value = ''; // the same photo can be chosen again
					}}
				/>
				<div className="actions">
					<button type="button" className="button" disabled={busy} onClick={() => input.current?.click()}>
						Elegir fotos
					</button>
					{waiting.length > 0 && !busy && (
						<button type="button" className="button solid" onClick={() => void uploadPhotos()}>
							{waiting.every((p) => p.state === 'failed') ? 'Reintentar' : `Subir ${count(waiting.length, 'foto', 'fotos')}`}
						</button>
					)}
				</div>
				{photos.length > 0 && (
					<ul className="uploads">
						{photos.map((p) => (
							<li key={p.key} className={p.state}>
								<span>{p.file.name}</span>
								<span>{p.state === 'failed' ? p.message : STATE_TEXT[p.state]}</span>
								{!busy && (
									<button type="button" className="text-link" aria-label={`Quitar ${p.file.name}`} onClick={() => setPhotos((all) => all.filter((x) => x.key !== p.key))}>
										Quitar
									</button>
								)}
							</li>
						))}
					</ul>
				)}
			</div>

			<form className="stack" onSubmit={addVideo}>
				<h3>Video de YouTube</h3>
				<label className="field">
					<span>Enlace del video</span>
					<input type="text" inputMode="url" autoComplete="off" autoCapitalize="off" required value={link} onChange={(e) => setLink(e.currentTarget.value)} placeholder="https://youtu.be/…" />
				</label>
				<button type="submit" className="button" disabled={busy || !link.trim()}>
					Agregar video
				</button>
			</form>
			{error && <ErrorNotice error={error} />}
			<p className={done ? 'done' : 'sr-only'} role="status">
				{done}
			</p>
		</section>
	);
}
