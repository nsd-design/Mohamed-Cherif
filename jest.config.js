/**
 * Jest — deux projets exécutés séparément en CI :
 *  - unit     : tests unitaires et de composants, colocalisés dans `src/**\/__tests__`.
 *  - security : tests de sécurité applicative (injection, XSS, CSRF, jetons expirés,
 *               secrets) dans `tests/security`.
 */
const commun = {
  preset: 'jest-expo',
  setupFiles: ['<rootDir>/jest.env.js'],
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  moduleNameMapper: {
    '^@/assets/(.*)$': '<rootDir>/assets/$1',
    '^@/(.*)$': '<rootDir>/src/$1',
  },
  // `roots` borne la recherche : les worktrees de .claude/ ne sont jamais parcourus.
  roots: ['<rootDir>/src', '<rootDir>/tests'],
};

module.exports = {
  collectCoverageFrom: [
    'src/**/*.{ts,tsx}',
    '!src/**/__tests__/**',
    '!src/app/**',
    '!src/data/**',
  ],
  coverageReporters: ['text-summary', 'lcov', 'json-summary'],
  projects: [
    { ...commun, displayName: 'unit', testMatch: ['**/src/**/__tests__/**/*.test.{ts,tsx}', '**/tests/screens/**/*.test.{ts,tsx}'] },
    { ...commun, displayName: 'security', testMatch: ['**/tests/security/**/*.test.{ts,tsx}'] },
  ],
};
