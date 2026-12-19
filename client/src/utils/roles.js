// Human labels for the roles. The backend has MENTOR, MENTEE and ADMIN, and MENTEE is the resident
// (a booking's `mentee` is the person who books). CLIENT is the app's older name for the resident.
// APPRENTICE exists only in the app (demo sign-in and mock lists); the backend has no apprentice type.
const ROLE_LABELS = {
  CLIENT:     { pt: 'Morador',       en: 'Resident',      sv: 'Invånare' },
  MENTEE:     { pt: 'Morador',       en: 'Resident',      sv: 'Invånare' },
  APPRENTICE: { pt: 'Aprendiz',      en: 'Apprentice',    sv: 'Lärling' },
  MENTOR:     { pt: 'Mentor',        en: 'Mentor',        sv: 'Mentor' },
  MASTER:     { pt: 'Mestre',        en: 'Master',        sv: 'Mästare' },
  ADMIN:      { pt: 'Administrador', en: 'Administrator', sv: 'Administratör' },
};

/** "Morador" for MENTEE in Portuguese; an unknown role falls back to the resident. */
export function roleLabel(role, lang = 'pt') {
  const l = ROLE_LABELS[role] || ROLE_LABELS.CLIENT;
  return l[lang] ?? l.en;
}

/** The colour a role wears: green for the mentor's 70, orange for the apprentice's 30. */
export function roleTag(role) {
  if (role === 'MENTOR' || role === 'MASTER') return 'tag--70';
  if (role === 'APPRENTICE') return 'tag--30';
  return '';
}

/** A role from a link (?role=...): CLIENT is read as the resident (MENTEE). Anything else is ignored. */
export function roleFromLink(value) {
  const r = (value || '').toUpperCase();
  if (r === 'CLIENT' || r === 'MENTEE') return 'MENTEE';
  if (r === 'MENTOR' || r === 'APPRENTICE') return r;
  return null;
}
