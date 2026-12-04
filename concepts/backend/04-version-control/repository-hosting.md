---
title: Repository hosting
track: backend
section: 04-version-control
group: Repo Hosting Services
roadmap: https://roadmap.sh/backend
status: draft
last_reviewed:
---

# Repository hosting

> **TL;DR:** A repository hosting service such as GitHub or GitLab keeps a shared copy of your Git repository and builds teamwork around it: pull requests (merge requests on GitLab) for proposing and reviewing changes, CI/CD that tests and deploys every change, issues for planning, and permissions and branch rules to protect the main branch.

## Why it matters

Git alone tracks history on your machine. Teams need one agreed place for the code, a way to review each change before it lands, and automation that runs the tests every time. Hosting services provide all three, and most backend workflows (code review, CI, deployment) start there.

## How it works

### What a hosting service gives you

| Feature | What it does |
|---|---|
| Remote repository | The shared copy everyone pushes to and pulls from |
| Pull request / merge request | Proposes merging a branch, shows the diff, collects comments and approvals |
| Code review | Line-by-line comments, suggested changes, required approvals |
| CI/CD | Runs builds, tests and deployments automatically on pushes and pull requests |
| Protected branches | Stops direct pushes to `main`; can require reviews and passing checks before merging |
| Issues and boards | Track bugs, tasks and plans next to the code |
| Releases and packages | Publish versions, changelogs and build artifacts |

### The pull request flow

![A change goes from a branch through review and CI before it is merged into main](diagrams/pull-request-flow.drawio.svg)

Nothing reaches `main` until both the automated checks and a reviewer are happy; requested changes send the author back to push more commits.

1. Push a branch and open a pull request against `main`.
2. CI runs the build and tests and reports the result on the pull request.
3. Teammates review the diff and comment or approve.
4. The author pushes fixes; CI and review run again.
5. Once checks pass and approvals are in, the branch is merged (as a merge commit, a squashed single commit, or rebased commits, depending on the repository's settings).
6. Merging to `main` can trigger a deployment.

### GitHub and GitLab compared

| | GitHub | GitLab |
|---|---|---|
| Name for a change proposal | Pull request | Merge request |
| CI/CD | GitHub Actions, configured in `.github/workflows/*.yml` | GitLab CI/CD, configured in `.gitlab-ci.yml` |
| Self-hosting | GitHub Enterprise Server | Self-managed GitLab, including a free open-source edition |
| Known for | The largest community and open-source ecosystem | An all-in-one DevOps platform in one product |

Both cover the same core workflow; the choice usually follows the company's existing tools.

## In practice

A minimal GitHub Actions workflow that runs Go tests on every pull request:

```yaml
# .github/workflows/test.yml
name: test
on: pull_request
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-go@v7
        with:
          go-version-file: go.mod
      - run: go test ./...
```

Then protect `main` so this check must pass, and at least one review is required, before anything can be merged.

Good pull requests are small (a few hundred lines at most), do one thing, and explain *why* in the description, with steps to test.

## My experience

> _For the owner to fill in: where I've used this, what surprised me, what I'd do differently._

## Pitfalls

- **Huge pull requests.** Reviewers skim them and miss bugs. Split the work.
- **Unprotected main branch.** Without branch rules, an accidental push skips review and CI.
- **Secrets in CI files.** Store credentials in the platform's secret settings, never in the workflow file.
- **Ignoring red CI.** If failing checks are routinely overridden, CI stops protecting anything.
- **Reviews only about style.** Let linters and formatters handle style; spend review time on logic, design and risk.

## Self-check

1. What's the difference between Git and GitHub?
2. Walk through what happens between opening a pull request and the change reaching `main`.
3. Where does CI/CD configuration live on GitHub and on GitLab?
4. Why protect the main branch?

<details>
<summary>Answers</summary>

1. Git is the version control tool that tracks history; GitHub is a service that hosts Git repositories and adds collaboration features such as pull requests, review and CI.
2. CI runs the build and tests, reviewers comment or approve, the author pushes fixes until checks pass and approvals are in, then the branch is merged into `main`, which may trigger a deployment.
3. GitHub Actions workflows in `.github/workflows/*.yml`; GitLab CI/CD in `.gitlab-ci.yml` at the repository root.
4. So every change goes through review and passing checks, and nobody can push broken or unreviewed code to it by accident.

</details>

## Related

- [Git](git.md): what the hosting service is built on.
- CI/CD basics (section 12, not written yet): the automation that runs on every pull request.

## References

- [About pull requests (GitHub Docs)](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/proposing-changes-to-your-work-with-pull-requests/about-pull-requests)
- [About protected branches (GitHub Docs)](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches)
- [GitHub Actions documentation](https://docs.github.com/en/actions)
- [Merge requests (GitLab Docs)](https://docs.gitlab.com/user/project/merge_requests/)
- [Get started with GitLab CI/CD](https://docs.gitlab.com/ci/)
