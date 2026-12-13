/**
 * Mock en mémoire d'expo-secure-store (Keychain / Keystore indisponibles sous Jest).
 * Les options passées sont conservées pour vérifier l'accessibilité THIS_DEVICE_ONLY.
 */
jest.mock('expo-secure-store', () => {
  const store = new Map();
  const options = new Map();
  return {
    WHEN_UNLOCKED_THIS_DEVICE_ONLY: 'WHEN_UNLOCKED_THIS_DEVICE_ONLY',
    setItemAsync: jest.fn(async (cle, valeur, opts) => {
      store.set(cle, valeur);
      options.set(cle, opts);
    }),
    getItemAsync: jest.fn(async (cle) => (store.has(cle) ? store.get(cle) : null)),
    deleteItemAsync: jest.fn(async (cle) => {
      store.delete(cle);
      options.delete(cle);
    }),
    __store: store,
    __options: options,
  };
});

jest.mock('expo-file-system', () => require('./tests/mocks/expoFileSystem'));
jest.mock('./modules/mc-player', () => require('./tests/mocks/mcPlayer'));

jest.mock('expo-screen-capture', () => ({
  preventScreenCaptureAsync: jest.fn(async () => {}),
  allowScreenCaptureAsync: jest.fn(async () => {}),
}));

beforeEach(() => {
  const secureStore = jest.requireMock('expo-secure-store');
  secureStore.__store.clear();
  secureStore.__options.clear();
  jest.requireMock('expo-file-system').__reinitialiser();
  global.fetch = jest.fn(() => Promise.reject(new Error('fetch non mocké')));
});
