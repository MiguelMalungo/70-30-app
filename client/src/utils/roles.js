// Human labels for the backend roles. MENTEE is the apprentice's older name in the API.
const ROLE_LABELS = {
  CLIENT:     { pt: 'Cliente',       en: 'Client',        sv: 'Kund' },
  MENTEE:     { pt: 'Aprendiz',      en: 'Apprentice',    sv: 'Lärling' },
  APPRENTICE: { pt: 'Aprendiz',      en: 'Apprentice',    sv: 'Lärling' },
  MENTOR:     { pt: 'Mentor',        en: 'Mentor',        sv: 'Mentor' },
  MASTER:     { pt: 'Mestre',        en: 'Master',        sv: 'Mästare' },
  ADMIN:      { pt: 'Administrador', en: 'Administrator', sv: 'Administratör' },
};

/** "Aprendiz" for APPRENTICE in Portuguese; an unknown role falls back to "Cliente". */
export function roleLabel(role, lang = 'pt') {
  const l = ROLE_LABELS[role] || ROLE_LABELS.CLIENT;
  return l[lang] ?? l.en;
}

/** The colour a role wears: green for the mentor's 70, orange for the apprentice's 30. */
export function roleTag(role) {
  if (role === 'MENTOR' || role === 'MASTER') return 'tag--70';
  if (role === 'APPRENTICE' || role === 'MENTEE') return 'tag--30';
  return '';
}
