# Gap analysis: tahti-cli vs Tahti Player

What the CLI can do today, and where Tahti Player (web + desktop) can already
do more. REPO-level, not a roadmap promise.

- **CLI source of truth:** `src/cli.ts` (58 command paths), `src/shell/`,
  vendored `@tahti/api-client` schema (`vendor/tahti-api-client-0.1.0.tgz`).
- **Player source of truth:** `../tahti-player/README.md`,
  `../tahti-player/docs/NAVIGATION-GRAPH.md`,
  `../tahti-player/docs/VIEW-CATALOG.md`,
  `../tahti-player/docs/todo/desktop-web-gap-map.md`.
- **Checked:** 2026-12-16.

## Legend

| Tag              | Meaning                                                                                       |
| ---------------- | --------------------------------------------------------------------------------------------- |
| **API ready**    | The route exists in the vendored Tahti API schema; the CLI can add it without new server work |
| **API partial**  | Some route exists, but the full player flow needs more endpoints or server work               |
| **UI / desktop** | Inherently visual, real-time, or native; a CLI version is either N/A or a smaller subset      |

## CLI today (baseline)

Commands: `whoami`, `login` (token or `--device`), `logout`, `library`
(list/show/edit/delete/download/processing), `releases`
(list/show/create/edit/add-tracks), `search`, `track`, `channel`, `import`,
`sounds upload`, `hearthis` (sets/user-sets/set/download-set/release/collection/
import-sets/import-embeds/sync-artwork), `notifications` (list/read), `stats`,
`purchases`, `blocks` (list/add/remove), `discussions`
(list/show/reply/edit/read-all/follow/unfollow/mute/unmute), `mentions`,
`messages` (list/send), `feed`, `like`/`unlike`/`likes`, `stash list`,
`collections` (list/create/show/add/remove), `shell`.

`tahti shell` (mpv + blessed): Library, Search, Likes, Radio, Queue, local
session History; play/pause/next/prev/seek ±5s/queue add/clear.

That is roughly the listener library + publish basics + hearthis.at tooling.
Most of the rest of the player is not reachable from the CLI.

---

## 1. Playback and the interactive shell

| Gap                                                        | Player has                                                  | CLI today                                                                                           | Status                                                                                                                             | Suggested direction                                                             |
| ---------------------------------------------------------- | ----------------------------------------------------------- | --------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| Play releases, collections, feed, history, playlist queues | Play all on a release, shift-click queue, source-aware back | Only Library, Search, Likes, Radio, Queue, local History                                            | API ready (`/api/me/releases/:id`, `/api/me/collections/:slug`, `/api/me/likes`, `/api/me/sound/:id/editor/source`)                | Add nav panes / `tahti play <release\|collection\|track>` resolving stream URLs |
| Server listening history                                   | Library → History, resume position after refresh            | `listening` shows stats across devices; play events are still local `shell-history.json`; no resume | API ready (`/api/me/listening`, `/api/listen-events`, `/api/v1/listen/heartbeat`)                                                  | Report playback + `tahti history`, resume last position                         |
| Shuffle, repeat, volume, seek to time, waveform            | Shuffle/repeat, waveform seek bar, full-screen player       | ±5s seek, queue next/prev only                                                                      | Client-only                                                                                                                        | Add key bindings / mpv IPC commands, `--seek`, `--volume`                       |
| Crossfade, pause fade                                      | Track crossfade, gentle pause fade                          | None                                                                                                | Client-only (mpv)                                                                                                                  | Optional mpv crossfade config                                                   |
| Play catalog tracks you do not own                         | Plays public catalog via signed stream URLs                 | Search rows typically have no URL; play blocked                                                     | API partial (`/api/v1/tracks/{id}`, channel archive routes)                                                                        | Resolve public stream URL on play, or show clear error                          |
| 3D visualizers / themes                                    | Visualizers from cover art, themes, add-ons                 | None                                                                                                | UI / desktop                                                                                                                       | Out of scope for a terminal                                                     |
| Listen position in shell queue                             | Reorder queue, remove item                                  | Append/clear only                                                                                   | Client-only                                                                                                                        | Support queue reorder/remove/save                                               |
| Public internet radio + custom stations                    | Station grid, custom URL stations, schedule                 | Enabled presets + Tahti Radio only                                                                  | API ready (`/api/v1/internet-radio/presets/enabled`, `/api/v1/internet-radio/now-playing`, `/api/me/internet-radio`)               | `tahti radio stations`, add/remove custom station                               |
| Radio context                                              | Up next, just played, shows, featured, programme            | Live stream only                                                                                    | API ready (`/api/v1/radio`, `/api/v1/radio/history`, `/api/v1/radio/rotation`, `/api/v1/radio/show/{slug}`, `/api/v1/radio/slots`) | `tahti radio now/upcoming/schedule`                                             |
| Song requests, AI DJ, shouts                               | Requests + shoutouts on Tahti stations                      | None                                                                                                | API partial                                                                                                                        | Depends on server routes; lower priority                                        |
| Jam (shared queue)                                         | Start/join Jam, shared queue sync                           | None                                                                                                | API ready (`/api/v1/jam`, `/join`, `/events`, `/state`, `/leave`)                                                                  | `tahti jam join <code>` headless / shell mode                                   |
| Listening parties                                          | Discover, reminders, join live, synced stream               | None                                                                                                | API ready (`/api/v1/listening-parties`, `/{id}/reminder`, `/{id}/tracks/{trackId}/stream`)                                         | `tahti parties list/remind/join`                                                |
| Download for offline listening                             | Offline cache on desktop (planned); web none                | `library download <id>` downloads original                                                          | API ready                                                                                                                          | Add release/collection download convenience                                     |

