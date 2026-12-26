import {BUSINESS} from './business';
import {whatsappLink} from './request-message';

/** Pages that open WhatsApp with their own first message. */
export type WhatsappContext = 'home' | 'team' | 'request' | 'catalog';

/** wa.me link, optionally with the message already written. */
export const whatsappUrl = (text?: string) => whatsappLink(BUSINESS.whatsappNumber, text);
