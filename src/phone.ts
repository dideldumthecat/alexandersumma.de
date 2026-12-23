import { contact } from './config';
import type { Lang } from './routes';

/** Link target and visible number; both are empty without a phone number. */
export function phone(lang: Lang) {
  // German visitors get the national format.
  const number = lang === 'de' ? contact.phone.replace('+49 ', '0') : contact.phone;
  return {
    href: contact.phone && `tel:${contact.phone.replace(/\s/g, '')}`,
    // Non-breaking spaces keep the number together.
    label: number.replaceAll(' ', '\u00a0'),
  };
}