## 2. Library, playlists and follows

| Gap                                                        | Player has                                              | CLI today                                                                                                                  | Status                                                                                                            | Suggested direction                                        |
| ---------------------------------------------------------- | ------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| Collection/playlist editing                                | Rename, reorder, delete, cover, gallery, text layer     | Create/list/show/add/remove/edit/delete/reorder (gallery, cover upload, text layer, collection grid reorder still missing) | API ready                                                                                                         | Done in part; `collections cover/gallery/text-layer` next  |
| Public collections + subscriptions                         | Follow/subscribe to playlists, RSS                      | Own collections only                                                                                                       | API ready (`/api/v1/collections/{slug}`, `/subscribe`, `/api/me/collection-subscriptions`)                        | `collections show <owner>/<slug>`, `collections subscribe` |
| Follow/unfollow artists + following list                   | Library → Following, follow buttons                     | `follow`/`unfollow`/`following` (no followers list)                                                                        | API ready (`/api/v1/artists/{username}/follow`, `/followers`, `/following`)                                       | Done; add `followers` next                                 |
| Library media/files + stash files                          | Library → Files (Media, Stash), stash share             | `stash list/download/share/revoke-share`; stash upload/delete and `/api/me/media/*` missing                                | API ready                                                                                                         | Mostly done; add `stash upload/delete`                     |
| Library sound versions/stems                               | Versions, activate version, stems split/render          | None                                                                                                                       | API ready (`/api/me/sound/{id}/versions`, `/stems`, `/stems/render`)                                              | `library versions`, `library stems`                        |
| Bulk operations + retry                                    | Bulk delete/bulk edit, retry processing, cover backfill | Single-item only                                                                                                           | API ready (`/api/me/sound/bulk-delete`, `/bulk-patch`, `/api/me/sound/{id}/retry-processing`, `/covers/backfill`) | `library bulk-*`, `library retry`                          |
| Sound insights / shares                                    | Per-track insights and share links                      | None                                                                                                                       | API ready (`/api/me/sound/{id}/insights`, `/share`, `/shares`, `/api/me/release-tracks/{id}/insights`)            | `library insights <id>`, `library share <id>`              |
| Sound access, group/set membership, facets                 | Manage membership and filter facets                     | None                                                                                                                       | API ready (`/api/me/sound/{id}/access`, `/group-membership`, `/set-membership`, `/facets`, `/ids`)                | Extend `library list` filters                              |
| Local library (desktop)                                    | Watched folders, tag writing, dedupe, relink            | None                                                                                                                       | UI / desktop (Rust SQLite + filesystem)                                                                           | Out of scope for CLI; could offer `tahti scan` later       |
| Smart playlists, MPD, phone remote, Discord, MCP, Soulseek | Desktop features                                        | None                                                                                                                       | UI / desktop (`packages/player`)                                                                                  | Out of scope / separate integrations                       |

