/** Module natif mc-player simulé : enregistre les appels et permet d'émettre des événements. */
const ecouteurs = new Map();

const McPlayer = {
  fournirCle: jest.fn(),
  effacerCles: jest.fn(),
  charger: jest.fn(async () => {}),
  lire: jest.fn(async () => {}),
  pause: jest.fn(async () => {}),
  allerA: jest.fn(async () => {}),
  sauter: jest.fn(async () => {}),
  definirVitesse: jest.fn(async () => {}),
  arreter: jest.fn(async () => {}),
  addListener: jest.fn((nom, cb) => {
    if (!ecouteurs.has(nom)) ecouteurs.set(nom, new Set());
    ecouteurs.get(nom).add(cb);
    return { remove: () => ecouteurs.get(nom).delete(cb) };
  }),
  __emettre(nom, evenement) {
    for (const cb of ecouteurs.get(nom) ?? []) cb(evenement);
  },
};

module.exports = { __esModule: true, default: McPlayer };
