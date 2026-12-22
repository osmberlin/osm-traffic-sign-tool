---
name: clean-commits
description: >-
  Run bun run check, fix failures, then commit in logical, squashed commits with user-facing English
  messages. Use for "finish work", "clean commits", "saubere commits", "committe" or "commits
  aufräumen".
user-invocable: true
---

# Clean commits

Run in the project root, or in each changed monorepo package (`app/`, `processing/`, etc.).

## Workflow

1. Run `bun run check`. Fix the root cause of each failure and rerun until green. `lint` and `format` may rewrite files.
2. Group the changes into commits (see "Commit groups").
3. Write one message per group (see "Commit message").
4. Commit each group: stage only its files or hunks, commit, and report each commit as one line.

Commit by default, also when intent is ambiguous. Show the messages and stop without committing only when the user clearly does not want a commit:

- they defer it ("don't commit", "draft only", "what would the commit be"),
- they asked only for a check or fix ("run check", "fix lint", "fix CI"),
- the turn is a review or a question,
- they say they will commit themselves.

A calling skill with a stricter rule wins (skill `user-changelog` commits only on request).

E2E is not part of `check`. For UI, route or auth changes, also run `bun run e2e`, or `check-full` when the project defines it (skill `playwright-skill`). Script names: skill `tech-stack` → `references/package-json-scripts.md`.

## Commit groups

A commit holds one change: what a reader would sum up in one `<Topic>: <Desc>` line. It holds everything that change needs: code, tests, docs, migrations, config. Lint and format edits go into the commit of the change they touch.

- Several unrelated changes → one commit each. When one file holds parts of two changes, stage one change's hunks without `git add -p` (it is interactive):

  ```bash
  git diff <file> > /tmp/part.patch   # edit the patch down to one change's hunks
  git apply --cached --recount /tmp/part.patch
  ```

- The Desc needs an "and" between two unrelated outcomes → split. A commit that breaks the build or makes no sense without the next one → merge the two.
- Fold unpushed fixups (typo fixes, review follow-ups, corrections to an earlier unpushed commit) into the commit they fix. Leave pushed commits as they are.

  ```bash
  git commit --fixup <sha>
  GIT_SEQUENCE_EDITOR=: git rebase -i --autosquash <base>
  ```

- The work is already committed and `check` only changed lint or format of HEAD's change → `git commit --amend --no-edit`. If HEAD was pushed, say that the push now needs `--force-with-lease`. In any other case, ask.

Push only when asked. Never use `--no-verify`. Amend a pushed commit only in the lint/format case above. Do not stage secrets, or dirty files this session did not touch, unless the user asked to commit everything.

## Commit message

```
<Topic>: <Desc>

- <user-facing outcome bullet>
Ping https://github.com/org/repo/pull/123
```

- **Topic:** the scope (`Map`, `Auth`, `Processing`, …). Internal-only changes (deps, CI, tooling) use `Dev`.
- **Desc:** the outcome in imperative mood, not file names.
- **Body:** bullets on what users or operators see, do or get after this lands. Add the reason when the conversation established it. Leave out files, symbols, refactors and diff steps. Skill `user-changelog` builds release notes from these bodies, so they must make sense without the patch. Internal-only commits may use maintainer bullets instead.
- **Ping:** one `Ping <full-url>` line per PR or issue the user cited.

```
Region map: clamp initial viewport to bounds

- Users: map fits selected region on load instead of generic Germany view (confusing deep links)
- Preserve explicit zoom in URL so shared links do not jump
Ping https://github.com/FixMyBerlin/tilda-geo/issues/5678
```

## Related

skill `wrap-up` (wrap up a worktree session; calls this skill to commit and tidy) | skill `unslop-code` (post-LLM cleanup; calls this skill per phase commit) | skill `playwright-skill` | skill `tech-stack` | skill `review-dependabot` | skill `user-changelog`