## 3. Social: chat, comments, messages

| Gap                                      | Player has                                                     | CLI today                                          | Status                                                                                                                    | Suggested direction                                |
| ---------------------------------------- | -------------------------------------------------------------- | -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| Read a message thread                    | Conversations with full thread                                 | `messages list`, `show`, `send` (contacts missing) | API ready (`/api/me/messages/conversations/{id}`, `/{id}/messages`, `/contacts`)                                          | Done in part; add contacts next                    |
| Track/channel comments                   | Read, post, reply, react, timestamp, question flag             | None (`track` shows count only)                    | API ready (`/api/comments/track/{id}`, `/api/comments/channel/{slug}`, `/api/comments/{id}`, `/api/reactions/track/{id}`) | `comments list/add/reply/react`                    |
| Artist comments/questions inbox          | One inbox, unanswered first, reply in thread                   | None                                               | API ready (`/api/me/comments/channel`, `/defaults`)                                                                       | `tahti inbox` for artists                          |
| Live channel chat                        | Public rooms, My chats, emoji reactions, live during broadcast | None                                               | API ready (`/api/chat/{slug}/token`, `/history`, `/message`, `/react`, `/access`, `/api/me/moderate/*`)                   | WebSocket/SSE client in shell; `tahti chat <slug>` |
| Follow/mute mentions, mention settings   | Mentions tab + mute controls                                   | `mentions` list only                               | API ready (`/api/me/mentions/mute/{handle}`, `/mentions/settings`)                                                        | Add mute/settings flags                            |
| Blocks/channel blocks                    | Block users and channel chat blocks                            | User blocks only                                   | API ready (`/api/me/channel/blocks`, `/reorder`, `/moderate/{slug}/chat/*`)                                               | `channel blocks`, chat moderation                  |
| Posts/reposts                            | Artist posts, reposts, social cross-post                       | Feed reads only                                    | API ready (`/api/me/posts`, `/api/v1/u/{username}/reposts`, `/api/me/social/post`)                                        | `posts create/list`, repost                        |
| Notification preferences + unread counts | Settings → Notifications                                       | `notifications list/read` only                     | API ready (`/api/me/notification-preferences`, `/unread-counts`)                                                          | `notifications prefs`, unread summary              |

## 4. Discover, public pages and events

