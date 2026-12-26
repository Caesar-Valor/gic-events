import {useCallback, useEffect, useRef, useState} from 'react';
import type {Me} from '../../shared/panel-types';
import {api, asFailure, type ApiFailure, type RequestQuery} from './api';
import {ErrorNotice} from './components/Notice';
import {Link, usePath} from './router';
import {Gallery} from './views/Gallery';
import {RequestView} from './views/Request';
import {Requests} from './views/Requests';
import {Settings} from './views/Settings';

export function App() {
	const [me, setMe] = useState<Me | null>(null);
	const [error, setError] = useState<ApiFailure | null>(null);
	const path = usePath();
	// It lives here so that going back from a request finds the same list.
	const [query, setQuery] = useState<RequestQuery>({q: '', estado: '', pagina: 1});

	const load = useCallback(() => {
		setError(null);
		api.me().then(setMe, (e) => setError(asFailure(e)));
	}, []);
	useEffect(load, [load]);

	const admin = me?.rol === 'admin';
	const id = /^\/solicitudes\/([a-f0-9]{32})$/.exec(path)?.[1];
	const section = !admin || path.startsWith('/galeria') ? 'galeria' : path.startsWith('/ajustes') ? 'ajustes' : 'solicitudes';
	const title = section === 'galeria' ? 'Galería' : section === 'ajustes' ? 'Ajustes' : id ? 'Solicitud' : 'Solicitudes';
	useEffect(() => {
		document.title = `${title} · GIC Events`;
	}, [title]);

	// When the screen changes, screen readers start at its title.
	const main = useRef<HTMLElement>(null);
	const first = useRef(true);
	useEffect(() => {
		if (first.current) first.current = false;
		else main.current?.focus({preventScroll: true});
	}, [path]);

	const tab = (href: string, name: string, text: string) => (
		<Link href={href} aria-current={section === name ? 'page' : undefined}>
			{text}
		</Link>
	);
	return (
		<>
			<header className="top">
				<div>
					<span className="logo" role="img" aria-label="GIC Events" />
					{admin && (
						<nav aria-label="Principal">
							{tab('/', 'solicitudes', 'Solicitudes')}
							{tab('/galeria', 'galeria', 'Galería')}
							{tab('/ajustes', 'ajustes', 'Ajustes')}
						</nav>
					)}
				</div>
			</header>
			<main ref={main} tabIndex={-1}>
				{error && <ErrorNotice error={error} retry={load} />}
				{!me && !error && <p role="status">Cargando…</p>}
				{me && section === 'solicitudes' && (id ? <RequestView key={id} id={id} /> : <Requests query={query} setQuery={setQuery} />)}
				{me && section === 'galeria' && <Gallery />}
				{me && section === 'ajustes' && <Settings />}
			</main>
		</>
	);
}
