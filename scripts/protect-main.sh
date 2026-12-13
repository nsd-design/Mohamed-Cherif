#!/usr/bin/env bash
# Applique la protection de la branche main sur GitHub (idempotent).
#  - aucun push direct (même administrateur) : uniquement par pull request ;
#  - contrôles exigés : ci-ok (CI), codeql, e2e-android, branche à jour ;
#  - ni force-push ni suppression.
# La règle « PR depuis develop uniquement » est vérifiée par le job branch-policy (agrégé dans ci-ok).
# Usage : bash scripts/protect-main.sh [owner/repo]
set -euo pipefail
REPO="${1:-$(gh repo view --json nameWithOwner -q .nameWithOwner)}"

gh api -X PUT "repos/$REPO/branches/main/protection" \
  -H "Accept: application/vnd.github+json" \
  --input - <<JSON
{
  "required_status_checks": {
    "strict": true,
    "contexts": ["ci-ok", "codeql", "e2e-android"]
  },
  "enforce_admins": true,
  "required_pull_request_reviews": {
    "required_approving_review_count": 0,
    "dismiss_stale_reviews": true
  },
  "restrictions": null,
  "required_linear_history": false,
  "allow_force_pushes": false,
  "allow_deletions": false,
  "required_conversation_resolution": true
}
JSON
echo "Protection de main appliquée sur $REPO."