| Gap                                            | Player has                                                                   | CLI today                                                        | Status                                                                                                                                                                   | Suggested direction                                            |
| ---------------------------------------------- | ---------------------------------------------------------------------------- | ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------- |
| New releases / trending / Selects / new-to-you | Listen + Discover sections                                                   | None (only track search)                                         | API ready (`/api/releases/latest`, `/api/top-lists`, `/api/top-lists/loved`, `/api/v1/tahti-selects/gallery`, `/api/discover/latest-tracks`, `/api/discover/new-to-you`) | `tahti discover`, `tahti releases latest`                      |
| General search + tag search + user search      | Search tracks, tags, users                                                   | Track title search + `users <query>`; general/tag search missing | API ready (`/api/v1/search`, `/api/users/search`, `/api/me/users/search`)                                                                                                | Extend `search --type`, tag filter                             |
| Public artist/profile/channel/release pages    | Artist page, channel page, release/smart link, press kit                     | `channel <slug>`, `track <id>`                                   | API ready (`/api/v1/u/{username}/profile`, `/press-kit.json`, `/api/channels/{slug}/items`, `/schedule`, `/posts`, `/members`, `/api/v1/r/{slug}`)                       | `tahti artist <username>`, `channel schedule/posts`            |
| Events                                         | Discover → Events list/calendar/map, filters, tickets, detail, calendar feed | None                                                             | API ready (`/api/v1/events`, `/upcoming`, `/{id}`, `.ics`, `/api/v1/venues`, `/api/me/events`, `/event-invites`, `/api/me/event-invites`)                                | `tahti events [--city] [--venue] [--when]`, `events post/rsvp` |
| Groups                                         | Discover → Groups, join/apply, group playlist, submissions                   | None                                                             | API ready (`/api/v1/groups`, `/{slug}`, `/api/me/groups`, `/join`, `/join-requests`, `/sounds`, `/submissions`)                                                          | `tahti groups list/show/join/submit`                           |
| Venues                                         | Venue pages, calendar feeds, register                                        | None                                                             | API ready (`/api/v1/venues`, `/{slug}`, `/calendar.ics`, `/api/me/venues`)                                                                                               | `tahti venues list/show`                                       |
| Radio shows/station pages/schedule             | Show pages, station pages, public programme                                  | None                                                             | API ready (`/api/v1/radio/show/{slug}`, `/api/v1/radio/slots`, `/api/channels/{slug}/schedule`)                                                                          | `tahti radio schedule`                                         |
| News, what's new, status, transparency, help   | Help/info pages, transparency ledgers                                        | None                                                             | API ready (`/api/v1/news`, `/api/v1/status`, `/api/v1/transparency/*`)                                                                                                   | `tahti news/status/transparency`                               |
| Smart link/embed previews                      | Smart links, embeds, OG images                                               | Store links can be set via `releases edit --link`                | API ready (`/api/v1/r/{slug}`, `/api/me/embeds`, `/api/v1/embed/*`, `/api/og/*`)                                                                                         | `tahti releases links`, `tahti embed <url>`                    |

## 5. Studio: tracks, editor, releases, distribution

