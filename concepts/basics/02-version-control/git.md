---
title: Git
track: basics
section: 02-version-control
group: Version Control Systems
roadmap: https://roadmap.sh/backend
status: draft
last_reviewed:
---

# Git

> **TL;DR:** Git is a distributed version control system. It records snapshots of your project called *commits*, so you can see what changed, go back to any earlier state, and work on several changes at once using *branches*. Every copy of a repository holds the full history, and you share work by pushing to and pulling from a *remote*.

## Why it matters

Every professional codebase uses version control, and almost all use Git. It's how you undo mistakes, understand why code looks the way it does, work alongside others without overwriting their changes, and connect to code review, CI and deployment.

## How it works

### Three places your changes live

| Area | What it is | Command that moves changes onward |
|---|---|---|
| Working tree | The files you edit | `git add` puts chosen changes into the staging area |
| Staging area (index) | The changes that will go into the next commit | `git commit` saves them as a commit |
| Repository (`.git`) | The history of commits | `git push` sends them to a remote |

![Git moves changes from your files to the staging area, your local history, and a shared remote](diagrams/git-areas.drawio.svg)

Changes travel left to right as you `add`, `commit` and `push`; `fetch` and `pull` bring other people's work back.

### Commits and branches

- A **commit** is a snapshot of the whole project, plus a message, an author and a pointer to its parent commit(s). Each commit has a unique ID (a hash) such as `a1b2c3d`.
- Commits form a chain back to the first one, which is the project's history.
- A **branch** is just a movable name that points to a commit. Creating one is instant and cheap. When you commit on a branch, the name moves forward to the new commit.
- `HEAD` marks where you are now: usually the branch you have checked out.

![A feature branch splits off main, gets its own commits, and is merged back](diagrams/feature-branch.drawio.svg)

Work happens on the feature branch while `main` stays stable; merging brings the finished work back.

### Combining work

- **Merge** joins two branches. If both changed, Git creates a merge commit with two parents.
- **Rebase** replays your commits on top of another branch, giving a straight-line history. It rewrites those commits (new IDs), so only rebase commits that nobody else has based work on.
- A **conflict** happens when both sides changed the same lines. Git stops and asks you to choose; you edit the file, `git add` it, and continue.

### Remotes

A remote (usually called `origin`) is another copy of the repository, typically on GitHub or GitLab. `git fetch` downloads new commits without changing your files, `git pull` fetches and merges them into your branch, and `git push` uploads your commits.

## In practice

A typical day on a feature:

```bash
git switch main
git pull                          # get the latest main
git switch -c feature/order-export # new branch for this work

# ...edit files...
git status                        # what changed?
git add internal/orders/export.go
git commit -m "feat(orders): add csv export"
git push -u origin feature/order-export  # then open a pull request
```

Undoing things:

| You want to… | Command |
|---|---|
| Throw away uncommitted changes in a file | `git restore <file>` |
| Unstage a file but keep the changes | `git restore --staged <file>` |
| Undo a commit that's already shared | `git revert <commit>` (adds a new commit that reverses it) |
| Undo local commits that nobody has seen | `git reset <commit>` (moves the branch back) |

List files Git should never track, such as build output and `.env` files, in `.gitignore`.

## Pitfalls

- **Committing secrets.** Once pushed, a secret stays in history even after you delete the file. Rotate the secret, then clean the history if needed.
- **Huge, mixed commits.** One logical change per commit makes review, `git revert` and `git bisect` far easier.
- **Rewriting shared history.** Rebasing or force-pushing a branch others use breaks their copies. Use `git push --force-with-lease` only on your own branches.
- **Vague messages.** "fix" tells nobody anything. Say what changed and why; conventions like Conventional Commits help.
- **Committing generated files.** Build output and dependencies bloat the repository and cause conflicts; ignore them.

## Self-check

1. What are the three areas a change moves through before it's on the remote?
2. What is a branch, technically, and why is creating one so cheap?
3. When should you use `git revert` instead of `git reset`?
4. Why is it risky to rebase a branch that teammates have pulled?

<details>
<summary>Answers</summary>

1. The working tree, the staging area, then the local repository (as a commit), and finally `git push` sends it to the remote.
2. A movable name that points to a commit. Git only writes a small reference, not a copy of the files.
3. When the commit has already been shared. `revert` adds a new commit that undoes it, so nobody's history is rewritten; `reset` moves the branch back and should only be used on local, unshared commits.
4. Rebasing gives the commits new IDs. Teammates' copies still have the old ones, so their next pull causes duplicated commits and conflicts.

</details>

## Related

- [Repository hosting](repository-hosting.md): sharing a Git repository and reviewing changes.
- [Migrations](../../backend/03-relational-databases/migrations.md): database schema changes are versioned in Git alongside the code.
- [Choosing a backend language](../../backend/02-backend-languages/choosing-a-backend-language.md): the code you'll be versioning.

## References

- [Pro Git](https://git-scm.com/book/en/v2): the free official book on Git.
- [What is Git?](https://git-scm.com/book/en/v2/Getting-Started-What-is-Git%3F): snapshots, the three states, and why Git is fast.
- [Branches in a Nutshell](https://git-scm.com/book/en/v2/Git-Branching-Branches-in-a-Nutshell): how branches point to commits.
- [Git reference](https://git-scm.com/docs): every command and option.
- [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/): a widely used format for commit messages.
