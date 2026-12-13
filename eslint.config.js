// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const security = require('eslint-plugin-security');

/** Littéraux de couleur interdits hors de `src/theme/` (CLAUDE.md §5 et §7). */
const COULEUR_EN_DUR = [
  {
    selector: 'Literal[value=/^#(?:[0-9A-Fa-f]{3,4}|[0-9A-Fa-f]{6}|[0-9A-Fa-f]{8})$/]',
    message: 'Couleur en dur interdite : utiliser un token de src/theme/.',
  },
  {
    selector: 'Literal[value=/^(?:rgb|rgba|hsl|hsla)\\(/]',
    message: 'Couleur en dur interdite : utiliser un token de src/theme/.',
  },
];

/** Règles de sécurité applicatives (CLAUDE.md §9). */
const REGLES_SECURITE = [
  {
    selector: 'JSXAttribute[name.name="dangerouslySetInnerHTML"]',
    message: 'Injection HTML interdite (risque XSS).',
  },
  {
    selector: 'JSXOpeningElement[name.name="WebView"] JSXAttribute[name.name=/^(injectedJavaScript|injectedJavaScriptBeforeContentLoaded)$/]',
    message: 'Injection de JavaScript dans une WebView interdite (risque XSS).',
  },
  {
    selector: 'MemberExpression[property.name="detail"][object.name=/^(problem|err|error|e)$/]',
    message: "Ne jamais lire/afficher `detail` d'une erreur API : traduire le `code` via messageErreur() (CLAUDE.md §8).",
  },
];

module.exports = defineConfig([
  expoConfig,
  security.configs.recommended,
  {
    ignores: ['dist/*', 'coverage/*', '.expo/*', 'android/*', 'ios/*', '.claude/*'],
  },
  {
    rules: {
      // Faux positifs systématiques sur les dictionnaires typés (Record<string, …>) ;
      // les accès dynamiques sensibles sont couverts par des tests (tests/security).
      'security/detect-object-injection': 'off',
      'no-eval': 'error',
      'no-implied-eval': 'error',
      'no-new-func': 'error',
      'no-script-url': 'error',
    },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      // Aucun log applicatif : jamais de jeton, clé, OTP ni URL signée dans les journaux.
      'no-console': 'error',
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: '@react-native-async-storage/async-storage',
              message: 'Stockage en clair interdit pour les secrets : utiliser expo-secure-store.',
            },
          ],
        },
      ],
      'no-restricted-syntax': ['error', ...COULEUR_EN_DUR, ...REGLES_SECURITE],
    },
  },
  {
    files: ['src/theme/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-syntax': ['error', ...REGLES_SECURITE],
    },
  },
  {
    files: ['**/__tests__/**', 'tests/**', 'jest.setup.js', 'jest.config.js', 'scripts/**'],
    languageOptions: {
      globals: {
        jest: 'readonly',
        describe: 'readonly',
        it: 'readonly',
        test: 'readonly',
        expect: 'readonly',
        beforeEach: 'readonly',
        afterEach: 'readonly',
        beforeAll: 'readonly',
        afterAll: 'readonly',
      },
    },
    rules: {
      'no-restricted-syntax': 'off',
      'security/detect-non-literal-fs-filename': 'off',
    },
  },
]);
