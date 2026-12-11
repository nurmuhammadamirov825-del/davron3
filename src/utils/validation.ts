export const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
export const DATE_PATTERN = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;
export const TIME_PATTERN = /^[0-9]{2}:[0-9]{2}$/;

export const LIMITS = {
  DISPLAY_NAME_MAX: 100,
  UNIT_NAME_MAX: 120,
  UNIT_CODE_MAX: 32,
  UNIT_DEPT_MAX: 80,
  FULL_NAME_MAX: 100,
  RANK_MAX: 60,
  POSITION_MAX: 80,
  CALLSIGN_MAX: 24,
  POST_NAME_MAX: 100,
  SHIFT_NOTES_MAX: 300,
  TASK_TITLE_MAX: 140,
  TASK_DESC_MAX: 500,
  NOTICE_TITLE_MAX: 140,
  NOTICE_CONTENT_MAX: 1000,
} as const;

export function sanitizeText(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

export function isValidId(id: string): boolean {
  return id.length >= 1 && id.length <= 128 && ID_PATTERN.test(id);
}

export function isValidDateStr(date: string): boolean {
  return date.length === 10 && DATE_PATTERN.test(date);
}

export function isValidTimeStr(time: string): boolean {
  return time.length === 5 && TIME_PATTERN.test(time);
}

export function getTodayIso(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addDaysIso(baseIso: string, days: number): string {
  const [y, m, d] = baseIso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  const year = dt.getFullYear();
  const month = String(dt.getMonth() + 1).padStart(2, '0');
  const day = String(dt.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

const UZ_MONTHS = [
  'yanvar',
  'fevral',
  'mart',
  'aprel',
  'may',
  'iyun',
  'iyul',
  'avgust',
  'sentabr',
  'oktabr',
  'noyabr',
  'dekabr',
];

const UZ_WEEKDAYS = [
  'Yakshanba',
  'Dushanba',
  'Seshanba',
  'Chorshanba',
  'Payshanba',
  'Juma',
  'Shanba',
];

export function formatDateUz(dateIso: string): string {
  if (!isValidDateStr(dateIso)) return dateIso;
  const [y, m, d] = dateIso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const monthName = UZ_MONTHS[dt.getMonth()] ?? '';
  const weekday = UZ_WEEKDAYS[dt.getDay()] ?? '';
  return `${d}-${monthName}, ${weekday}`;
}

export function formatShortDateUz(dateIso: string): string {
  if (!isValidDateStr(dateIso)) return dateIso;
  const [, m, d] = dateIso.split('-').map(Number);
  const monthName = UZ_MONTHS[m - 1] ?? '';
  return `${d}-${monthName}`;
}