| Gap                                                                   | Player has                                                                               | CLI today                                                                        | Status                                                                                                                                                                                   | Suggested direction                                                               |
| --------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| Track editor (trim/cut/fade, bounce, clip, draft, publish to release) | Waveform editor in Studio                                                                | None                                                                             | API ready (`/api/me/sound/{id}/editor/source`, `/draft`, `/render`, `/bounce`, `/create-clip`, `/publish-to-release`, `/stream`)                                                         | `tahti editor` needs a server-side edit spec; start with `editor source`/`render` |
| Reference mastering + release audit (Matchering)                      | Master, A/B, audit loudness/peaks, save version                                          | None                                                                             | API partial / UI                                                                                                                                                                         | Needs server audit routes; CLI can trigger once exposed                           |
| Stem separation                                                       | Split stems, render                                                                      | None                                                                             | API ready (`/api/me/sound/{id}/stems`, `/stems/render`)                                                                                                                                  | `tahti library stems <id>`                                                        |
| Track version management                                              | Upload version, activate, download version                                               | None                                                                             | API ready (`/api/me/sound/{id}/versions/*`)                                                                                                                                              | `tahti library versions <id>`                                                     |
| Artwork handling                                                      | Cover/release/banner upload + crop; URL import                                           | `collections create --cover-url`, library banner not exposed; no release artwork | API ready (`/api/me/releases/{id}/artwork/prepare\|complete\|from-url`, `/api/me/sound/{id}/banner/*`, `/api/me/profile/*`)                                                              | Add asset flags/`tahti artwork`; crop stays UI                                    |
| Release credits, reorder, finalize, fingerprint                       | Full credits, track order, fingerprint check                                             | Create/edit/add-tracks only                                                      | API ready (`/api/me/releases/{id}/tracks/reorder`, `/{trackId}/credits`, `/finalize`, `/fingerprint`, `/fingerprint/check`, `/upload`)                                                   | `releases tracks`, `releases credits`, `releases reorder`                         |
| Release analytics/export                                              | Release analytics, export.json, download track                                           | `releases analytics` and `releases export` (track download/visual missing)       | API ready                                                                                                                                                                                | Done in part                                                                      |
| Distribution (Revelator)                                              | One delivery to Spotify/Apple/Deezer/YouTube Music, billing/royalties                    | None                                                                             | API ready (`/api/me/releases/{id}/revelator`, `/submit`, `/checkout`, `/billing`, `/royalties`, `/api/me/distribution/status`)                                                           | `tahti releases distribute`                                                       |
| MusicBrainz / Discogs catalog guides                                  | Catalog match and submit                                                                 | None                                                                             | API ready (`/api/me/releases/{id}/catalog`, `/api/me/musicbrainz/*`)                                                                                                                     | `tahti releases catalog`                                                          |
| Smart links / embeds editor                                           | Smart links, embed builder, footer/pin                                                   | `releases edit --link/--footer/--pin`                                            | API ready (above)                                                                                                                                                                        | Finish `releases links`; embed list/create                                        |
| Store/paid tracks, fan tiers                                          | Paid tracks, store, subscriptions, payouts                                               | `purchases` (own purchases) only                                                 | API ready (`/api/me/purchase-tiers`, `/purchase-tiers/orders`, `/fan-tiers`, `/fan-subs/*`, `/store-settings`, `/invoices`)                                                              | `tahti store tiers`, `tahti fan-subs`                                             |
| Imports beyond hearthis.at                                            | SoundCloud, Mixcloud, Bandcamp, Google Drive, Spotify release details, cloud import jobs | hearthis.at only; `import` local folder                                          | API ready (`/api/v1/imports/soundcloud\|mixcloud\|spotify/*`, `/api/me/soundcloud/*`, `/api/me/mixcloud/*`, `/api/me/bandcamp/*`, `/api/me/google-drive/*`, `/api/me/cloud-import/jobs`) | `tahti import soundcloud/mixcloud/spotify`                                        |
| Import provider plugins                                               | Import/export plugins                                                                    | None                                                                             | API ready (`/api/me/import-plugins`, `/export-plugins/*`)                                                                                                                                | Low priority                                                                      |
| Sound groups membership / set membership                              | Add sound to group/set                                                                   | None                                                                             | API ready (`/api/me/sound/{id}/group-membership`, `/set-membership`)                                                                                                                     | `library group/set`                                                               |

## 6. Broadcast, channel and profile

