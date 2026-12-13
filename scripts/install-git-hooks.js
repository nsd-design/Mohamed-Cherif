/**
 * Active les hooks versionnés de `.githooks/` (dont le refus de push direct vers main).
 * Lancé par `npm install` (script `prepare`). Sans effet en CI ou hors dépôt git.
 */
const { execFileSync } = require('child_process');

if (process.env.CI) process.exit(0);

try {
  const actuel = (() => {
    try {
      return execFileSync('git', ['config', '--get', 'core.hooksPath'], { encoding: 'utf8' }).trim();
    } catch {
      return '';
    }
  })();
  if (actuel && actuel !== '.githooks') {
    console.warn(`core.hooksPath déjà défini (${actuel}) : hooks du projet non activés.`);
    process.exit(0);
  }
  execFileSync('git', ['config', 'core.hooksPath', '.githooks']);
} catch {
  // Pas de dépôt git (archive, image Docker…) : rien à faire.
}
