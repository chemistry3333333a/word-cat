import { daysBetween } from './date.js';

export const BACKUP_EVERY_DAYS = 7;

export function backupDue(state, today) {
  const from = state.settings.lastBackupAt || state.profile.createdAt;
  return !!from && daysBetween(from, today) >= BACKUP_EVERY_DAYS;
}
