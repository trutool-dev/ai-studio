// Bugs conocidos del motor (referencia y port, idénticos). Ver tests/BUGS.md.
export const KNOWN_BUGS = {
  'BUG-001': {
    summary: 'bridge: un punto del paso inferior cae dentro de la zona elevada (pie de rampa)',
    cases: [
      { system: 'sport', seed: 3682335 },
    ],
  },
} as const;
