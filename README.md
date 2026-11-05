# startup_seminar

Teamprojekt im HS26 Startup-Seminar.

## Einrichten

SSH ist nicht nötig. GitHub CLI richtet den Zugang über HTTPS ein:

```bash
gh auth login
gh auth setup-git
```

## Parallel arbeiten

Jede Instanz bekommt ihren eigenen Worktree und Branch:

```bash
claude --worktree 12-login
```

Die Regeln stehen in [CLAUDE.md](CLAUDE.md).
