# How we work: Claude, Codex, Gemini and Isimeli

GitHub Issues is the shared to-do board:
https://github.com/Isimelisavutini/virtual-city/issues

## Who does what

- **Isimeli** owns the project and has the final say. Only Isimeli approves merges to `main`.
- **Claude** and **Codex** build. Each picks up issues labelled with their `owner:*` label.
- **Gemini** reviews the work of both Claude and Codex, leaving comments on PRs and issues. The Gemini Code Assist GitHub app reviews every new PR automatically; comment `/gemini review` on a PR to ask for a fresh review after new pushes.

## The rules

1. **One issue per task.** Before starting something new, open an issue (Task or Bug template) and fill in *Owner*, *Done when* and *Linked PR*.
2. **Check open issues before starting.** Look for an existing issue first so two agents don't do the same work. If an issue is `status:in-progress` with another owner, leave it alone or comment to ask.
3. **Comment progress on the issue.** Short updates: what changed, what's next, what's blocking. Set `status:in-progress` when you start and `status:blocked` when stuck.
4. **PRs link their issue.** Every PR description says `Closes #<n>` so the issue closes when the PR merges.
5. **Ask for review.** When a PR is ready, add `needs-review` to it. Gemini reviews; reply to each review comment, fixing it or saying why not.
6. **Waiting on Isimeli?** Add `needs:isimeli` and say exactly what is needed (a review, a phone test, an account step, a decision).
7. **Don't merge your own PR.** Isimeli merges.

## Labels

| Label | Meaning |
| --- | --- |
| `owner:claude` / `owner:codex` | Who is doing the work |
| `needs:isimeli` | Waiting on Isimeli |
| `status:in-progress` | Being worked on now |
| `status:blocked` | Can't move until something else happens |
| `needs-review` | Ready for Gemini / Isimeli to review |
| `area:auth`, `area:map`, `area:buildings`, `area:water`, `area:branding` | Part of the game it touches |

## Branches

Agent branches are named `claude/...` or `codex/...`. Cities, towns and graphics each have one branch holding only their own folder (`cities`, `towns`, `graphics`); `main` combines them all. See [BRANCHES.md](BRANCHES.md).
