import { addDays, dateAt, dateKey, parseDate } from './calendar.js';

export const presets = {
  '1h': '近 1 小时', '24h': '近 24 小时', today: '今天', yesterday: '昨天',
  '7d': '近 7 天', '30d': '近 30 天', month: '本月', previousMonth: '上月',
};
export type DateRangePreset = keyof typeof presets;
export interface DateRangeValue {
  /** Inclusive wall-clock minutes in the picker's time zone, YYYY-MM-DDTHH:mm. */
  start: string;
  end: string;
  preset?: DateRangePreset;
}

export function localMinute(instant: Date, timeZone: string) {
  const format = new Intl.DateTimeFormat('sv-SE', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  });
  const parts = Object.fromEntries(format.formatToParts(instant).map(({ type, value }) => [type, value]));
  return parts.year + '-' + parts.month + '-' + parts.day + 'T' + parts.hour + ':' + parts.minute;
}

export function resolvePreset(preset: DateRangePreset, now: Date, timeZone: string): DateRangeValue {
  const minute = localMinute(now, timeZone);
  if (preset === '1h' || preset === '24h') {
    const hours = preset === '1h' ? 1 : 24;
    return { start: localMinute(new Date(now.getTime() - hours * 3600000), timeZone), end: minute, preset };
  }
  const today = parseDate(minute.slice(0, 10))!;
  const year = today.getUTCFullYear(), month = today.getUTCMonth();
  let first = today, last = today;
  if (preset === 'yesterday') first = last = addDays(today, -1);
  if (preset === '7d' || preset === '30d') first = addDays(today, preset === '7d' ? -6 : -29);
  if (preset === 'month') first = dateAt(year, month, 1);
  if (preset === 'previousMonth') {
    first = dateAt(year, month - 1, 1);
    last = dateAt(year, month, 0);
  }
  return { start: dateKey(first) + 'T00:00', end: dateKey(last) + 'T23:59', preset };
}

export function validDay(value: string) {
  return value >= '0001-01-01' && value <= '9999-12-31' && !!parseDate(value);
}