| Gap                                   | Player has                                                                  | CLI today                                | Status                                                                                                                                                                   | Suggested direction                                       |
| ------------------------------------- | --------------------------------------------------------------------------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------- |
| Go live / stream credentials          | Go-live wizard, RTMP/ICEcast keys, rotate, status, preflight, end broadcast | None                                     | API ready (`/api/me/channel/go-live`, `/preflight`, `/end-broadcast`, `/stream-settings`, `/stream-settings/status`, `/rtmp-targets`, `/icecast/rotate`, `/rtmp/rotate`) | `tahti live status/start/stop/keys`, shell wizard         |
| 24/7 radio fallback/autoplay          | Fallback collections, autoplay, programme                                   | None                                     | API ready (`/api/me/channel/fallback-collections`, `/fallback-collection`, `/autoplay`, `/programme`, `/programme/library`)                                              | `tahti channel radio`                                     |
| Schedule, shows, episodes, recordings | Schedule/shows/series/episodes, recordings                                  | `channel <slug>` reads public state only | API ready (`/api/me/channel/schedule`, `/scheduled-shows/{id}`, `/show-series`, `/live-show-episodes/{id}`, `/recording`, `/api/me/channel/programme`)                   | `tahti shows list/create`, `tahti recordings`             |
| Green room                            | Invite guests, audio check                                                  | None                                     | API ready (`/api/me/channel/green-room`, `/invites`, `/sync`, `/api/me/green-room/{slug}`)                                                                               | API-level invite/list; live audio stays UI                |
| Stream overlays, channel visuals      | Overlay designer, visual presets, slideshow, text layer, video background   | None                                     | API ready (`/api/me/channel/stream-overlay`, `/visual`, `/visual-presets`, `/slideshow`, `/text-layer`, `/video-background/*`)                                           | CRUD commands possible; design stays UI                   |
| RTMP targets to other platforms       | Forward stream to other platforms with saved targets                        | None                                     | API ready (`/api/me/rtmp-targets`, `/{id}/stream-key`, `/{id}/test`, `/api/v1/internal` not CLI)                                                                         | `tahti live targets`                                      |
| Channel slug/custom domain            | Change slug, connect custom domain + verify                                 | None                                     | API ready (`/api/me/channel/slug`, `/slug-available`, `/custom-domain`, `/verify`)                                                                                       | `tahti channel domain`                                    |
| Channel members/moderators/blocks     | Member cards, moderators, chat bans                                         | None                                     | API ready (`/api/me/channel/members/*`, `/moderators`, `/blocks`, `/api/me/chat/ban`, `/moderate/*`)                                                                     | `tahti channel members/moderators`                        |
| Channel designer                      | Colors, header styles, sections, saved looks                                | None                                     | UI / API partial                                                                                                                                                         | `channel` config JSON export/import if server supports it |
| Profile, branding, press kit          | Identity, links, logo/avatar/backdrop, gallery, press kit                   | None (no `profile` command)              | API ready (`/api/me/profile`, `/avatar/*`, `/logo/*`, `/backdrop/*`, `/press-kit/*`, `/gallery`, `/social`)                                                              | `tahti profile show/edit`, asset URL flags                |
| Channel profile defaults/meta         | Publish defaults, chat settings, announcement editing, OBS preset           | None                                     | API ready (`/publish-defaults`, `/chat/settings`, `/announcements`, `/obs-preset`, `/meta-stream`)                                                                       | Add as config commands                                    |

## 7. Fans, posts, newsletter, mail

| Gap                                    | Player has                                     | CLI today                 | Status                                                                                                              | Suggested direction              |
| -------------------------------------- | ---------------------------------------------- | ------------------------- | ------------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| Posts                                  | Studio → Fans → Posts with images              | None                      | API ready (`/api/me/posts`, `/{id}`, `/images/prepare\|complete`)                                                   | `tahti posts list/create/delete` |
| Newsletter                             | Drafts, send, subscribers                      | None                      | API ready (`/api/me/newsletter/drafts`, `/send/{id}`, `/subscribers`)                                               | `tahti newsletter draft/send`    |
| Fan chat settings/announcements/access | Fan-only chat rooms, announcements, fan tokens | None                      | API ready (`/api/me/chat/settings`, `/announcements`, `/api/chat/{slug}/fan-token`, `/access`)                      | Shell/chat commands              |
| `@tahti.live` mail                     | Read, reply, write mail in Studio              | None                      | API ready (`/api/me/email`, `/api/admin/stats/mail` is admin)                                                       | `tahti mail list/read/send`      |
| Fan subscriptions/payouts              | Tiers, subscribers, Stripe portal, payouts     | Only `purchases` as buyer | API ready (`/api/me/fan-tiers`, `/fan-subs/connect`, `/portal`, `/fan-subs/payouts`, `/fan-subscribers/export.csv`) | `tahti fans tiers/subs/payouts`  |
| Comments/questions inbox               | Unanswered first, reply                        | None                      | API ready (§3)                                                                                                      | `tahti inbox`                    |
| Download gates                         | Gate stats per sound/release                   | None                      | API ready (`/api/me/download-gate-stats`, `/api/me/sound/{id}/download-gate-stats`)                                 | Add to `library insights`        |

## 8. Account, settings, auth

