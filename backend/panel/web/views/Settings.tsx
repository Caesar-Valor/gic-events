import {useCallback, useEffect, useState, type FormEvent} from 'react';
import type {Settings as Values} from '../../../shared/panel-types';
import {api, asFailure, type ApiFailure} from '../api';
import {Confirm} from '../components/Confirm';
import {ErrorNotice} from '../components/Notice';

export function Settings() {
	const [saved, setSaved] = useState<Values | null>(null);
	const [email, setEmail] = useState('');
	const [months, setMonths] = useState('');
	const [error, setError] = useState<ApiFailure | null>(null);
	const [loadError, setLoadError] = useState<ApiFailure | null>(null);
	const [done, setDone] = useState('');
	const [busy, setBusy] = useState(false);
	const [confirming, setConfirming] = useState(false);

	const receive = (v: Values) => {
		setSaved(v);
		setEmail(v.correo_destino ?? '');
		setMonths(v.meses_conservacion?.toString() ?? '');
	};
	const load = useCallback(() => {
		setLoadError(null);
		api.settings().then(receive, (e) => setLoadError(asFailure(e)));
	}, []);
	useEffect(load, [load]);

	const act = async (action: () => Promise<void>, message: string) => {
		setBusy(true);
		setError(null);
		setDone('');
		try {
			await action();
			setDone(message);
		} catch (e) {
			setError(asFailure(e));
		} finally {
			setBusy(false);
			setConfirming(false);
		}
	};
	const next: Values = {correo_destino: email.trim() || null, meses_conservacion: months.trim() ? Number(months) : null};
	const save = () => act(async () => receive(await api.saveSettings(next)), 'Ajustes guardados.');
	// Fewer months than before (or a limit where there was none) erases data that is kept today.
	const erasesMore = next.meses_conservacion !== null && next.meses_conservacion < (saved?.meses_conservacion ?? Infinity);
	const submit = (e: FormEvent) => {
		e.preventDefault();
		if (erasesMore) setConfirming(true);
		else void save();
	};

	if (!saved) return loadError ? <ErrorNotice error={loadError} retry={load} /> : <p role="status">Cargando…</p>;
	const changed = next.correo_destino !== saved.correo_destino || next.meses_conservacion !== saved.meses_conservacion;
	return (
		<>
			<h1>Ajustes</h1>
			<form className="stack" onSubmit={submit}>
				<label className="field">
					<span>Correo que recibe los avisos</span>
					<input type="email" value={email} onChange={(e) => setEmail(e.currentTarget.value)} autoComplete="off" aria-describedby="email-help" />
					<small id="email-help">Cada solicitud nueva llega a este correo.</small>
				</label>
				<label className="field">
					<span>Meses que se guardan las solicitudes</span>
					<input type="number" inputMode="numeric" min={6} max={120} step={1} value={months} onChange={(e) => setMonths(e.currentTarget.value)} aria-describedby="months-help" />
					<small id="months-help">De 6 a 120. Pasado ese tiempo se borran solos los datos de la persona, una vez al día. Vacío: no se borra nada.</small>
				</label>
				<button type="submit" className="button solid" disabled={busy || !changed}>
					Guardar ajustes
				</button>
			</form>
			{error && <ErrorNotice error={error} />}
			<p className={done ? 'done' : 'sr-only'} role="status">
				{done}
			</p>
			<section>
				<h2>Probar el correo</h2>
				<p>{saved.correo_destino ? `Manda un correo de prueba a ${saved.correo_destino}. Si no llega en unos minutos, mira en «No deseados».` : 'Guarda primero el correo que recibe los avisos.'}</p>
				<button type="button" className="button" disabled={busy || changed || !saved.correo_destino} onClick={() => void act(async () => void (await api.testEmail()), 'Correo de prueba enviado.')}>
					Enviar correo de prueba
				</button>
			</section>
			{confirming && (
				<Confirm title={`¿Guardar las solicitudes solo ${next.meses_conservacion} meses?`} action="Guardar" busy={busy} onCancel={() => setConfirming(false)} onConfirm={() => void save()}>
					<p>Esta madrugada se borrarán los datos y las notas de las solicitudes más viejas, y así cada día. Lo borrado no se puede recuperar desde el panel.</p>
				</Confirm>
			)}
		</>
	);
}
