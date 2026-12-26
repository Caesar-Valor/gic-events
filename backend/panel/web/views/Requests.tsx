import {useCallback, useEffect, useState} from 'react';
import type {RequestList} from '../../../shared/panel-types';
import type {State} from '../../../shared/requests';
import {api, asFailure, type ApiFailure, type RequestQuery} from '../api';
import {ErrorNotice} from '../components/Notice';
import {STATE_LABELS, STATE_LIST, count, eventDate, eventLabel, when} from '../format';
import {Link} from '../router';

export function Requests({query, setQuery}: {query: RequestQuery; setQuery: (q: RequestQuery) => void}) {
	const [list, setList] = useState<RequestList | null>(null);
	const [error, setError] = useState<ApiFailure | null>(null);
	const [text, setText] = useState(query.q);
	const [attempt, setAttempt] = useState(0);
	const retry = useCallback(() => setAttempt((n) => n + 1), []);

	useEffect(() => {
		let current = true;
		setError(null);
		api.requests(query).then(
			(r) => current && setList(r),
			(e) => current && setError(asFailure(e)),
		);
		return () => {
			current = false;
		};
	}, [query, attempt]);
	// Searches when the person stops writing.
	useEffect(() => {
		const q = text.trim();
		if (q === query.q) return;
		const timer = setTimeout(() => setQuery({...query, q, pagina: 1}), 350);
		return () => clearTimeout(timer);
	}, [text, query, setQuery]);

	const all = list ? Object.values(list.conteos).reduce((a, b) => a + b, 0) : 0;
	const pages = list ? Math.max(1, Math.ceil(list.total / list.por_pagina)) : 1;
	const chip = (estado: State | '', label: string, n: number) => (
		<button key={label} type="button" className="chip" aria-pressed={query.estado === estado} onClick={() => setQuery({...query, estado, pagina: 1})}>
			{label} <span>{list ? n : '·'}</span>
		</button>
	);
	const goTo = (pagina: number) => {
		setQuery({...query, pagina});
		scrollTo(0, 0);
	};

	return (
		<>
			<h1>Solicitudes</h1>
			<div className="tools">
				<label className="search">
					<span className="sr-only">Buscar por nombre, celular o correo</span>
					<input type="search" value={text} onChange={(e) => setText(e.currentTarget.value)} placeholder="Nombre, celular o correo" autoComplete="off" enterKeyHint="search" />
				</label>
				<div className="chips" role="group" aria-label="Filtrar por estado">
					{chip('', 'Todas', all)}
					{STATE_LIST.map((s) => chip(s, STATE_LABELS[s], list?.conteos[s] ?? 0))}
				</div>
			</div>
			{error && <ErrorNotice error={error} retry={retry} />}
			{!list && !error && <p role="status">Cargando…</p>}
			{list && (
				<>
					<div className="summary">
						<p role="status">{count(list.total, 'solicitud', 'solicitudes')}</p>
						{list.total > 0 && (
							<a className="text-link" href={api.csvUrl(query)} download>
								Descargar CSV
							</a>
						)}
					</div>
					{list.total === 0 && <p className="empty">{query.q || query.estado ? 'Ninguna solicitud coincide. Prueba con otra búsqueda u otro estado.' : 'Todavía no ha llegado ninguna solicitud desde la página.'}</p>}
					<ul className="requests">
						{list.items.map((r) => (
							<li key={r.id} className={r.estado === 'nueva' ? 'is-new' : undefined}>
								<Link href={`/solicitudes/${r.id}`}>
									<strong>{r.borrada_en ? 'Datos borrados' : `${r.nombre} ${r.apellido}`}</strong>
									<span className="state">{STATE_LABELS[r.estado]}</span>
									<span className="event">
										{eventLabel(r.tipo_evento)} · {eventDate(r.fecha)} · {count(r.invitados, 'invitado', 'invitados')}
									</span>
									<span className="received">Recibida el {when(r.creada_en)}</span>
									{r.aviso !== 'enviado' && !r.borrada_en && <span className="warning">El aviso por correo no ha salido</span>}
								</Link>
							</li>
						))}
					</ul>
					{pages > 1 && (
						<nav className="pages" aria-label="Páginas">
							<button type="button" className="button" disabled={list.pagina <= 1} onClick={() => goTo(list.pagina - 1)}>
								Más nuevas
							</button>
							<span>
								Página {list.pagina} de {pages}
							</span>
							<button type="button" className="button" disabled={list.pagina >= pages} onClick={() => goTo(list.pagina + 1)}>
								Más viejas
							</button>
						</nav>
					)}
				</>
			)}
		</>
	);
}
