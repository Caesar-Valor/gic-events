import {BUSINESS} from '../config';

/** Pages that open WhatsApp with their own first message. */
export type WhatsappContext = 'home' | 'team' | 'request';

/** wa.me link, optionally with the message already written. */
export const whatsappUrl = (text?: string) =>
	`https://wa.me/${BUSINESS.whatsappNumber}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
