import {useState, type FormEvent} from 'react';
import type {GalleryItem} from '../../../shared/panel-types';
import {CATEGORY_LABELS, FORMAT_LABELS} from '../format';

const TEXTS = [
	['titulo_es', 'Título en español', 80],
	['titulo_en', 'Título en inglés', 80],
	['alt_es', 'Descripción en español', 200],
	['alt_en', 'Descripción en inglés', 200],
] as const;
type Draft = Pick<GalleryItem, 'categoria' | 'formato' | (typeof TEXTS)[number][0]>;
const draftOf = ({categoria, formato, titulo_es, titulo_en, alt_es, alt_en}: GalleryItem): Draft => ({categoria, formato, titulo_es, titulo_en, alt_es, alt_en});

/** Category, size in the mosaic and texts of one item. Only what changed is sent. */
export function EditItem({item, busy, save}: {item: GalleryItem; busy: boolean; save: (changes: Partial<GalleryItem>) => Promise<boolean>}) {
	const [draft, setDraft] = useState<Partial<Draft>>({});
	const value = {...draftOf(item), ...draft};
	const changes = Object.fromEntries(Object.entries(draft).filter(([k, v]) => v !== item[k as keyof Draft])) as Partial<GalleryItem>;
	const submit = async (e: FormEvent) => {
		e.preventDefault();
		if (await save(changes)) setDraft({});
	};
	return (
		<form className="stack" onSubmit={submit}>
			<div className="two">
				<label className="field">
					<span>Categoría</span>
					<select value={value.categoria} onChange={(e) => setDraft({...draft, categoria: e.currentTarget.value as Draft['categoria']})}>
						{Object.entries(CATEGORY_LABELS).map(([k, label]) => (
							<option key={k} value={k}>
								{label}
							</option>
						))}
					</select>
				</label>
				<label className="field">
					<span>Tamaño en la página</span>
					<select value={value.formato} onChange={(e) => setDraft({...draft, formato: e.currentTarget.value as Draft['formato']})}>
						{Object.entries(FORMAT_LABELS).map(([k, label]) => (
							<option key={k} value={k}>
								{label}
							</option>
						))}
					</select>
				</label>
			</div>
			{TEXTS.map(([name, label, max]) => (
				<label key={name} className="field">
					<span>{label}</span>
					<input type="text" maxLength={max} value={value[name]} onChange={(e) => setDraft({...draft, [name]: e.currentTarget.value})} />
				</label>
			))}
			<small className="muted">La descripción la leen las personas que no pueden ver la foto y Google.</small>
			<button type="submit" className="button solid" disabled={busy || !Object.keys(changes).length}>
				Guardar cambios
			</button>
		</form>
	);
}
