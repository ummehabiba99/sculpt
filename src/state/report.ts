import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

import { listBodyLogs, listSessions, loggedSets, type Db, type User } from '@/db/repo';
import { isoDate, shortDate } from '@/domain/dates';
import { personalRecords, weeklyCounts } from '@/domain/stats';
import type { ExerciseText, Profile } from '@/domain/types';
import type { Translate } from '@/i18n';

const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const table = (head: string[], rows: string[][]) =>
  `<table><tr>${head.map((h) => `<th>${escape(h)}</th>`).join('')}</tr>${rows
    .map((r) => `<tr>${r.map((cell) => `<td>${escape(cell)}</td>`).join('')}</tr>`)
    .join('')}</table>`;

/** Builds a progress summary as a PDF and opens the share sheet. */
export async function shareProgressReport(
  db: Db,
  user: User,
  profile: Profile,
  t: Translate,
  ex: (id: string) => ExerciseText
): Promise<void> {
  const [sessions, sets, body] = await Promise.all([listSessions(db, user.id), loggedSets(db, user.id), listBodyLogs(db, user.id)]);
  const today = isoDate();
  const minutes = Math.round(sessions.reduce((sum, s) => sum + s.duration_sec, 0) / 60);
  const volume = Math.round(sessions.reduce((sum, s) => sum + s.volume, 0));
  const weeks = weeklyCounts(sessions.map((s) => s.date), 8, today);
  const weights = body.filter((b) => b.weight !== null);

  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
    body { font-family: -apple-system, Roboto, 'Noto Sans', sans-serif; color: #11131a; padding: 28px; }
    h1 { color: #f2541b; margin: 0; } h2 { margin: 26px 0 8px; font-size: 16px; }
    .sub { color: #6b7385; margin: 4px 0 18px; }
    .stats { display: flex; gap: 12px; } .stat { flex: 1; background: #f4f5f9; border-radius: 12px; padding: 12px; }
    .stat b { display: block; font-size: 22px; } .stat span { color: #6b7385; font-size: 12px; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th, td { text-align: left; padding: 7px 6px; border-bottom: 1px solid #e1e4ec; } th { color: #6b7385; font-weight: 600; }
  </style></head><body>
    <h1>${escape(t('report_title'))}</h1>
    <p class="sub">${escape(user.name)} · ${today} · ${escape(t(`goal_${profile.goal}`))}</p>
    <div class="stats">
      <div class="stat"><b>${sessions.length}</b><span>${escape(t('total_workouts'))}</span></div>
      <div class="stat"><b>${minutes} ${escape(t('min'))}</b><span>${escape(t('total_time'))}</span></div>
      <div class="stat"><b>${volume.toLocaleString()} ${escape(t('kg'))}</b><span>${escape(t('total_volume'))}</span></div>
    </div>
    <h2>${escape(t('workouts_per_week'))}</h2>
    ${table(weeks.map((w) => shortDate(w.weekStart)), [weeks.map((w) => String(w.count))])}
    <h2>${escape(t('personal_records'))}</h2>
    ${table(
      [t('workout'), t('target'), t('week')],
      personalRecords(sets).map((r) => [
        ex(r.exerciseId).name,
        `${r.value} ${t(r.unit === 'seconds' ? 'sec' : r.unit)}${r.unit === 'kg' ? ` × ${r.reps}` : ''}`,
        shortDate(r.date),
      ])
    )}
    <h2>${escape(t('weight_trend'))}</h2>
    ${table([t('week'), t('weight')], weights.slice(-12).map((b) => [shortDate(b.date), `${b.weight} ${t('kg')}`]))}
    <h2>${escape(t('history'))}</h2>
    ${table(
      [t('week'), t('workout'), t('duration'), t('volume')],
      sessions.slice(0, 20).map((s) => [
        shortDate(s.date),
        s.title,
        `${Math.max(1, Math.round(s.duration_sec / 60))} ${t('min')}`,
        `${Math.round(s.volume)} ${t('kg')}`,
      ])
    )}
  </body></html>`;

  if (Platform.OS === 'web') {
    await Print.printAsync({ html });
    return;
  }
  const file = await Print.printToFileAsync({ html });
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: t('report_title') });
  }
}
