import type {ApiFailure} from '../api';

/** An error with its way out: try again, or enter again if the session ended. */
export function ErrorNotice({error, retry}: {error: ApiFailure; retry?: () => void}) {
	return (
		<div className="notice notice-error" role="alert">
			<p>{error.message}</p>
			{error.reason === 'session' ? (
				<button type="button" className="button" onClick={() => location.reload()}>
					Entrar otra vez
				</button>
			) : (
				retry && (
					<button type="button" className="button" onClick={retry}>
						Reintentar
					</button>
				)
			)}
		</div>
	);
}
