/**
 * Migrates legacy `nerwatch_*` localStorage keys to `terravion_*` keys
 * once on startup to preserve existing user state without data loss.
 */
const LEGACY_KEY_MAP: Array<[string, string]> = [
  ['nerwatch_user', 'terravion_user'],
  ['nerwatch_token', 'terravion_token'],
  ['nerwatch_locations', 'terravion_locations'],
  ['nerwatch_sensors', 'terravion_sensors'],
  ['nerwatch_incidents', 'terravion_incidents'],
  ['nerwatch_alerts', 'terravion_alerts'],
  ['nerwatch_roads', 'terravion_roads'],
  ['nerwatch_emergencyTeams', 'terravion_emergencyTeams'],
  ['nerwatch_predictions', 'terravion_predictions'],
  ['nerwatch_offline_queue', 'terravion_offline_queue'],
  ['nerwatch_language', 'terravion_language'],
  ['nerwatch_theme', 'terravion_theme']
];

export function migrateLegacyStorage(): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    for (const [oldKey, newKey] of LEGACY_KEY_MAP) {
      const legacyValue = window.localStorage.getItem(oldKey);
      if (legacyValue !== null && window.localStorage.getItem(newKey) === null) {
        window.localStorage.setItem(newKey, legacyValue);
      }
      if (legacyValue !== null) {
        window.localStorage.removeItem(oldKey);
      }
    }
  } catch (err) {
    console.warn('Legacy storage migration skipped:', err);
  }
}
