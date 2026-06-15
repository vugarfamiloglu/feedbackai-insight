import { format, parseISO, formatDistanceToNow } from 'date-fns';

const p = (d) => (typeof d === 'string' ? parseISO(d.replace(' ', 'T')) : d);

export const fmtDateTime = (d) => { try { return format(p(d), 'MMM d, HH:mm'); } catch { return '—'; } };
export const fmtDate = (d) => { try { return format(p(d), 'MMM d'); } catch { return '—'; } };
export const fromNow = (d) => { try { return formatDistanceToNow(p(d), { addSuffix: true }); } catch { return ''; } };

export const SENTIMENT = {
  positive: { color: 'var(--pos)', soft: 'var(--pos-soft)', label: 'Positive' },
  neutral: { color: 'var(--neu)', soft: 'var(--neu-soft)', label: 'Neutral' },
  negative: { color: 'var(--neg)', soft: 'var(--neg-soft)', label: 'Negative' },
};
export const scoreColor = (s) => (s < 0.4 ? 'var(--neg)' : s > 0.6 ? 'var(--pos)' : 'var(--neu)');

export const SOURCE_LABEL = { email: 'Email', web_form: 'Web form', social_media: 'Social media' };
export const LANG_LABEL = { az: 'AZ', en: 'EN', ru: 'RU' };
export const initials = (name) => (name || '?').slice(0, 2).toUpperCase();
