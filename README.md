# tahti-cli

Terminal-first CLI for [Tahti](https://tahti.live) — scriptable access to the
public Tahti API, plus an interactive **`tahti shell`** TUI (blessed + mpv).

Inspired by [antiwork/gumroad-cli](https://github.com/antiwork/gumroad-cli).

## Related repositories

| Repo                                                                                        | Role                                                                                                                                                                                             |
| ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **[janiluuk/tahti-cli](https://github.com/janiluuk/tahti-cli)** (this repo)                 | Standalone CLI package and docs                                                                                                                                                                  |
| **[janiluuk/tahti-org](https://github.com/janiluuk/tahti-org)**                             | Tahti API, workers, studio web (`apps/api`, `apps/web`) — the HTTP API this CLI calls                                                                                                            |
| **[janiluuk/tahti-player](https://github.com/janiluuk/tahti-player)**                       | Tahti Player (desktop/web). Active CLI development is also mirrored in [`packages/tahti-cli`](https://github.com/janiluuk/tahti-player/tree/main/packages/tahti-cli) until the split is finished |
| **[janiluuk/tahti-registry](https://github.com/janiluuk/tahti-registry)**                   | Official plugin/theme Store catalog (`plugins.json`)                                                                                                                                             |
| **[janiluuk/tahti-radio-discord-bot](https://github.com/janiluuk/tahti-radio-discord-bot)** | 24/7 Discord voice bot for Tahti Radio (not an HTTP CLI target)                                                                                                                                  |

Feature gap vs Tahti Player: [docs/gap-vs-player.md](docs/gap-vs-player.md).

Product / mission docs live in tahti-org (`docs/CONSTITUTION.md`,
`docs/AGENT.md`). Streaming architecture:
[`docs/technical/streaming-architecture.md`](https://github.com/janiluuk/tahti-org/blob/main/docs/technical/streaming-architecture.md).

> **Sync note:** Day-to-day CLI work still happens in
> [tahti-player `packages/tahti-cli`](https://github.com/janiluuk/tahti-player/tree/master/packages/tahti-cli)
> until cutover. This repo’s `src/` is synced from there (plain `fetch`).
> Move plan: [tahti-cli-tool.md](https://github.com/janiluuk/tahti-player/blob/master/docs/todo/tahti-cli-tool.md)
> (A sync → B `NPM_TOKEN` → C SDK on [#1](https://github.com/janiluuk/tahti-cli/pull/1) → D remove player package).

## Requirements

- **Node.js** 20+
- **`TAHTI_API_TOKEN`** — personal API token from
  [tahti.live](https://tahti.live) → Settings → Account → API tokens  
  (not required for public `tahti search`)
- **`mpv`** on `PATH` — only for `tahti shell` playback
  ([mpv.io](https://mpv.io/); e.g. `apt install mpv` / `brew install mpv`)

Optional: `TAHTI_API_URL` (default `https://api.tahti.live`).

## Install / run

```bash
git clone https://github.com/janiluuk/tahti-cli.git
cd tahti-cli
pnpm install   # or: npm install
export TAHTI_API_TOKEN=tahti_...
pnpm tahti --help
# or: node ./src/cli.mjs --help
```

From the **tahti-player** monorepo instead:

```bash
pnpm --filter @tahti-player/tahti-cli exec tahti --help
pnpm --filter @tahti-player/tahti-cli exec tahti shell
```

## Auth

Uses Tahti’s existing personal API tokens (`Authorization: Bearer tahti_...`,
read/write scopes). HTTP goes through [`@tahti/api-client`](https://www.npmjs.com/package/@tahti/api-client)
(`createTahtiClient`). Until that package is on npm, the repo vendors a packed tarball under
`vendor/` (refreshed by `pnpm sdk:latest` from a tahti-org checkout).

1. Sign in at [tahti.live](https://tahti.live) → Settings → Account → API tokens
2. `tahti login` and paste it (or `pass tahti | tahti login`); it is checked
   and saved to `~/.config/tahti/config.json`, readable only by you.
   `tahti logout` deletes it. Or `export TAHTI_API_TOKEN=tahti_...`, which
   wins over the saved token.
3. Optionally `export TAHTI_API_URL=https://api.tahti.live`

Commands that change something (import, library edit/delete, collections
add/remove, notifications read, blocks add/remove, messages send) need the
**write** scope. Other commands work with **read**.

---

## Interactive shell cheatsheet (`tahti shell`)

```bash
export TAHTI_API_TOKEN=tahti_...
# mpv must be installed
pnpm tahti shell
```

Opens a full-screen TUI (blessed). Needs a real terminal (TTY), not a pipe.

### Layout

| Pane                     | Contents                                   |
| ------------------------ | ------------------------------------------ |
| **Left — Nav**           | Library · Search · Radio · Queue           |
| **Main — List**          | Items for the selected nav pane            |
| **Bottom — Now playing** | Title, artist, play/pause, time (from mpv) |

### What each pane does

| Pane        | Source                                                                                                                            | Play                                                                                                    |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| **Library** | `GET /api/me/sound`                                                                                                               | Presigned URL via `GET /api/me/sound/:id/editor/source` → mpv                                           |
| **Search**  | Public `GET /api/v1/search/tracks`                                                                                                | Only if the row already has a stream URL (usually none — browse titles, play owned tracks from Library) |
| **Radio**   | Tahti Radio HLS (`GET /api/channels/tahti-radio`) + enabled internet-radio presets (`GET /api/v1/internet-radio/presets/enabled`) | Live stream in mpv; clears the progressive queue                                                        |
| **Queue**   | In-memory queue for this session                                                                                                  | Enter plays the selected row                                                                            |

### Keys

| Key                    | Action                                                    |
| ---------------------- | --------------------------------------------------------- |
| `Tab`                  | Focus nav ↔ list                                          |
| `↑` / `↓` or `k` / `j` | Move selection                                            |
| `Enter`                | Play selection (from Library, also queues the rest below) |
| `a`                    | Add selection to queue (tracks only; not live radio)      |
| `c`                    | Clear queue                                               |
| `Space`                | Play / pause                                              |
| `n` / `p`              | Next / previous (queue)                                   |
| `←` / `→`              | Seek −5s / +5s                                            |
| `/`                    | Focus search query (switches to Search)                   |
| `?`                    | Help overlay                                              |
| `q` or `Ctrl+C`        | Quit (stops mpv)                                          |

### Shell tips

- Missing **mpv** → clear error at play time; install it and retry.
- **Live radio** replaces the current track and clears the progressive queue.
- **Search** is for discovery; catalog rows typically have no stream URL.
- Token is required so Library can resolve play URLs.

---

## One-shot commands

Every command accepts `--help`. Most accept `--json` (raw API body). Tables use
aligned columns; `-` for empty values.

| Command                                                                                                        | API                                                                           | Notes                                                                                                                                                            |
| -------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tahti whoami [--json]`                                                                                        | `GET /api/auth/me`                                                            | No email in table output                                                                                                                                         |
| `tahti login [--token <token>]` / `tahti logout`                                                               | `GET /api/auth/me`                                                            | Saves the checked token to `~/.config/tahti/config.json` (mode 600); `TAHTI_API_TOKEN` still wins                                                                |
| `tahti tokens list` / `create <name>` / `revoke <id>`                                                          | `/api/me/api-tokens`                                                          | Prints a new token once and suggests `tahti login --token`; needs a device session, not an API token                                                             |
| `tahti sessions list` / `revoke <id> \| --all --yes`                                                                 | `/api/me/sessions`                                                            | Marks the current session; `--all` signs out every session and needs `--yes`. Needs a device session, not an API token                                                                                              |
| `tahti library list [--sort <order>] [--json]`                                                                 | `GET /api/me/sound`                                                           | sort: `newest`, `oldest`, `title`, `duration`, `bpm`, `genre`                                                                                                    |
| `tahti library show <id> [--json]`                                                                             | `GET /api/me/sound/:id`                                                       |                                                                                                                                                                  |
| `tahti library edit <id> <field flags> [--json]`                                                               | `PATCH /api/me/sound/:id`                                                     | `--title`, `--description`, `--genre`, `--tags`, `--bpm`, `--key`, `--public`/`--private`, `--downloads on\|off`; needs **write** scope                          |
| `tahti library delete <id> --yes`                                                                              | `DELETE /api/me/sound/:id`                                                    | Names the sound and stops without `--yes`; needs **write** scope                                                                                                 |
| `tahti library download <id> [--out <dir>] [--force] [--url] [--json]`                                         | `GET /api/me/sound/:id/download`                                              | Saves the original; `--url` prints the signed link                                                                                                               |
| `tahti library processing [--wait] [--timeout <s>] [--json]`                                                   | `GET /api/me/sound/processing`                                                | `--wait` polls every 5 s; exits 1 after `--timeout`                                                                                                              |
| `tahti library retry <id> [--json]`                                                                            | `POST /api/me/sound/:id/retry-processing`                                     | For sounds in ERROR or PENDING over 30 min; needs **write**                                                                                                      |
| `tahti library insights <id> [--period 7d\|30d\|all] [--json]`                                                 | `GET /api/me/sound/:id/insights`                                              | Downloads, countries and unique-listener patterns                                                                                                                |
| `tahti library share <id>` / `shares <id>` / `revoke-share <share-id>`                                         | `/api/me/sound/:id/share`, `/shares`, `/api/me/sound/shares/:shareId`         | Mint prints the token once and `/t/:id?key=` link; create/revoke need **write**                                                                                  |
| `tahti releases list [--page] [--limit] [--json]`                                                              | `GET /api/me/releases`                                                        |                                                                                                                                                                  |
| `tahti releases show <id> [--json]`                                                                            | `GET /api/me/releases/:id`                                                    | Tracklist; no audio URLs in table                                                                                                                                |
| `tahti releases latest [--type <list>] [--limit <n>] [--json]`                                                 | `GET /api/releases/latest`                                                    | Public, newest published releases; `--limit` 1-20                                                                                                                |
| `tahti releases analytics <id> [--json]`                                                                       | `GET /api/me/releases/:id/analytics`                                          | Smart-link views and clicks by platform                                                                                                                          |
| `tahti releases export <id> [--out <file>] [--json]`                                                           | `GET /api/me/releases/:id/export.json`                                        | Without `--out`, prints the export pack JSON                                                                                                                     |
| `tahti search <query> [--page] [--limit] [--json]`                                                             | `GET /api/v1/search/tracks`                                                   | Public; never sends the token                                                                                                                                    |
| `tahti discover [latest\|new] [--genre <g>] [--content-type <list>] [--limit <n>] [--json]`                    | `/api/discover/latest-tracks`, `/api/discover/new-to-you`                     | `latest` is public; `new` needs a token and shows preference genres                                                                                              |
| `tahti charts [--period week\|month\|half-year\|all-time] [--genre <g>] [--loved] [--json]`                    | `/api/top-lists`, `/api/top-lists/loved`                                      | Public; ranks by listens or loves                                                                                                                                |
| `tahti users <query> [--json]`                                                                                 | `GET /api/users/search`                                                       | User search; email-shaped display names are hidden                                                                                                               |
| `tahti import <folder> [--recursive] [--dry-run] [--force] [--ignore-tags] [--json]`                           | uploads prepare/complete                                                      | Title, artist, genre, BPM from MP3/FLAC tags; uploads are public by default; needs **write** scope                                                               |
| `tahti import soundcloud [--profile <url>] [--all \| --track <id>...] [--limit] [--dry-run] [--wait]`            | `/api/me/soundcloud/tracks`, `/by-username`, `/import`, `/api/me/cloud-import/jobs` | Queues server-side downloads in batches of 20; no flags lists ids; needs **write** + SoundCloud connected                                                      |
| `tahti soundcloud status` / `connect` / `disconnect`                                                           | `/api/me/soundcloud`, `/api/me/soundcloud/oauth/start`                        | `connect` prints the browser URL; OAuth must be finished in a browser; disconnect needs **write**                                                                |
| `tahti import spotify [<url>] [--me \| --search \| --artist \| --playlist] --to <collection> [--all \| --track]` | `/api/v1/imports/spotify/*`                                                   | Embed-only sounds (no audio downloaded); `--me` uses your linked artist profile; needs **write**                                                                 |
| `tahti imports jobs [<job-id>] [--source <s>] [--wait] [--json]`                                               | `GET /api/me/cloud-import/jobs`                                               | Recent SoundCloud/Google Drive jobs; `--wait` polls until DONE/FAILED (10 min cap)                                                                               |
| `tahti notifications list [--limit <n>] [--unread] [--json]`                                                   | `GET /api/me/notifications`                                                   | Unread marked `*`, unread total below; `--limit` 1-50                                                                                                            |
| `tahti notifications read <id> \| --all`                                                                       | `PATCH /api/me/notifications/:id/read`, `POST /api/me/notifications/read-all` | Needs **write** scope; `--all` leaves sticky notices                                                                                                             |
| `tahti notifications prefs [--money-email on\|off] ... [--json]`                                               | `/api/me/notification-preferences`                                            | Shows current prefs; passing any on/off flag PATCHes them                                                                                                        |
| `tahti notifications unread [--json]`                                                                          | `GET /api/me/notifications/unread-counts`                                     | Unread counts per kind: social, music, money, governance, other                                                                                                  |
| `tahti stats [--range <days>] [--json]`                                                                        | `GET /api/me/stats/summary`, `GET /api/me/stats/top-tracks`                   | `--range` `1`, `7`, `30`, `all` (top tracks only)                                                                                                                |
| `tahti purchases [--json]`                                                                                     | `GET /api/me/purchases`                                                       | Amounts in EUR                                                                                                                                                   |
| `tahti blocks list` / `add <username>` / `remove <username>`                                                   | `/api/me/blocks`                                                              | add/remove need **write** scope                                                                                                                                  |
| `tahti mentions [--limit <n>] [--json]`                                                                        | `GET /api/me/mentions`                                                        | `--limit` 1-50                                                                                                                                                   |
| `tahti messages list [--json]` / `messages show <id>` / `messages send <username> <message...>`                | `/api/me/messages/conversations`                                              | `show` prints the thread oldest first (`--before`, `--limit` 1-200); send needs **write** scope                                                                  |
| `tahti comments list <track\|channel\|event> <id>` / `add <...> <message...>` / `delete <id>`                  | `/api/comments/{track,channel,event}/:id`, `/api/comments/:id`                | Public list; add/delete need **write**; `add --reply`/`--question`                                                                                               |
| `tahti comments inbox [--filter all\|questions\|unanswered] [--seen]`                                          | `/api/me/comments/inbox`                                                      | Artist inbox; `--seen` marks it read                                                                                                                             |
| `tahti feed [--limit <n>] [--json]`                                                                            | `GET /api/me/feed`                                                            | Posts, tracks, releases from artists you follow                                                                                                                  |
| `tahti likes [--limit <n>] [--json]`                                                                           | `GET /api/me/likes`                                                           | Tracks you loved; `--limit` 1-100                                                                                                                                |
| `tahti track <id-or-link> [--json]`                                                                            | `GET /api/v1/tracks/:id`                                                      | Public track details; accepts a track id or its link |
| `tahti like <channel> <track-id>` / `unlike <channel> <track-id>`                                              | `POST` / `DELETE /api/v1/c/:slug/sounds/:id/like`                             | Needs **write**; prints the new like count |
| `tahti follow <username>` / `unfollow <username>` / `following [<username>]`                                   | `/api/v1/artists/:username/follow`, `/following`                              | follow/unfollow need **write** scope; `following` defaults to your account                                                                                       |
| `tahti followers [<username>] [--offset <n>] [--json]`                                                         | `/api/v1/artists/:username/followers`                                         | Lists accounts following an artist; defaults to your account                                                                                                     |
| `tahti listening [--range 7\|30\|all] [--json]`                                                                | `GET /api/me/listening`                                                       | Listening stats across devices: minutes, plays, top artists and tracks                                                                                           |
| `tahti stash list [--page] [--limit] [--json]`                                                                 | `GET /api/me/stash`                                                           | No share links in the table                                                                                                                                      |
| `tahti stash download <id> [--out <dir>] [--force] [--url] [--json]`                                           | `GET /api/me/stash/:id/download`                                              | Saves the original; `--url` prints the signed link                                                                                                               |
| `tahti stash share <id> [--user <u>] [--permission read\|download] [--expires-days <n>]` / `revoke-share <id>` | `POST /api/me/stash/:id/share`, `DELETE /api/me/stash/shares/:id`             | Prints the share token once                                                                                                                                      |
| `tahti collections list [--json]`                                                                              | `GET /api/me/collections`                                                     |                                                                                                                                                                  |
| `tahti collections show <slug> [--json]`                                                                       | `GET /api/me/collections/:slug`                                               | No signed audio URLs in table                                                                                                                                    |
| `tahti collections add <slug> [<sound-id>...] [--release <id>]` / `collections remove <slug> <#>`              | `/api/me/collections/:slug/items`                                             | One row per item; needs **write** scope                                                                                                                          |
| `tahti collections edit <slug>` / `delete <slug> --yes` / `reorder <slug> <from> <to>`                         | `/api/me/collections/:slug`                                                   | Edit: `--name`, `--description`, `--style`, `--visibility`, `--public`/`--private`, `--genres`, `--release-date`, `--collaborative`, `--featured`, `--cover-url` |
| `tahti channel [<slug>] [--json]`                                                                              | `GET /api/channels/:slug`                                                     | Live state, now playing, next broadcast; public with a slug                                                                                                      |
| `tahti hearthis sets [--json]`                                                                                 | `GET /api/v1/imports/hearthis/me-sets`                                        | Needs hearthis handle on profile                                                                                                                                 |
| `tahti hearthis set <permalink-or-url> [--json]`                                                               | set tracks                                                                    |                                                                                                                                                                  |
| `tahti hearthis download-set <permalink-or-url> [--out <dir>] [--dry-run] [--force] [--json]`                  | + hearthis `download_url`                                                     | Layout: `Artist/Album (year)/NN - Track.ext`                                                                                                                     |
| `tahti hearthis release <url>` / `collection <url>` / `import-sets --from-user <handle>`                       | download + upload + release/collection                                        | Shared ledger; needs **write**                                                                                                                                   |
| `tahti hearthis user-sets <handle> [--match <regex>] [--sort title\|tracks] [--json]`                           | hearthis.at public API (read-only)                                            | Lists a hearthis.at user's sets; filter with `--match` |
| `tahti discussions list` / `show <id>` / `reply <id> <text...>` / `edit <id> <reply#> <text...>`               | `/api/v1/governance/discussions…`                                             | Member discussions; `reply` and `edit` need **write** |
| `tahti discussions read-all` / `follow <id>` / `unfollow <id>` / `mute <id>` / `unmute <id>`                   | `/api/v1/governance/discussions/…` (`read-all`, `follow`, `mute`)             | Need **write** |
| `tahti hearthis import-embeds` / `sync-artwork`                                                                | replace embeds with original audio / cover art                                | Needs **write**; `--content-type`, `--match`, `--wait`, `--json`                                                                                                 |
| `tahti collections create <name>`                                                                              | `POST /api/me/collections`                                                    | Needs **write**                                                                                                                                                  |
| `tahti releases create` / `edit` / `add-tracks`                                                                | `/api/me/releases`                                                            | Needs **write**                                                                                                                                                  |
| `tahti sounds upload <file>`                                                                                   | uploads prepare/complete                                                      | Needs **write**                                                                                                                                                  |
| `tahti shell`                                                                                                  | library / search / likes / radio + mpv                                        | See cheatsheet above                                                                                                                                             |

### Examples

```bash
pnpm tahti whoami
pnpm tahti library list --sort title
pnpm tahti search night drive --limit 10
pnpm tahti hearthis sets
pnpm tahti hearthis download-set 378936-9675121 --dry-run
pnpm tahti hearthis download-set 378936-9675121 --out ~/Music/hearthis
pnpm tahti hearthis import-sets --from-user yaniho --out ~/Music/hearthis
pnpm tahti hearthis collection https://hearthis.at/set/428061-9675121/ --out ~/Music/hearthis --type mix-series
pnpm tahti hearthis release https://hearthis.at/set/428061-9675121/ --out ~/Music/Albums
pnpm tahti shell
```

### hearthis.at discography

Requires `TAHTI_API_TOKEN` and a hearthis.at handle on your Tahti profile
(Settings → Profile). Downloads use hearthis.at `download_url` (original
upload — often WAV/FLAC), never the compressed stream preview.

`hearthis release` / `collection` / `import-sets` reuse
`<out>/.tahti-hearthis-sounds.json` so the same track is not uploaded twice.
`import-sets` is resumable (retries while uploads process; localizes embeds
that lack a page URL via the Set track URL).

Replace existing hearthis.at embeds with the original downloadable file
(same sound id — likes and collections stay):

```bash
# Preview DJ sets that are still embeds
tahti hearthis import-embeds --content-type DJ_SET --dry-run --json

# Queue originals on the server, wait up to an hour, fail the script if any hang
tahti hearthis import-embeds --content-type DJ_SET --wait 3600 --json
```

Exit code `1` when any row failed, is missing a page URL, or `--wait` timed out.

### import

Uploads each audio file (mp3, flac, wav, aiff, m4a, aac, ogg, opus) as a new
library sound titled from the file name. Skips titles already in the library
unless `--force`. `--dry-run` lists only. Exit code `1` if any file failed.

---

## Errors

| Situation                              | Message                                   |
| -------------------------------------- | ----------------------------------------- |
| No `TAHTI_API_TOKEN` (except `search`) | Missing API token…                        |
| 401 / 403                              | Token invalid or missing scope…           |
| 404                                    | API message (e.g. Sound item not found)   |
| Network failure                        | Could not reach the Tahti API at \<url\>… |
| `tahti shell` without TTY              | Needs an interactive terminal             |
| `tahti shell` without mpv              | Install mpv…                              |

All errors exit with status `1`.

## Development

```bash
pnpm install
pnpm sdk:latest   # npm @tahti/api-client@latest, or pack from ../tahti-org
pnpm test
pnpm lint
pnpm build:offline
pnpm format:check
```

Move plan / history while the package still lives in the player monorepo:
[`docs/todo/tahti-cli-tool.md`](https://github.com/janiluuk/tahti-player/blob/master/docs/todo/tahti-cli-tool.md).

## License

AGPL-3.0-or-later — same as Tahti (Tahti ry).
