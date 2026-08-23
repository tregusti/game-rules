#!/usr/bin/env bash
#
# Deploy on demand: force-reset the netlify/deploy branch to main and push
# it. Netlify's production/auto-publish branch is netlify/deploy (Site
# settings > Build & deploy), so this push is the deploy trigger — nothing
# else deploys on push to main.
#
# Never switches branches, so it's safe to run with a dirty work tree.

set -euo pipefail

DEPLOY_BRANCH="netlify/deploy"
SOURCE_BRANCH="main"

red() { printf '\033[31m%s\033[0m\n' "$1"; }
green() { printf '\033[32m%s\033[0m\n' "$1"; }
blue() { printf '\033[34m%s\033[0m\n' "$1"; }

die() {
  red "✗ $1"
  exit 1
}

blue "→ Resetting local $DEPLOY_BRANCH to $SOURCE_BRANCH"
git branch --force "$DEPLOY_BRANCH" "$SOURCE_BRANCH" \
  || die "Failed to reset $DEPLOY_BRANCH to $SOURCE_BRANCH"

blue "→ Pushing $DEPLOY_BRANCH to origin (this triggers the Netlify deploy)"
git push --force origin "$DEPLOY_BRANCH:$DEPLOY_BRANCH" \
  || die "Failed to push $DEPLOY_BRANCH"

green "✓ Deploy triggered ($SOURCE_BRANCH → $DEPLOY_BRANCH)"