| Gap                                                 | Player has                                                    | CLI today                                             | Status                                                                                                                                                          | Suggested direction                         |
| --------------------------------------------------- | ------------------------------------------------------------- | ----------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| Register / join / verify / password reset           | Sign up, verify email, forgot/reset, onboarding               | None                                                  | API ready (`/api/auth/register`, `/verify`, `/resend-verification`, `/forgot-password`, `/reset-password`, `/username-available`)                               | `tahti register`, `tahti password reset`    |
| TOTP sign-in                                        | Two-step sign-in                                              | `login --device` does not do TOTP                     | API ready (`/api/auth/login/totp`, `/api/me/totp/setup\|confirm\|status\|disable`)                                                                              | `login --device --totp <code>`, `tahti 2fa` |
| API token management                                | Create/list/revoke API tokens                                 | `tokens list/create/revoke` (needs device session)    | API ready (`/api/me/api-tokens`, `/{id}`)                                                                                                                       | Done                                        |
| Active sessions                                     | Security → Sessions revoke                                    | `sessions list/revoke [--all]` (needs device session) | API ready (`/api/me/sessions`, `/{id}`)                                                                                                                         | Done                                        |
| Password/email change                               | Security settings                                             | None                                                  | API ready (`/api/me/password`, `/api/me/email`, `/api/auth/email-change/confirm`)                                                                               | `tahti account password/email`              |
| Notification preferences                            | Settings → Notifications                                      | None                                                  | API ready (`/api/me/notification-preferences`)                                                                                                                  | `tahti notifications prefs`                 |
| Playback settings                                   | Settings → Playback                                           | None                                                  | API partial (local/player settings)                                                                                                                             | Out of scope unless server-side             |
| Themes/add-ons                                      | Theme gallery, add-on installs, marketplace                   | None                                                  | API ready (`/api/v1/themes/gallery`, `/api/me/themes/*`, `/api/addons/store`, `/api/v1/addons/*`, `/api/me/addons/installs`, `/api/me/channel/addons/installs`) | `tahti themes`, `tahti addons install`      |
| Integrations (Last.fm, social, RSS)                 | Connect Last.fm, Mastodon/Bluesky/Twitter/Instagram, RSS feed | None                                                  | API ready (`/api/me/integrations/*`, `/api/me/social/*`, `/api/me/rss-feed`)                                                                                    | `tahti integrations`, `tahti social`        |
| Membership/invoices/grants                          | Membership checkout/portal, invoices, grants estimate         | None                                                  | API ready (`/api/me/membership`, `/checkout`, `/portal`, `/invoices`, `/grants`, `/grants/estimate`)                                                            | `tahti membership`, `tahti grants`          |
| Support/beta/account deletion/data export           | Support tickets, beta apply, data export                      | None                                                  | API ready (`/api/me/support/tickets`, `/api/beta/apply`, `/api/me/data-export.json`, `/api/me/account/deletion-request`)                                        | Low priority                                |
| Typed config / multiple accounts / shell completion | N/A                                                           | Single config file, `TAHTI_API_URL` override          | Client-only                                                                                                                                                     | `--profile`, completions, `--output yaml`   |

## 9. Governance (co-op)

CLI has `discussions` (topics, posts, follow/mute, read-all) and `mentions`
only.

| Gap                                                        | Player has                 | Status                                                                                                                               | Suggested direction                |
| ---------------------------------------------------------- | -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------- |
| Motions, seconds, votes, comments, certificates            | Member + artist governance | API ready (`/api/v1/governance/motions`, `/{id}`, `/vote`, `/second`, `/comments`, `/certificate`, `/circulate`)                     | `tahti governance motions/vote`    |
| Meetings, agenda, attendance, conflicts                    | AGM/meetings               | API ready (`/api/v1/governance/meetings`, `/agenda-items`, `/conflicts`, `/api/v1/governance/annual-reports`)                        | `tahti governance meetings`        |
| Elections + candidacy                                      | Board elections            | API ready (`/api/v1/governance/elections`, `/{id}/candidacy`)                                                                        | `tahti governance elections`       |
| Feature requests                                           | Propose, comment, vote     | API ready (`/api/v1/governance/feature-requests`, `/{id}/vote`, `/comments`)                                                         | `tahti features list/vote/comment` |
| Documents, guide, association, board, corrections, reports | Guide/docs pages           | API ready (`/api/v1/governance/documents`, `/association`, `/board`, `/corrections`, `/quarterly-reports`, `/api/v1/transparency/*`) | `tahti governance docs/reports`    |
| Members directory                                          | Members list               | API ready (`/api/v1/governance/members`)                                                                                             | `tahti members`                    |

