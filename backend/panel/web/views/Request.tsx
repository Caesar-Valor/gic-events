import {useCallback, useEffect, useState, type FormEvent} from 'react';
import {formatTime} from '../../../../src/lib/format';
import {budgetLabel} from '../../../../src/lib/request-options';
import type {RequestDetail} from '../../../shared/panel-types';
import {whatsappDigits, type State} from '../../../shared/requests';
import {api, asFailure, type ApiFailure} from '../api';
import {Confirm} from '../components/Confirm';
import {ErrorNotice} from '../components/Notice';
import {STATE_LABELS, STATE_LIST, eventDate, eventLabel, when} from '../format';
import {Link} from '../router';

export function RequestView({id}: {id: string}) {
	const [data, setData] = useState<RequestDetail | null>(null);
	const [error, setError] = useState<ApiFailure | null>(null);
	const [actionError, setActionError] = useState<ApiFailure | null>(null);
	const [busy, setBusy] = useState(false);
	const [done, setDone] = useState('');
	const [note, setNote] = useState('');
	const [confirming, setConfirming] = useState(false);

	const load = useCallback(() => {
		setError(null);
		api.request(id).then(setData, (e) => setError(asFailure(e)));
	}, [id]);
	useEffect(load, [load]);

	/** Runs a change and shows how it went. */
	const act = async (change: () => Promise<RequestDetail>, message: string): Promise<boolean> => {
		setBusy(true);
		setActionError(null);
		setDone('');
		try {
			setData(await change());
			setDone(message);
			return true;
		} catch (e) {
			setActionError(asFailure(e));
			return false;
		} finally {
			setBusy(false);
		}
	};
	const saveNote = async (e: FormEvent) => {
		e.preventDefault();
		if (await act(() => api.addNote(id, note), 'Nota guardada.')) setNote('');
	};
	const resend = async () => {
		if (!(await act(() => api.resend(id), 'Aviso enviado.'))) api.request(id).then(setData, () => {});
	};

	const back = (
		<Link className="text-link" href="/">
			← Solicitudes
		</Link>
	);
	if (!data) {
		return (
			<>
				{back}
				{error ? <ErrorNotice error={error} retry={load} /> : <p role="status">Cargando…</p>}
			</>
		);
	}
	const {solicitud: r, notas} = data;
	const erased = r.borrada_en !== null;
	const rows: [string, string | null][] = [
		['Tipo de evento', eventLabel(r.tipo_evento)],
		['Fecha', eventDate(r.fecha)],
		['Hora', r.hora ? formatTime(r.hora, 'es') : 'Sin hora'],
		...(erased ? [] : ([['Lugar', r.lugar ?? 'Sin lugar']] as [string, string][])),
		['Invitados', r.invitados.toLocaleString('en-US')],
		['Presupuesto', budgetLabel(r.presupuesto, r.moneda, 'es')],
		...(erased
			? []
			: ([
					['WhatsApp', `${r.pre_celular} ${r.celular}`],
					['Correo', r.correo],
				] as [string, string][])),
		['Idioma', r.idioma === 'es' ? 'Español' : 'Inglés'],
		['Recibida', when(r.creada_en)],
	];

	return (
		<>
			{back}
			<h1>{erased ? 'Datos borrados' : `${r.nombre} ${r.apellido}`}</h1>
			{erased && <p>Los datos de esta persona se borraron el {when(r.borrada_en!)}. Queda solo la información del evento.</p>}
			{!erased && (
				<div className="actions">
					<a className="button solid" href={`https://wa.me/${whatsappDigits(r.pre_celular!, r.celular!)}`} target="_blank" rel="noopener noreferrer">
						Escribir por WhatsApp
					</a>
					<a className="button" href={`mailto:${encodeURIComponent(r.correo!).replace('%40', '@')}?subject=${encodeURIComponent(r.idioma === 'es' ? 'Tu solicitud a GIC Events' : 'Your request to GIC Events')}`}>
						Responder por correo
					</a>
				</div>
			)}
			{r.aviso !== 'enviado' && !erased && (
				<div className="notice">
					<p>
						<strong>El aviso por correo no ha salido.</strong> {r.aviso_error}
					</p>
					<button type="button" className="button" disabled={busy} onClick={resend}>
						Reenviar aviso
					</button>
				</div>
			)}
			{actionError && <ErrorNotice error={actionError} />}
			<p className={done ? 'done' : 'sr-only'} role="status">
				{done}
			</p>

			<label className="field">
				<span>Estado</span>
				<select value={r.estado} disabled={busy} onChange={(e) => void act(() => api.setState(id, e.currentTarget.value as State), 'Estado guardado.')}>
					{STATE_LIST.map((s) => (
						<option key={s} value={s}>
							{STATE_LABELS[s]}
						</option>
					))}
				</select>
			</label>

			<dl className="data">
				{rows.map(([k, v]) => (
					<div key={k}>
						<dt>{k}</dt>
						<dd>{v}</dd>
					</div>
				))}
			</dl>
			{!erased && (
				<section>
					<h2>Mensaje</h2>
					<p className="message">{r.mensaje}</p>
				</section>
			)}

			<section>
				<h2>Notas</h2>
				{!notas.length && <p className="muted">Todavía no hay notas.</p>}
				<ul className="notes">
					{notas.map((n) => (
						<li key={n.id}>
							<p className="message">{n.texto}</p>
							<small>
								{n.autor} · {when(n.creada_en)}
							</small>
						</li>
					))}
				</ul>
				{!erased && (
					<form className="stack" onSubmit={saveNote}>
						<label className="field">
							<span>Nueva nota</span>
							<textarea rows={3} maxLength={2000} required value={note} onChange={(e) => setNote(e.currentTarget.value)} />
						</label>
						<button type="submit" className="button" disabled={busy || !note.trim()}>
							Guardar nota
						</button>
					</form>
				)}
			</section>

			{!erased && (
				<section className="danger">
					<h2>Borrar datos de la persona</h2>
					<p>Úsalo si la persona pide que borren sus datos.</p>
					<button type="button" className="button" disabled={busy} onClick={() => setConfirming(true)}>
						Borrar datos de la persona
					</button>
				</section>
			)}
			{confirming && (
				<Confirm
					title={`¿Borrar los datos de ${r.nombre} ${r.apellido}?`}
					action="Borrar datos"
					busy={busy}
					onCancel={() => setConfirming(false)}
					onConfirm={async () => {
						await act(() => api.erase(id), 'Datos borrados.');
						setConfirming(false);
					}}
				>
					<p>Se borran su nombre, celular, correo, lugar, mensaje y todas las notas. No se puede deshacer.</p>
					<p>El correo de aviso sigue en la bandeja de quien lo recibió: bórralo también ahí.</p>
				</Confirm>
			)}
		</>
	);
}
