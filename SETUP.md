# Setup

So richtest du GitHub CLI ein und arbeitest mit mehreren Claude-Instanzen. SSH ist nicht nötig.

## 1. GitHub CLI installieren

**macOS**

```bash
brew install gh
```

**Windows**

```bash
winget install --id GitHub.cli --source winget
```

**Linux:** siehe die [offizielle Anleitung](https://github.com/cli/cli/blob/trunk/docs/install_linux.md).

## 2. Anmelden

```bash
gh auth login
```

Wähle `GitHub.com`, `HTTPS` und die Anmeldung im Browser. Danach verbindest du Git mit diesem Login:

```bash
gh auth setup-git
```

Prüfen, welches Konto aktiv ist:

```bash
gh auth status
```

Hast du mehrere GitHub-Konten, wechselst du so:

```bash
gh auth switch
```

## 3. Repo holen

```bash
gh repo clone CodingBear123/startup_seminar
```

## 4. Name für Commits festlegen

Name und E-Mail stehen in jedem Commit und sind für alle mit Zugriff aufs Repo sichtbar. Damit dein echter Name und deine private Adresse dort nicht erscheinen, führst du im Repo-Ordner diese zwei Befehle aus:

```bash
git config user.name "$(gh api user --jq .login)"
```

```bash
git config user.email "$(gh api user --jq '"\(.id)+\(.login)@users.noreply.github.com"')"
```

Das gilt nur für dieses Repo und auch für seine Worktrees. Prüfen kannst du es so:

```bash
git config user.email
```

## 5. Täglich mit gh arbeiten

| Befehl | Wirkung |
|---|---|
| `gh issue list` | Offene Aufgaben anzeigen |
| `gh issue view 12` | Aufgabe 12 lesen |
| `gh issue edit 12 --add-assignee @me` | Aufgabe 12 übernehmen |
| `gh pr create` | PR aus dem aktuellen Branch öffnen |
| `gh pr list` | Offene PRs anzeigen |
| `gh pr checkout 34` | PR 34 lokal ansehen |
| `gh run list` | Letzte CI-Läufe anzeigen |

## 6. Claude im eigenen Worktree starten

Ein Worktree ist ein zusätzlicher Ordner desselben Repos mit eigenem Branch. So können mehrere Instanzen gleichzeitig arbeiten, ohne sich gegenseitig Dateien zu überschreiben. Pro Aufgabe startest du eine Instanz, im Repo-Ordner und in einem eigenen Terminal:

```bash
claude --worktree 12-login
```

Das macht der Befehl:

- Er erstellt den Ordner `.claude/worktrees/12-login/`.
- Er erstellt den neuen Branch `worktree-12-login`, ausgehend vom aktuellen `main` auf GitHub.
- Er startet Claude in diesem Ordner.

Gibt es den Worktree schon, öffnet der Befehl ihn wieder.

### Beim Beenden

- **Ohne Änderungen:** Claude fragt, ob der Worktree entfernt werden soll.
- **Mit Änderungen oder neuen Commits:** Du wählst zwischen Behalten und Entfernen. **Entfernen löscht Ordner, Branch und die Arbeit darin.** Pushe also zuerst oder wähle Behalten.

Ein behaltener Worktree lässt sich später fortsetzen:

```bash
claude --worktree 12-login --resume
```

### Gut zu wissen

- Git-ignorierte Dateien wie `.env` fehlen in einem neuen Worktree. Sollen sie mitkopiert werden, trage sie in eine Datei `.worktreeinclude` im Hauptordner ein.
- Einen bestehenden PR öffnest du so:

```bash
claude --worktree "#34"
```
