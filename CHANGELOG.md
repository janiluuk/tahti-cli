# Changelog

All notable changes to `tahti-cli` are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added

- **Gap analysis**: `docs/gap-vs-player.md` mapping CLI parity against `tahti-player`.
- **Collections**: `tahti collections edit`, `delete --yes`, and `reorder`.
- **Social & discovery**: `tahti follow`, `unfollow`, `following`, `followers`, `users <query>`, `discover` (latest tracks, top lists / charts), and `releases latest`.
- **Listening & library**: `tahti listening` (cross-device stats), `library insights`, `library shares`, and `library retry`.
- **Messages & comments**: `tahti messages show` (thread view) and `comments` (inbox/list/post/delete).
- **Notifications**: `tahti notifications prefs` (view and update notification preferences).
- **Releases**: `tahti releases analytics` and `releases export` (JSON stdout or `--out <file>`).
- **Account security**: `tahti tokens list/create/revoke` and `sessions list/revoke` (device-login session required).
- **Stash**: `tahti stash download` (`--out`, `--force`, `--url`, `--json`), `share`, and `revoke-share`.
- **Imports**: `tahti soundcloud` (`status`, `connect`, `disconnect`), `import soundcloud`, `import spotify`, and `imports jobs`.

### Changed

- README lists every one-shot command, including `discussions`, `track`, `like`/`unlike`, `hearthis user-sets`, and the `sessions revoke --all --yes` confirmation.

### Security

- Require `--yes` confirmation for `tahti sessions revoke --all` to prevent accidentally signing out every active session.
- Validate that `tahti stash download` only fetches `http:` or `https:` URLs returned by the API.
