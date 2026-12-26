/* Addresses of the panel: /, /solicitudes/<id>, /galeria and /ajustes. Real paths and not #…: the link in the e-mail has to
   survive the entry page of Cloudflare Access, which loses whatever comes after a #. */
import {useSyncExternalStore, type AnchorHTMLAttributes} from 'react';

const subscribe = (fn: () => void) => {
	addEventListener('popstate', fn);
	return () => removeEventListener('popstate', fn);
};
export const usePath = () => useSyncExternalStore(subscribe, () => location.pathname);
export function navigate(path: string) {
	history.pushState(null, '', path);
	dispatchEvent(new PopStateEvent('popstate'));
	scrollTo(0, 0);
}
export function Link({href, ...rest}: AnchorHTMLAttributes<HTMLAnchorElement> & {href: string}) {
	return (
		<a
			{...rest}
			href={href}
			onClick={(e) => {
				// Opening in another tab keeps working.
				if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
				e.preventDefault();
				navigate(href);
			}}
		/>
	);
}
