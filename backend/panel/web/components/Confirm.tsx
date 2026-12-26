import {useEffect, useRef, type ReactNode} from 'react';

/** Asks before something that cannot be undone. The native dialog keeps the focus inside and closes with Escape. */
export function Confirm({title, children, action, busy, onConfirm, onCancel}: {title: string; children?: ReactNode; action: string; busy: boolean; onConfirm: () => void; onCancel: () => void}) {
	const ref = useRef<HTMLDialogElement>(null);
	useEffect(() => {
		const dialog = ref.current;
		dialog?.showModal();
		return () => dialog?.close();
	}, []);
	return (
		<dialog
			ref={ref}
			className="confirm"
			aria-labelledby="confirm-title"
			onCancel={(e) => {
				e.preventDefault();
				if (!busy) onCancel();
			}}
		>
			<h2 id="confirm-title">{title}</h2>
			{children}
			<div className="actions">
				<button type="button" className="button" disabled={busy} onClick={onCancel}>
					Cancelar
				</button>
				<button type="button" className="button solid" disabled={busy} onClick={onConfirm}>
					{busy ? 'Un momento…' : action}
				</button>
			</div>
		</dialog>
	);
}
