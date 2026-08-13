# Agent stuff

## Protoypes

When prototyping, add the prototype to the existing site so it's navigatable
with the prototype available. Don't create a new page/route/game entry for this
— apply the prototype via JS/CSS on top of the existing HTML structure of
whatever page is already loaded.

## Commit

Commits go to main if not otherwise specified. One exception is the artifacts of
prototyping.

## Agent skills

### Issue tracker

Issues live as GitHub issues on `tregusti/game-rules`, via the `gh` CLI. See
`docs/agents/issue-tracker.md`.

### Triage labels

Custom label vocabulary (`human:triage`, `human:need-info`, `agent:implement`,
`human:implement`, `wontfix`). See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `CONTEXT.md` + `docs/adr/` at repo root. See
`docs/agents/domain.md`.