## 10. Admin / board

Everything under `/api/admin/*` (overview, inbox: support/beta/radio/reports/
feature requests; people; content: news, announcements, selects, top lists,
radio, venues, artwork, catalog; co-op: governance/AGM/grants/financial;
platform: add-ons, languages, vendors, storage, streams, encoding queue;
diagnostics: logs, orphan pages, media queue) is board-only and absent from the
CLI. Some routes would be straightforward list/approve commands
(`/api/admin/support/tickets`, `/api/admin/content-reports`,
`/api/admin/beta/applications`, `/api/admin/feature-requests`,
`/api/admin/radio-submissions`), but this is probably a separate admin CLI
surface, not the personal `tahti` CLI. Decide scope before building.

## 11. Desktop-only (not a CLI gap to chase)

Local file library + tag writing + duplicate hashing + relinking, iTunes/
Rekordbox/Engine DJ/Traktor/VirtualDJ import, smart playlists, volume
normalization, Camelot/Open Key/BPM/tap tempo/mixable track suggestions/hot
cues/beatgrid, Soulseek, MPD server, LAN phone remote, Discord Rich Presence,
MCP server, OS keychain, native updater, global media keys, system tray.
See `../tahti-player/docs/todo/desktop-web-gap-map.md`. A CLI could cover
batch analysis/import of local files later, but these are native features,
not missing terminal parity.

---

## Suggested priority

**P0 — API ready, small, high daily value** (done in this batch: collections edit/delete/reorder, follow/following, `listening` stats, `messages show`, release analytics/export, `tokens`, `sessions`, `stash download/share`, `users`)

1. Shell: play collections/releases/likes/history; shuffle/repeat/volume/seek;
   server listen history + resume.
2. `collections edit/delete/reorder`, `collections subscribe`.
3. `follow` / `following`; `history`.
4. `comments` read/post/reply + `messages show` thread.
5. `releases` artwork URL, tracks reorder/credits, analytics, export.
6. `search` types (users, general) + `discover` (latest, top lists, selects).
7. `tahti tokens` + `sessions` + TOTP login; finish `login` auth flows.
8. `stash download/share`, `library versions/stems/insights`.

**P1 — API ready, broadens artist/community workflows**

9. `events` (list/filters/post/rsvp), `groups` (list/join/submit), `venues`,
   `listening-parties`, `jam join`.
10. `radio` schedule/stations/history; `artist <username>`.
11. Studio: `editor source/render`, stems, release distribution/Revelator and
    catalog; imports for SoundCloud/Mixcloud/Spotify/Bandcamp/Google Drive.
12. Broadcast: `live` status/keys/start-stop, shows/schedule, 24/7 fallback,
    green-room invites (API-level).
13. Fans: `posts`, `newsletter`, `fan-tiers`, `comments` inbox, `mail`.
14. Profile/branding asset flags; themes/add-ons; integrations/social.
15. Governance: motions/votes, meetings, feature requests, members.

**P2 — bigger or interactive**

16. Chat client (WebSocket/SSE channel chat, reactions, moderation, mentions
    mute/settings).
17. Channel designer/overlays/visual config.
18. Reference mastering/release audit (needs server routes; A/B is UI).
19. Store/fan subscriptions checkout/portal (browser flow anyway).
20. Admin CLI surface (separate decision).
21. Playlist/collection text formats (M3U import/export parity with web).

## Out of scope (by design)

- 3D visualizers, waveform editing UI, theme designer, event map, live audio
  green room, real-time chat UI, mobile/desktop native features.
- Anything requiring a browser redirect/Stripe Checkout/OAuth consent flow can
  at best print the URL; keep interactive auth in the web app.
