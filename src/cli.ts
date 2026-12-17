#!/usr/bin/env node
// @ts-nocheck
import { resolve as resolvePath } from 'node:path';
import { parseArgs } from 'node:util';

import { CliError, resolveConfig } from './api-client.js';
import {
  runBlocksAdd,
  runBlocksList,
  runBlocksRemove,
} from './commands/blocks.js';
import { runChannel } from './commands/channel.js';
import {
  COLLECTION_TYPES,
  runCollectionsCreate,
} from './commands/collections-create.js';
import {
  COLLECTION_STYLES,
  runCollectionsAdd,
  runCollectionsDelete,
  runCollectionsEdit,
  runCollectionsRemove,
  runCollectionsReorder,
} from './commands/collections-edit.js';
import { runCollectionsList } from './commands/collections-list.js';
import { runCollectionsShow } from './commands/collections-show.js';
import {
  runCommentsAdd,
  runCommentsDelete,
  runCommentsInbox,
  runCommentsList,
} from './commands/comments.js';
import {
  runCharts,
  runDiscoverLatest,
  runDiscoverNew,
} from './commands/discover.js';
import {
  runDiscussionsEdit,
  runDiscussionsFollow,
  runDiscussionsList,
  runDiscussionsMute,
  runDiscussionsReadAll,
  runDiscussionsReply,
  runDiscussionsShow,
} from './commands/discussions.js';
import { runFeed } from './commands/feed.js';
import { runFollow, runFollowers, runFollowing } from './commands/follow.js';
import {
  DEFAULT_PROCESSING_WAIT_SEC,
  runHearthisCollection,
} from './commands/hearthis-collection.js';
import {
  findSetManifests,
  runHearthisDownloadSet,
} from './commands/hearthis-download-set.js';
import { runHearthisImportEmbeds } from './commands/hearthis-import-embeds.js';
import { runHearthisImportSets } from './commands/hearthis-import-sets.js';
import { runHearthisRelease } from './commands/hearthis-release.js';
import { runHearthisSet } from './commands/hearthis-set.js';
import { runHearthisSets } from './commands/hearthis-sets.js';
import { runHearthisSyncArtwork } from './commands/hearthis-sync-artwork.js';
import {
  fetchHearthisUserSets,
  filterSetsByTitle,
  runHearthisUserSets,
} from './commands/hearthis-user-sets.js';
import {
  MAX_SOUNDCLOUD_TRACKS,
  runImportSoundcloud,
} from './commands/import-soundcloud.js';
import {
  MAX_SPOTIFY_TRACKS,
  runImportSpotify,
} from './commands/import-spotify.js';
import { runImport } from './commands/import.js';
import {
  CLOUD_IMPORT_SOURCES,
  runImportsJobs,
} from './commands/imports-jobs.js';
import { runLibraryDelete } from './commands/library-delete.js';
import { runLibraryDownload } from './commands/library-download.js';
import { runLibraryEdit } from './commands/library-edit.js';
import {
  INSIGHTS_PERIODS,
  runLibraryInsights,
} from './commands/library-insights.js';
import { LIBRARY_SORTS, runLibraryList } from './commands/library-list.js';
import { runLibraryProcessing } from './commands/library-processing.js';
import { runLibraryRetry } from './commands/library-retry.js';
import {
  runLibraryRevokeShare,
  runLibraryShare,
  runLibraryShares,
} from './commands/library-shares.js';
import { runLibraryShow } from './commands/library-show.js';
import { MAX_LIKES_LIMIT, runLikes, runSetLiked } from './commands/likes.js';
import { runListening } from './commands/listening.js';
import { runLogin, runLogout } from './commands/login.js';
import { MAX_MENTIONS_LIMIT, runMentions } from './commands/mentions.js';
import {
  MAX_MESSAGE_LIMIT,
  runMessagesList,
  runMessagesSend,
  runMessagesShow,
} from './commands/messages.js';
import { runNotificationsList } from './commands/notifications-list.js';
import {
  runNotificationsPrefs,
  runNotificationsUnread,
} from './commands/notifications-prefs.js';
import { runNotificationsRead } from './commands/notifications-read.js';
import { runPartiesList, runPartiesRemind } from './commands/parties.js';
import { runPurchases } from './commands/purchases.js';
import {
  runRadioNow,
  runRadioSchedule,
  runRadioStations,
} from './commands/radio.js';
import { runReleasesAddTracks } from './commands/releases-add-tracks.js';
import {
  runReleasesAnalytics,
  runReleasesExport,
} from './commands/releases-analytics.js';
import {
  MAX_RELEASE_TRACKS,
  RELEASE_TYPES,
  runReleasesCreate,
} from './commands/releases-create.js';
import {
  RELEASE_STATES,
  runReleasesEdit,
  SMART_LINK_SERVICES,
} from './commands/releases-edit.js';
import {
  MAX_LATEST_RELEASES,
  RELEASE_LATEST_TYPES,
  runReleasesLatest,
} from './commands/releases-latest.js';
import { runReleasesList } from './commands/releases-list.js';
import { runReleasesShow } from './commands/releases-show.js';
import { runSearch, SEARCH_PAGE_SIZE } from './commands/search.js';
import { runSessionsList, runSessionsRevoke } from './commands/sessions.js';
import {
  runSoundcloudConnect,
  runSoundcloudDisconnect,
  runSoundcloudStatus,
} from './commands/soundcloud.js';
import { runSoundsUpload } from './commands/sounds-upload.js';
import { runStashDownload } from './commands/stash-download.js';
import { MAX_STASH_LIMIT, runStashList } from './commands/stash-list.js';
import { runStashRevokeShare, runStashShare } from './commands/stash-share.js';
import { runStats, STATS_RANGES } from './commands/stats.js';
import {
  runTokensCreate,
  runTokensList,
  runTokensRevoke,
} from './commands/tokens.js';
import { runTrack } from './commands/track.js';
import { runUsersSearch } from './commands/users.js';
import { runWhoami } from './commands/whoami.js';
import { runShell } from './shell/shell.js';
import { failIfExitingEarly } from './stream-to-file.js';

const JSON_OPTION = { json: { type: 'boolean', default: false } };

const COMMANDS = [
  {
    path: ['whoami'],
    usage: 'tahti whoami [--json]',
    summary: 'Show the account the API token belongs to',
    details: `Calls GET /api/auth/me and prints your username, display name, tier,
membership and channel. --json prints the full API response unchanged.`,
    options: JSON_OPTION,
    run: (config, { values }) => runWhoami(config, { json: values.json }),
  },
  {
    path: ['login'],
    usage:
      'tahti login [--token <token>] [--device] [--email <email>] [--password <password>]',
    summary:
      'Save an API token or a device session so you do not have to export it',
    details: `Default: reads a personal API token from a prompt, or from stdin when piped
(\`pass tahti | tahti login\`), checks it with GET /api/auth/me, then saves it to
$XDG_CONFIG_HOME/tahti/config.json (~/.config/tahti/config.json), readable
only by you. TAHTI_API_TOKEN still wins when it is set. A TAHTI_API_URL set
while logging in is saved too.

With --device: signs in with your account email/password via POST /api/auth/login,
stores access + refresh tokens (mode 600), and refreshes them on 401. TOTP accounts
should keep using a personal API token for now.
  --token <token>       Give the API token directly (it ends up in your shell history)
  --device               Password login; creates a per-device JWT session
  --email <email>       Email for --device (otherwise prompted)
  --password <password> Password for --device (otherwise prompted; ends up in history)`,
    options: {
      token: { type: 'string' },
      device: { type: 'boolean', default: false },
      email: { type: 'string' },
      password: { type: 'string' },
    },
    run: (config, { values }) =>
      runLogin(config, {
        token: values.token,
        device: values.device,
        email: values.email,
        password: values.password,
      }),
  },
  {
    path: ['logout'],
    usage: 'tahti logout',
    summary: 'Forget the saved API token or device session',
    details: `Deletes the file \`tahti login\` wrote. Personal API tokens keep working until
you revoke them at tahti.live → Settings → Account → API tokens.`,
    options: {},
    run: () => runLogout(),
  },
  {
    path: ['tokens', 'list'],
    usage: 'tahti tokens list [--json]',
    summary: 'List your personal API tokens (never the secret)',
    details: `Calls GET /api/me/api-tokens. Shows id, name, prefix, scopes and dates.
Needs a device session (\`tahti login --device\`); a personal API token cannot
manage tokens.`,
    options: JSON_OPTION,
    run: (config, { values }) => runTokensList(config, { json: values.json }),
  },
  {
    path: ['tokens', 'create'],
    usage:
      'tahti tokens create <name> [--scope read,write] [--write] [--expires-days <n>] [--json]',
    summary: 'Create a personal API token and print it once',
    details: `Calls POST /api/me/api-tokens. The plaintext token is only ever in this
response; save it with \`tahti login --token <token>\`. Needs a device session.
  --scope <list>         read, write or read,write (default: read)
  --write                Shortcut for --scope read,write
  --expires-days <n>     Expire after 1-3650 days (default: never)`,
    options: {
      ...JSON_OPTION,
      scope: { type: 'string' },
      write: { type: 'boolean', default: false },
      'expires-days': { type: 'string' },
    },
    positionals: 1,
    run: (config, { values, positionals }) =>
      runTokensCreate(config, positionals[0], {
        scope: values.scope,
        write: values.write,
        expiresDays: values['expires-days'],
        json: values.json,
      }),
  },
  {
    path: ['tokens', 'revoke'],
    usage: 'tahti tokens revoke <id>',
    summary: 'Revoke one of your personal API tokens',
    details: `Calls DELETE /api/me/api-tokens/:id. The token stops working immediately.
Needs a device session.`,
    options: {},
    positionals: 1,
    run: (config, { positionals }) => runTokensRevoke(config, positionals[0]),
  },
  {
    path: ['sessions', 'list'],
    usage: 'tahti sessions list [--json]',
    summary: 'List signed-in sessions on your account',
    details: `Calls GET /api/me/sessions: device, IP, country, when it started and was
last used, and which one is current. Needs a device session (\`tahti login
--device\`); a personal API token cannot list sessions.`,
    options: JSON_OPTION,
    run: (config, { values }) => runSessionsList(config, { json: values.json }),
  },
  {
    path: ['sessions', 'revoke'],
    usage: 'tahti sessions revoke <id> | --all',
    summary: 'Sign out one session or every session',
    details: `Calls DELETE /api/me/sessions/:id, or DELETE /api/me/sessions with --all --yes.
Needs a device session.`,
    options: {
      all: { type: 'boolean', default: false },
      yes: { type: 'boolean', default: false },
    },
    positionals: 1,
    run: (config, { values, positionals }) =>
      runSessionsRevoke(config, positionals[0], {
        all: values.all,
        yes: values.yes,
      }),
  },
  {
    path: ['library', 'list'],
    usage: 'tahti library list [--sort <order>] [--json]',
    summary: 'List your own library sounds',
    details: `Calls GET /api/me/sound (up to 100 items). When the API sends public
totals, the table adds PLAYS, LIKES and DLS (counted downloads) columns.
  --sort <order>   One of: ${LIBRARY_SORTS.join(', ')} (default: newest)`,
    options: { ...JSON_OPTION, sort: { type: 'string' } },
    run: (config, { values }) =>
      runLibraryList(config, { json: values.json, sort: values.sort }),
  },
  {
    path: ['library', 'show'],
    usage: 'tahti library show <id> [--json]',
    summary: 'Show one of your library sounds',
    details: 'Calls GET /api/me/sound/:id. Get ids from `tahti library list`.',
    options: JSON_OPTION,
    positionals: 1,
    run: (config, { values, positionals }) =>
      runLibraryShow(config, positionals[0], { json: values.json }),
  },
  {
    path: ['library', 'edit'],
    usage: 'tahti library edit <id> <field flags> [--json]',
    summary: 'Change the metadata of one of your library sounds',
    details: `Calls PATCH /api/me/sound/:id with only the fields you give and prints the
sound as saved. Needs a token with the write scope.
  --title <t>          New title (1-200 characters)
  --description <t>    New description; "" clears it
  --genre <g>          Main genre; "" clears it
  --tags <a,b>         Replaces the tags (comma-separated, at most 20)
  --bpm <n>            40-300, or "none" to clear it
  --key <k>            Musical key, e.g. Am; "" clears it
  --public, --private  Show or hide the sound on your profile
  --downloads on|off   Allow or block downloads (streaming is unaffected)`,
    options: {
      ...JSON_OPTION,
      title: { type: 'string' },
      description: { type: 'string' },
      genre: { type: 'string' },
      tags: { type: 'string' },
      bpm: { type: 'string' },
      key: { type: 'string' },
      public: { type: 'boolean', default: false },
      private: { type: 'boolean', default: false },
      downloads: { type: 'string' },
    },
    positionals: 1,
    run: (config, { values, positionals }) =>
      runLibraryEdit(config, positionals[0], values),
  },
  {
    path: ['library', 'delete'],
    usage: 'tahti library delete <id> --yes',
    summary: 'Delete one of your library sounds',
    details: `Looks the sound up with GET /api/me/sound/:id, then calls DELETE
/api/me/sound/:id. Without --yes it only names the sound and stops. Deleting
removes every version and its place in your rotation, and cannot be undone.
Needs a token with the write scope.
  --yes   Really delete it`,
    options: { yes: { type: 'boolean', default: false } },
    positionals: 1,
    run: (config, { values, positionals }) =>
      runLibraryDelete(config, positionals[0], { yes: values.yes }),
  },
  {
    path: ['library', 'download'],
    usage:
      'tahti library download <id> [--out <dir>] [--force] [--url] [--json]',
    summary: 'Download the original audio file of one of your sounds',
    details: `Calls GET /api/me/sound/:id/download for a signed link (valid for an hour) to
the best file Tahti keeps: the upload as sent, else FLAC, else MP3. The file
is saved under the name the API gives, made safe for the file system.
  --out <dir>   Destination folder (default: current directory)
  --force       Replace a file that already exists
  --url         Print the signed link instead of downloading`,
    options: {
      ...JSON_OPTION,
      out: { type: 'string' },
      force: { type: 'boolean', default: false },
      url: { type: 'boolean', default: false },
    },
    positionals: 1,
    run: (config, { values, positionals }) =>
      runLibraryDownload(config, positionals[0], {
        json: values.json,
        outDir: values.out || '.',
        force: values.force,
        url: values.url,
      }),
  },
  {
    path: ['library', 'processing'],
    usage: 'tahti library processing [--wait] [--timeout <s>] [--json]',
    summary: 'List the sounds Tahti is still processing',
    details: `Calls GET /api/me/sound/processing (up to 50, newest first). Handy after
\`tahti import\`: uploads stay PENDING or PROCESSING for a while.
  --wait          Check every 5 s until nothing is processing
  --timeout <s>   Give up waiting after this many seconds (default: 600);
                  exits with 1 if something is still processing`,
    options: {
      ...JSON_OPTION,
      wait: { type: 'boolean', default: false },
      timeout: { type: 'string' },
    },
    run: (config, { values }) =>
      runLibraryProcessing(config, {
        json: values.json,
        wait: values.wait,
        timeout: values.timeout,
      }),
  },
  {
    path: ['library', 'retry'],
    usage: 'tahti library retry <id> [--json]',
    summary: 'Queue a failed or stalled sound for processing again',
    details: `Calls POST /api/me/sound/:id/retry-processing. Only a sound in ERROR or
stuck in PENDING for over 30 minutes can be retried. Needs the write scope.`,
    options: JSON_OPTION,
    positionals: 1,
    run: (config, { values, positionals }) =>
      runLibraryRetry(config, positionals[0], { json: values.json }),
  },
  {
    path: ['library', 'insights'],
    usage: 'tahti library insights <id> [--period 7d|30d|all] [--json]',
    summary: 'Show downloads, countries and listener patterns for one sound',
    details: `Calls GET /api/me/sound/:id/insights: total downloads/plays, downloads
by country, daily downloads and unique-listener patterns.
  --period <p>   One of: ${INSIGHTS_PERIODS.join(', ')} (default: 30d)`,
    options: { ...JSON_OPTION, period: { type: 'string' } },
    positionals: 1,
    run: (config, { values, positionals }) =>
      runLibraryInsights(config, positionals[0], {
        period: values.period,
        json: values.json,
      }),
  },
  {
    path: ['library', 'share'],
    usage:
      'tahti library share <id> [--user <username>] [--permission read|download] [--expires-days <n>] [--json]',
    summary: 'Create a keyed share link for one of your sounds',
    details: `Calls POST /api/me/sound/:id/share. Prints the share token once and the
/t/:id?key= link. Needs the write scope.
  --user <username>    Only this user may use the link
  --permission <p>     read or download (default: read)
  --expires-days <n>   Expire after 1-365 days (default: never)`,
    options: {
      ...JSON_OPTION,
      user: { type: 'string' },
      permission: { type: 'string' },
      'expires-days': { type: 'string' },
    },
    positionals: 1,
    run: (config, { values, positionals }) =>
      runLibraryShare(config, positionals[0], {
        user: values.user,
        permission: values.permission,
        expiresDays: values['expires-days'],
        json: values.json,
      }),
  },
  {
    path: ['library', 'shares'],
    usage: 'tahti library shares <id> [--json]',
    summary: 'List active share links for one of your sounds',
    details:
      'Calls GET /api/me/sound/:id/shares. The table includes share tokens.',
    options: JSON_OPTION,
    positionals: 1,
    run: (config, { values, positionals }) =>
      runLibraryShares(config, positionals[0], { json: values.json }),
  },
  {
    path: ['library', 'revoke-share'],
    usage: 'tahti library revoke-share <share-id>',
    summary: 'Revoke a keyed share link',
    details: `Calls DELETE /api/me/sound/shares/:shareId. Needs the write scope.`,
    options: {},
    positionals: 1,
    run: (config, { positionals }) =>
      runLibraryRevokeShare(config, positionals[0]),
  },
  {
    path: ['releases', 'list'],
    usage: 'tahti releases list [--page <n>] [--limit <n>] [--json]',
    summary: 'List your releases (albums, EPs, singles)',
    details: `Calls GET /api/me/releases, newest release date first.
  --page <n>    Page number (default: 1)
  --limit <n>   Releases per page, 1-100 (default: 100)`,
    options: {
      ...JSON_OPTION,
      page: { type: 'string' },
      limit: { type: 'string' },
    },
    run: (config, { values }) =>
      runReleasesList(config, {
        json: values.json,
        page: values.page,
        limit: values.limit,
      }),
  },
  {
    path: ['releases', 'show'],
    usage: 'tahti releases show <id> [--json]',
    summary: 'Show one of your releases with its tracklist',
    details: `Calls GET /api/me/releases/:id. Get ids from \`tahti releases list\`.`,
    options: JSON_OPTION,
    positionals: 1,
    run: (config, { values, positionals }) =>
      runReleasesShow(config, positionals[0], { json: values.json }),
  },
  {
    path: ['releases', 'create'],
    usage:
      'tahti releases create <title> [--type <t>] [--date <YYYY-MM-DD>] [--sound <id>...] [--json]',
    summary: 'Create a draft release, optionally with library sounds as tracks',
    details: `Calls POST /api/me/releases. The release starts as a draft; publish it in
Studio once the tracks and artwork are in. Each --sound is looked up with
GET /api/me/sound/:id and becomes a track, in the order given, titled after
the sound. Needs a token with the write scope.
  --type <t>          One of: ${RELEASE_TYPES.map((type) => type.toLowerCase()).join(', ')} (default: single)
  --date <YYYY-MM-DD> Release date (default: today)
  --description <t>   Description
  --genre <g>         Main genre
  --sound <id>        A library sound to add as a track; repeat for more
                      (at most ${MAX_RELEASE_TRACKS})`,
    options: {
      ...JSON_OPTION,
      type: { type: 'string' },
      date: { type: 'string' },
      description: { type: 'string' },
      genre: { type: 'string' },
      sound: { type: 'string', multiple: true },
    },
    positionals: 1,
    run: (config, { values, positionals }) =>
      runReleasesCreate(config, positionals[0], values),
  },
  {
    path: ['releases', 'edit'],
    usage: 'tahti releases edit <id> <field flags> [--json]',
    summary: 'Change, publish or archive one of your releases',
    details: `Calls PATCH /api/me/releases/:id with only the fields you give and prints the
release as saved. Publishing needs at least one track, and tells your
followers when your channel is in Tahti Radio. Needs a token with the write
scope.
  --state <s>            One of: ${RELEASE_STATES.join(', ')}
  --description <t>      New description; "" clears it
  --date <YYYY-MM-DD>    New release date
  --pin, --unpin         Pin or unpin it at the top of your profile Stage
  --footer on|off        Show "Powered by Tahti" on the smart link page
  --link <service>=<url> Set a store link on the smart link page; an empty
                         URL removes it; repeat for more. Services:
                         ${SMART_LINK_SERVICES.join(', ')}`,
    options: {
      ...JSON_OPTION,
      state: { type: 'string' },
      description: { type: 'string' },
      date: { type: 'string' },
      pin: { type: 'boolean', default: false },
      unpin: { type: 'boolean', default: false },
      footer: { type: 'string' },
      link: { type: 'string', multiple: true },
    },
    positionals: 1,
    run: (config, { values, positionals }) =>
      runReleasesEdit(config, positionals[0], values),
  },
  {
    path: ['releases', 'add-tracks'],
    usage: 'tahti releases add-tracks <id> --sound <id>... [--json]',
    summary: 'Add library sounds as tracks to one of your releases',
    details: `Looks up each --sound with GET /api/me/sound/:id and adds it with
POST /api/me/releases/:id/tracks, after the existing tracks and in the order
given, titled after the sound. Prints the release with its new tracklist;
--json prints the added tracks. Needs a token with the write scope.
  --sound <id>     A library sound to add; repeat for more`,
    options: {
      ...JSON_OPTION,
      sound: { type: 'string', multiple: true },
    },
    positionals: 1,
    run: (config, { values, positionals }) =>
      runReleasesAddTracks(config, positionals[0], values),
  },
  {
    path: ['releases', 'analytics'],
    usage: 'tahti releases analytics <id> [--json]',
    summary: 'Show smart-link views and store clicks for a release',
    details: `Calls GET /api/me/releases/:id/analytics: smart-link views, total store
clicks and clicks per store.`,
    options: JSON_OPTION,
    positionals: 1,
    run: (config, { values, positionals }) =>
      runReleasesAnalytics(config, positionals[0], { json: values.json }),
  },
  {
    path: ['releases', 'export'],
    usage: 'tahti releases export <id> [--out <file>] [--json]',
    summary: 'Export a release pack as JSON',
    details: `Calls GET /api/me/releases/:id/export.json. Without --out the JSON is
printed; with --out it is written to that file (parent folders are created).`,
    options: {
      ...JSON_OPTION,
      out: { type: 'string' },
    },
    positionals: 1,
    run: (config, { values, positionals }) =>
      runReleasesExport(config, positionals[0], {
        out: values.out,
        json: values.json,
      }),
  },
  {
    path: ['releases', 'latest'],
    usage: 'tahti releases latest [--type <list>] [--limit <n>] [--json]',
    summary: 'List the newest published releases across Tahti',
    details: `Calls GET /api/releases/latest (public, no token needed). Chronological,
not ranked by listens.
  --type <list>   Comma list of: ${RELEASE_LATEST_TYPES.join(', ')}
  --limit <n>     How many, 1-${MAX_LATEST_RELEASES} (default: 10)`,
    options: {
      ...JSON_OPTION,
      type: { type: 'string' },
      limit: { type: 'string' },
    },
    run: (config, { values }) =>
      runReleasesLatest(config, {
        type: values.type,
        limit: values.limit,
        json: values.json,
      }),
  },
  {
    path: ['discover'],
    usage:
      'tahti discover [latest|new] [--genre <g>] [--content-type <list>] [--limit <n>] [--json]',
    summary: 'Browse newest public tracks or picks you have not heard yet',
    details: `Default (\`latest\`) calls GET /api/discover/latest-tracks (public): newest
public tracks. \`new\` calls GET /api/discover/new-to-you: unheard tracks
matching your follow/listen genres (needs a token).
  --genre <g>           Filter latest tracks by genre
  --content-type <list> Comma list: ${['LIVE', 'TRACK', 'DJ_SET', 'PODCAST', 'REMIX', 'SHOW', 'EPISODE', 'CLIP', 'EMBED'].join(', ')}
  --limit <n>           How many, 1-50`,
    options: {
      ...JSON_OPTION,
      genre: { type: 'string' },
      'content-type': { type: 'string' },
      limit: { type: 'string' },
    },
    positionals: 1,
    run: (config, { values, positionals }) => {
      const mode = (positionals[0] || 'latest').toLowerCase();
      if (mode === 'new') {
        return runDiscoverNew(config, {
          limit: values.limit,
          json: values.json,
        });
      }
      if (mode !== 'latest') {
        throw new CliError('Unknown discover mode. Use latest or new.');
      }
      return runDiscoverLatest(config, {
        genre: values.genre,
        contentType: values['content-type'],
        limit: values.limit,
        json: values.json,
      });
    },
  },
  {
    path: ['charts'],
    usage:
      'tahti charts [--period week|month|half-year|all-time] [--genre <g>] [--content-type <list>] [--loved] [--json]',
    summary: 'Show the most listened or most loved tracks right now',
    details: `Calls GET /api/top-lists (public), or /api/top-lists/loved with --loved.
  --period <p>          week, month, half-year or all-time (default: week)
  --genre <g>           Filter by genre
  --content-type <list> Filter by content type
  --loved               Rank by loves instead of listens`,
    options: {
      ...JSON_OPTION,
      period: { type: 'string' },
      genre: { type: 'string' },
      'content-type': { type: 'string' },
      loved: { type: 'boolean', default: false },
    },
    run: (config, { values }) =>
      runCharts(config, {
        period: values.period,
        genre: values.genre,
        contentType: values['content-type'],
        loved: values.loved,
        json: values.json,
      }),
  },
  {
    path: ['radio', 'now'],
    usage: 'tahti radio now [--json]',
    summary: 'Show what is playing now on Tahti Radio',
    details: 'Calls GET /api/v1/radio (no login needed).',
    options: { json: { type: 'boolean', default: false } },
    positionals: 0,
    run: (config, { values }) => runRadioNow(config, { json: values.json }),
  },
  {
    path: ['radio', 'schedule'],
    usage: 'tahti radio schedule [--json]',
    summary: 'List upcoming Tahti Radio shows',
    details: 'Calls GET /api/v1/radio/slots (no login needed).',
    options: { json: { type: 'boolean', default: false } },
    positionals: 0,
    run: (config, { values }) =>
      runRadioSchedule(config, { json: values.json }),
  },
  {
    path: ['radio', 'stations'],
    usage: 'tahti radio stations [--json]',
    summary: 'List enabled internet radio stations',
    details:
      'Calls GET /api/v1/internet-radio/presets/enabled (no login needed).',
    options: { json: { type: 'boolean', default: false } },
    positionals: 0,
    run: (config, { values }) =>
      runRadioStations(config, { json: values.json }),
  },
  {
    path: ['parties', 'list'],
    usage: 'tahti parties list [--json]',
    summary: 'List upcoming listening parties',
    details: 'Calls GET /api/v1/listening-parties (no login needed).',
    options: { json: { type: 'boolean', default: false } },
    positionals: 0,
    run: (config, { values }) => runPartiesList(config, { json: values.json }),
  },
  {
    path: ['parties', 'remind'],
    usage: 'tahti parties remind <id> [--json]',
    summary: 'Set a reminder for a listening party',
    details: 'Calls POST /api/v1/listening-parties/:id/reminder.',
    options: { json: { type: 'boolean', default: false } },
    positionals: 1,
    run: (config, { values, positionals }) =>
      runPartiesRemind(config, positionals[0], { json: values.json }),
  },
  {
    path: ['search'],
    usage: 'tahti search <query> [--page <n>] [--limit <n>] [--json]',
    summary: 'Search public tracks by title',
    details: `Calls GET /api/v1/search/tracks, newest first. Public: works without
TAHTI_API_TOKEN and never sends it. Words after "search" form one query.
  --page <n>    Page number (default: 1)
  --limit <n>   Tracks per page, 1-${SEARCH_PAGE_SIZE} (default: ${SEARCH_PAGE_SIZE}); --json prints the
                API's page of ${SEARCH_PAGE_SIZE} unchanged`,
    options: {
      ...JSON_OPTION,
      page: { type: 'string' },
      limit: { type: 'string' },
    },
    positionals: Infinity,
    run: (config, { values, positionals }) =>
      runSearch(config, positionals.join(' '), {
        json: values.json,
        page: values.page,
        limit: values.limit,
      }),
  },
  {
    path: ['import', 'soundcloud'],
    usage:
      'tahti import soundcloud [--profile <url>] [--all | --track <id>...] [--limit <n>] [--dry-run] [--wait] [--json]',
    summary:
      'Queue your downloadable SoundCloud tracks for import into your library',
    details: `Lists your connected SoundCloud account's downloadable tracks and queues
selected ones for server-side download (POST /api/me/soundcloud/import, in
batches of 20). With --profile it lists a public SoundCloud profile instead
(uses your SoundCloud connection when present, else the server's app token).
Connect first with \`tahti soundcloud connect\`.
No --all/--track prints the list with ids; importing needs --all or --track.
  --profile <url>  SoundCloud profile URL or handle
  --all            Queue every listed track
  --track <id>     Queue this track id; repeat for more
  --limit <n>      At most 1-${MAX_SOUNDCLOUD_TRACKS} tracks (default: all listed)
  --dry-run        Show what would be queued without sending
  --wait           Wait for the import jobs to finish before returning`,
    options: {
      ...JSON_OPTION,
      profile: { type: 'string' },
      all: { type: 'boolean', default: false },
      track: { type: 'string', multiple: true },
      limit: { type: 'string' },
      'dry-run': { type: 'boolean', default: false },
      wait: { type: 'boolean', default: false },
    },
    run: (config, { values }) =>
      runImportSoundcloud(config, {
        profile: values.profile,
        track: values.track,
        all: values.all,
        limit: values.limit,
        dryRun: values['dry-run'],
        wait: values.wait,
        json: values.json,
      }),
  },
  {
    path: ['import', 'spotify'],
    usage:
      'tahti import spotify [<url>] [--me | --search <q> | --artist <url> | --playlist <url>] --to <collection> [--all | --track <n|uri>...] [--limit <n>] [--dry-run] [--json]',
    summary:
      'Add Spotify tracks to a collection as embed-only sounds (no audio download)',
    details: `Looks up tracks from a Spotify track, artist or playlist URL (or --me,
--search, --artist, --playlist) and adds selected ones to one of your
collections (POST /api/v1/imports/spotify/add). Tracks are embed-only
references: Spotify audio is never downloaded. Needs a token with the write
scope and a collection slug (or id) from \`tahti collections list\`.
No --all/--track prints the list; importing needs --all or --track.
  --to <collection>   Target collection slug or id (required to import)
  --me                Use your linked Spotify artist profile
  --search <q>        Search Spotify tracks
  --artist <url>      A Spotify artist URL or id
  --playlist <url>    A public Spotify playlist URL
  --all               Add the first --limit tracks (default 50)
  --track <n|uri>     Add track number from the list or a spotify:track URI; repeatable
  --limit <n>         Max tracks to show/add, 1-${MAX_SPOTIFY_TRACKS} (default: 50)
  --dry-run           Show what would be added without writing`,
    options: {
      ...JSON_OPTION,
      to: { type: 'string' },
      me: { type: 'boolean', default: false },
      search: { type: 'string' },
      artist: { type: 'string' },
      playlist: { type: 'string' },
      all: { type: 'boolean', default: false },
      track: { type: 'string', multiple: true },
      limit: { type: 'string' },
      'dry-run': { type: 'boolean', default: false },
    },
    positionals: 1,
    run: (config, { values, positionals }) =>
      runImportSpotify(config, positionals[0], {
        to: values.to,
        me: values.me,
        search: values.search,
        artist: values.artist,
        playlist: values.playlist,
        all: values.all,
        track: values.track,
        limit: values.limit,
        dryRun: values['dry-run'],
        json: values.json,
      }),
  },
  {
    path: ['imports', 'jobs'],
    usage:
      'tahti imports jobs [<job-id>] [--source soundcloud|google-drive|hearthis] [--wait] [--json]',
    summary: 'List recent SoundCloud/Google Drive cloud import jobs',
    details: `Calls GET /api/me/cloud-import/jobs, newest first: source, file name,
status, size and any error. With a job id, fetches that one job. --wait
polls until every listed job is DONE or FAILED (10 minute limit).
  --source <s>   Filter by ${CLOUD_IMPORT_SOURCES.map((entry) =>
    entry.toLowerCase().replace(/_/g, '-'),
  ).join(', ')}
  --wait         Wait for queued/downloading jobs to finish`,
    options: {
      ...JSON_OPTION,
      source: { type: 'string' },
      wait: { type: 'boolean', default: false },
    },
    positionals: 1,
    run: (config, { values, positionals }) =>
      runImportsJobs(config, positionals[0], {
        source: values.source,
        wait: values.wait,
        json: values.json,
      }),
  },
  {
    path: ['soundcloud', 'status'],
    usage: 'tahti soundcloud status [--json]',
    summary:
      'Show whether SoundCloud is connected and configured on the server',
    details: `Calls GET /api/me/soundcloud: \`connected\` is whether your account has
a stored SoundCloud token; \`configured\` is whether the server has OAuth set
up so connecting can work.`,
    options: JSON_OPTION,
    run: (config, { values }) =>
      runSoundcloudStatus(config, { json: values.json }),
  },
  {
    path: ['soundcloud', 'connect'],
    usage: 'tahti soundcloud connect [--json]',
    summary: 'Show the browser URL to connect your SoundCloud account',
    details: `SoundCloud OAuth has to be completed in a browser. Checks
GET /api/me/soundcloud, then prints the dashboard import URL (or the API
OAuth start URL when the API is not on an \`api.\` host). Sign in to Tahti in
that browser first.`,
    options: JSON_OPTION,
    run: (config, { values }) =>
      runSoundcloudConnect(config, { json: values.json }),
  },
  {
    path: ['soundcloud', 'disconnect'],
    usage: 'tahti soundcloud disconnect [--json]',
    summary: 'Disconnect your SoundCloud account',
    details: `Calls DELETE /api/me/soundcloud to clear the stored SoundCloud token.
Queued import jobs fail until you reconnect. Needs a token with the write
scope.`,
    options: JSON_OPTION,
    run: (config, { values }) =>
      runSoundcloudDisconnect(config, { json: values.json }),
  },
  {
    path: ['import'],
    usage:
      'tahti import <folder> [--recursive] [--dry-run] [--force] [--ignore-tags] [--json]',
    summary: 'Upload the audio files in a folder to your library',
    details: `Uploads each audio file (mp3, flac, wav, aiff, m4a, aac, ogg, opus) as a new
sound. The title, artist, genre and BPM come from the file's tags (ID3v2 in
MP3, Vorbis comments in FLAC, OGG and Opus, iTunes items in M4A); without a
title tag the file name is used.
Files whose title is already in your library are skipped, so running it again
only sends what is new. Needs a token with the write scope. Exits with 1 when
any file fails.
  --recursive   Include subfolders
  --dry-run     List what would be uploaded without sending anything
  --force       Upload even when the title is already in your library
  --ignore-tags Title every sound after its file name and send no tags`,
    options: {
      ...JSON_OPTION,
      recursive: { type: 'boolean', default: false },
      'dry-run': { type: 'boolean', default: false },
      force: { type: 'boolean', default: false },
      'ignore-tags': { type: 'boolean', default: false },
    },
    positionals: 1,
    run: (config, { values, positionals }) => {
      if (!positionals[0]) {
        throw new CliError(
          'Missing folder.\nRun `tahti import --help` for usage.',
        );
      }
      return runImport(config, positionals[0], {
        json: values.json,
        recursive: values.recursive,
        dryRun: values['dry-run'],
        force: values.force,
        ignoreTags: values['ignore-tags'],
      });
    },
  },
  {
    path: ['sounds', 'upload'],
    usage:
      'tahti sounds upload <file>... [--title <t>] [--genre <g>] [--tag <t>...] [--description <t>] [--ignore-tags] [--json]',
    summary: 'Upload audio files as new sounds in your library',
    details: `Uploads each file the way tahti-web does: POST /api/uploads/prepare for a
storage URL, a PUT of the file, then POST /api/uploads/complete. The title,
artist, genre and BPM come from the file's tags unless given here; without a
title tag the file name is used. Unlike \`tahti import\`, nothing is skipped
because its title is already in your library. Needs a token with the write
scope. Exits with 1 when any file fails.
  --title <t>        Sound title (one file only)
  --genre <g>        Genre for every file
  --tag <t>          A tag; repeat or comma-separate for more (at most 20)
  --description <t>  Description for every file
  --ignore-tags      Do not read the files' own tags`,
    options: {
      ...JSON_OPTION,
      title: { type: 'string' },
      genre: { type: 'string' },
      tag: { type: 'string', multiple: true },
      description: { type: 'string' },
      'ignore-tags': { type: 'boolean', default: false },
    },
    positionals: Infinity,
    run: (config, { values, positionals }) =>
      runSoundsUpload(config, positionals, values),
  },
  {
    path: ['hearthis', 'import-embeds'],
    usage:
      'tahti hearthis import-embeds [--content-type DJ_SET|TRACK|…] [--match <regex>] [--dry-run] [--limit <n>] [--wait <seconds>] [--json]',
    summary:
      'Replace the hearthis.at embeds in your library with original uploads',
    details: `Lists every sound in your library that is still a hearthis.at embed and asks
Tahti to download the original audio from hearthis.at (download_url — WAV/FLAC
when the artist enabled downloads) and attach it, so the sound becomes a real
upload. Same sound id: plays, likes and collections stay. Downloads run on the
server; each sound switches over when its file is in. Long sets keep contentType
DJ_SET after localize.
A track only imports when downloads are enabled for it on hearthis.at; the rest
are listed as "not downloadable" (turn downloads on there, then run again).
Needs a token with the write scope.
Scripting: exits 1 when any row failed, is missing a page URL, or --wait timed
out. Prefer --json for machine-readable rows.
  --content-type  Only DJ_SET, TRACK, EMBED, LIVE, or PODCAST embeds
  --match <re>    Only titles matching this regex (case-insensitive)
  --dry-run       List the embeds without importing anything
  --limit <n>     Only the first n matching embeds
  --wait <sec>    Poll until imports leave processing (0 = do not wait)
Examples:
  tahti hearthis import-embeds --content-type DJ_SET --dry-run --json
  tahti hearthis import-embeds --content-type DJ_SET --wait 3600 --json`,
    options: {
      ...JSON_OPTION,
      'dry-run': { type: 'boolean', default: false },
      limit: { type: 'string' },
      'content-type': { type: 'string' },
      match: { type: 'string' },
      wait: { type: 'string' },
    },
    run: (config, { values }) =>
      runHearthisImportEmbeds(config, {
        dryRun: values['dry-run'],
        json: values.json,
        limit: values.limit ? Number.parseInt(values.limit, 10) : null,
        contentType: values['content-type'] || null,
        match: values.match || null,
        wait: values.wait ? Number.parseInt(values.wait, 10) : 0,
      }),
  },
  {
    path: ['hearthis', 'sync-artwork'],
    usage:
      'tahti hearthis sync-artwork [--user <handle>] [--no-cover-art] [--no-backdrop] [--avatar] [--dry-run] [--json]',
    summary:
      'Import cover art (and profile backdrop) from hearthis.at onto matching library sounds',
    details: `For each of your hearthis.at tracks that already exists in the Tahti library,
rehosts the track cover onto the sound (POST /api/me/sound/:id/banner/from-url).
Also sets the profile backdrop from the hearthis.at background image. Cover art
and backdrop are on by default; pass --no-cover-art or --no-backdrop to skip.
  --user <handle>   hearthis.at handle (default: the one on your Tahti profile)
  --no-cover-art    Skip per-track covers
  --no-backdrop     Skip the profile backdrop
  --avatar          Also set the profile picture from hearthis.at
  --dry-run         Show what would change without writing`,
    options: {
      ...JSON_OPTION,
      user: { type: 'string' },
      'no-cover-art': { type: 'boolean', default: false },
      'no-backdrop': { type: 'boolean', default: false },
      avatar: { type: 'boolean', default: false },
      'dry-run': { type: 'boolean', default: false },
    },
    run: (config, { values }) =>
      runHearthisSyncArtwork(config, {
        json: values.json,
        dryRun: values['dry-run'],
        coverArt: !values['no-cover-art'],
        backdrop: !values['no-backdrop'],
        avatar: values.avatar,
        handle: values.user || null,
      }),
  },
  {
    path: ['hearthis', 'sets'],
    usage: 'tahti hearthis sets [--json]',
    summary: 'List your hearthis.at Sets (playlists / album-like groups)',
    details: `Calls GET /api/v1/imports/hearthis/me-sets. Requires a personal API token and
a hearthis.at handle on your Tahti profile (Settings → Profile). On hearthis.at
a "Set" is usually an album-like grouping but can also be a playlist.
Use \`tahti hearthis set <permalink>\` to inspect tracks in one set.`,
    options: JSON_OPTION,
    run: (config, { values }) => runHearthisSets(config, { json: values.json }),
  },
  {
    path: ['hearthis', 'user-sets'],
    usage:
      'tahti hearthis user-sets <handle> [--match <regex>] [--sort title|tracks] [--json]',
    summary: 'List every Set of any public hearthis.at account',
    details: `Reads hearthis.at's public API page by page, so it lists every Set (the
Tahti \`hearthis sets\` route stops at 20). No token needed.
  --match <regex>   Only Sets whose title matches, case-insensitive (e.g. "^(Yani|Don)")
  --sort <order>    title (A-Z) or tracks (most first); default is hearthis.at's order`,
    options: {
      ...JSON_OPTION,
      match: { type: 'string' },
      sort: { type: 'string' },
    },
    positionals: 1,
    run: (_config, { values, positionals }) =>
      runHearthisUserSets(positionals[0], {
        json: values.json,
        match: values.match || null,
        sort: values.sort || null,
      }),
  },
  {
    path: ['hearthis', 'set'],
    usage: 'tahti hearthis set <permalink-or-url> [--json]',
    summary: 'List tracks in one hearthis.at Set',
    details: `Calls GET /api/v1/imports/hearthis/sets/:permalink/tracks.
Accepts a bare permalink from \`tahti hearthis sets\` or a full
https://hearthis.at/set/<permalink>/ URL. Shows whether each track is
downloadable.`,
    options: JSON_OPTION,
    positionals: 1,
    run: (config, { values, positionals }) =>
      runHearthisSet(config, positionals[0], { json: values.json }),
  },
  {
    path: ['hearthis', 'download-set'],
    usage:
      'tahti hearthis download-set <permalink-or-url>... | --from-user <handle> [--match <regex>] [--out <dir>] [--layout <l>] [--own] [--title <t>] [--year <y>] [--sync] [--flac] [--no-artwork] [--dry-run] [--force] [--json]',
    summary: 'Download a hearthis.at Set into Artist/Album (year)/01 - Track',
    details: `Fetches the Set tracklist, then downloads every track that is
downloadable for the authenticated hearthis.at visitor (public download
flag). Files go under:
  <out>/<Artist>/<Album (year)>/<NN> - <Track>.<ext>
Uses hearthis.at's download_url (original upload — often WAV/FLAC), never
the compressed stream preview. Skips tracks that are not downloadable and
paths that already exist (unless --force).
  --out <dir>     Destination root (default: current directory)
  --layout <l>    discography (default): <Artist>/<Album (year)>/<NN> - <Track>
                  album: <Artist> - <Album> (year)/<NN> - <Track>, where the
                    Set title "Artist - Album - notes (year)" gives artist,
                    album and year, and "Album - NN - " is dropped from titles
                  set: <Set title>/<Artist> - <Track>, for DJ sets and mixes
  --own           Only tracks uploaded by the Set's owner; numbering skips the rest
  --title <t>     Use this Set title when the API does not return one
  --from-user <h> Download every Set of a hearthis.at account (with --match to pick)
  --match <regex> With --from-user: only Sets whose title matches
  --year <y>      Album folder year when the Set title has none
  --sync          Update the folder like rsync: re-download files whose size
                  differs from hearthis.at, delete audio files that are no
                  longer in the Set (and leftover .partial files)
  --flac          Convert WAV/AIFF downloads to FLAC with ffmpeg (keeps tags);
                  --sync then treats the .flac as that track's file
  --resync <dir>  Sync every folder under <dir> again from its .hearthis-set.json
                  (written after each download: Set, layout and options)
  --exclude <re>  Skip tracks whose title matches (kept on disk with --sync)
  --tracks <list> Only these positions, e.g. 1,3-5 (others kept on disk with --sync)
  --cover-name <n> Cover file name without extension (default: cover; e.g. folder)
  --no-artwork    Skip the Set cover (saved as cover.jpg in each folder)
  --dry-run       List paths without downloading
  --force         Re-download even when the file already exists`,
    options: {
      ...JSON_OPTION,
      out: { type: 'string' },
      layout: { type: 'string' },
      own: { type: 'boolean', default: false },
      'from-user': { type: 'string' },
      resync: { type: 'string' },
      exclude: { type: 'string' },
      tracks: { type: 'string' },
      'cover-name': { type: 'string' },
      match: { type: 'string' },
      title: { type: 'string' },
      sync: { type: 'boolean', default: false },
      'no-artwork': { type: 'boolean', default: false },
      flac: { type: 'boolean', default: false },
      year: { type: 'string' },
      'dry-run': { type: 'boolean', default: false },
      force: { type: 'boolean', default: false },
    },
    positionals: Infinity,
    run: async (config, { values, positionals }) => {
      if (positionals.length > 1 && values.title) {
        throw new CliError(
          '--title names one Set; pass a single permalink with it.',
        );
      }
      const options = {
        json: values.json,
        outDir: values.out || '.',
        layout: values.layout || 'discography',
        ownOnly: values.own,
        title: values.title || null,
        sync: values.sync,
        artwork: !values['no-artwork'],
        flac: values.flac,
        yearOverride: values.year ? Number(values.year) : null,
        exclude: values.exclude || null,
        tracks: values.tracks || null,
        coverName: values['cover-name'] || 'cover',
        dryRun: values['dry-run'],
        force: values.force,
      };
      const results = [];
      if (values.resync) {
        if (positionals.length > 0 || values['from-user']) {
          throw new CliError(
            '--resync works on its own folder; drop the permalinks.',
          );
        }
        const manifests = await findSetManifests(values.resync);
        if (manifests.length === 0) {
          throw new CliError(
            `No ${'.hearthis-set.json'} found under ${values.resync}.`,
          );
        }
        const seen = new Set();
        for (const { folder, manifest } of manifests) {
          if (seen.has(manifest.permalink)) {
            continue;
          }
          seen.add(manifest.permalink);
          results.push(
            await runHearthisDownloadSet(config, manifest.permalink, {
              ...options,
              outDir: resolvePath(folder, manifest.out ?? '.'),
              layout: manifest.layout ?? 'discography',
              ownOnly: Boolean(manifest.ownOnly),
              flac: Boolean(manifest.flac),
              coverName: manifest.coverName ?? 'cover',
              title: manifest.title ?? null,
              sync: true,
            }),
          );
        }
      } else if (values['from-user']) {
        if (positionals.length > 0) {
          throw new CliError('Pass Set permalinks or --from-user, not both.');
        }
        const { sets } = await fetchHearthisUserSets(values['from-user']);
        const chosen = filterSetsByTitle(sets, values.match || null);
        if (chosen.length === 0) {
          throw new CliError('No Sets match.');
        }
        for (const set of chosen) {
          results.push(
            await runHearthisDownloadSet(config, set.permalink, {
              ...options,
              title: values.title || set.title,
            }),
          );
        }
      } else {
        for (const permalink of positionals.length
          ? positionals
          : [undefined]) {
          results.push(
            await runHearthisDownloadSet(config, permalink, options),
          );
        }
      }
      const failedSets = results.filter((result) => result.exitCode !== 0);
      const summary =
        results.length > 1 && !values.json
          ? `\n\n${results.length} Sets done${failedSets.length ? `, ${failedSets.length} with failures` : ''}.`
          : '';
      return {
        output: results.map((result) => result.output).join('\n\n') + summary,
        exitCode: Math.max(0, ...results.map((result) => result.exitCode)),
      };
    },
  },
  {
    path: ['hearthis', 'release'],
    usage:
      'tahti hearthis release <set-or-track-url> [--out <dir>] [--ledger <path>] [--title <t>] [--type <t>] [--date <YYYY-MM-DD>] [--tracks <list>] [--flac] [--no-cover-art] [--force-new] [--dry-run] [--json]',
    summary: 'Re-make a hearthis.at Set or track as a draft Tahti release',
    details: `Reads the Set (GET /api/v1/imports/hearthis/sets/:permalink/tracks) or the
single track (hearthis.at's public API), downloads the original audio of the
tracks uploaded by the Set's owner into <out> like \`hearthis download-set
--own\`, uploads each file as a sound in Set order, then creates a draft
release from those sounds (POST /api/me/releases), sets the Set cover
(POST /api/me/releases/:id/artwork/from-url) and prints the release URL.
Each sound also gets its track cover by default (POST …/banner/from-url);
pass --no-cover-art to skip that. Title, description, release date (earliest
track date), genre and track order come from hearthis.at; each sound gets the
track's genre, tags, BPM and description. A single track becomes a one-track
single. The new tracks play the uploaded audio; no hearthis.at embed is created.
A track already uploaded by an earlier release or collection run (the upload
ledger) or already in your library (exported to hearthis.at as that track, or
an upload with the same title and length within 2 s) is reused, not uploaded
again. Stops before uploading when you already have a release with the same
title, or when a chosen track that has to be uploaded is not downloadable.
The release id is kept in <out>/.tahti-release-<permalink>.json: a rerun
reports the release instead of creating it twice.
  --out <dir>          Download folder and state file location (default: .)
  --ledger <path>      Upload ledger, hearthis.at track id → Tahti sound id
                       (default: <out>/.tahti-hearthis-sounds.json)
  --title <t>          Release title (default: the Set title)
  --type <t>           One of: ${RELEASE_TYPES.map((type) => type.toLowerCase()).join(', ')} (default: single for 1 track,
                       ep for 2-6, album for more)
  --date <YYYY-MM-DD>  Release date
  --tracks <list>      Only these positions among the owner's tracks, e.g. 1,3-5
  --flac               Convert WAV/AIFF downloads to FLAC with ffmpeg first
  --no-cover-art       Skip rehosting each track's cover onto the sound
  --force-new          Create the release even when one has the same title
  --dry-run            Show the release and tracks without downloading,
                       uploading or creating anything
TAHTI_WEB_URL sets the web address in the printed URL when the API is not
on an api.<host> address.`,
    options: {
      ...JSON_OPTION,
      out: { type: 'string' },
      ledger: { type: 'string' },
      title: { type: 'string' },
      type: { type: 'string' },
      date: { type: 'string' },
      tracks: { type: 'string' },
      flac: { type: 'boolean', default: false },
      'no-cover-art': { type: 'boolean', default: false },
      'force-new': { type: 'boolean', default: false },
      'dry-run': { type: 'boolean', default: false },
    },
    positionals: 1,
    run: (config, { values, positionals }) =>
      runHearthisRelease(config, positionals[0], {
        json: values.json,
        outDir: values.out || '.',
        ledgerPath: values.ledger || null,
        title: values.title || null,
        type: values.type || null,
        date: values.date || null,
        tracks: values.tracks || null,
        flac: values.flac,
        coverArt: !values['no-cover-art'],
        forceNew: values['force-new'],
        dryRun: values['dry-run'],
      }),
  },
  {
    path: ['hearthis', 'collection'],
    usage:
      'tahti hearthis collection <set-url-or-permalink> [--out <dir>] [--ledger <path>] [--name <t>] [--slug <s>] [--type <t>] [--private | --visibility <v>] [--tracks <list>] [--flac] [--no-cover-art] [--wait <seconds>] [--strict] [--dry-run] [--json]',
    summary:
      'Re-make a hearthis.at Set as a Tahti collection, uploading each track once',
    details: `Reads the Set, reuses a Tahti sound for every track that already has one
(the upload ledger first, then your library: a sound exported to hearthis.at as
that track, or an upload with the same title and length within 2 s), downloads
and uploads the rest like \`hearthis release\`, creates the collection
(POST /api/me/collections, cover from the Set artwork via
POST /api/me/collections/:slug/cover/from-url) and adds the sounds in Set
order. Each sound also gets its track cover by default; pass --no-cover-art
to skip. Only tracks uploaded by the Set's owner are included. A track that is
not downloadable, or fails to download or upload, is skipped and listed;
the run exits with 1 so you notice. The collection slug is kept in
<out>/.tahti-collection-<permalink>.json: a rerun never creates a second
collection and only adds what is missing. Without a state file, an existing
collection with the same name stops the run (fill it with --slug).
  --out <dir>          Download folder and state file location (default: .)
  --ledger <path>      Upload ledger (default: <out>/.tahti-hearthis-sounds.json)
  --name <t>           Collection name (default: the Set title)
  --slug <s>           Fill your collection with this slug, or create it with
                       this slug
  --type <t>           One of: ${COLLECTION_TYPES.map((type) => type.toLowerCase().replace(/_/g, '-')).join(', ')} (default: the API's, custom)
  --private            Create it as a draft only you can see
  --visibility <v>     public, unlisted or draft (default: public)
  --tracks <list>      Only these positions among the owner's tracks, e.g. 1,3-5
  --flac               Convert WAV/AIFF downloads to FLAC with ffmpeg first
  --no-cover-art       Skip rehosting each track's cover onto the sound
  --wait <seconds>     How long to wait for new uploads to finish processing
                       before adding them (default: ${DEFAULT_PROCESSING_WAIT_SEC}; 0 adds right away,
                       tracks still processing are added on the next run)
  --strict             Stop instead of skipping when a track is not
                       downloadable or fails to download or upload
  --dry-run            Show what would be uploaded, reused, created and added
                       without changing anything`,
    options: {
      ...JSON_OPTION,
      out: { type: 'string' },
      ledger: { type: 'string' },
      name: { type: 'string' },
      slug: { type: 'string' },
      type: { type: 'string' },
      private: { type: 'boolean', default: false },
      visibility: { type: 'string' },
      tracks: { type: 'string' },
      flac: { type: 'boolean', default: false },
      'no-cover-art': { type: 'boolean', default: false },
      wait: { type: 'string' },
      strict: { type: 'boolean', default: false },
      'dry-run': { type: 'boolean', default: false },
    },
    positionals: 1,
    run: (config, { values, positionals }) =>
      runHearthisCollection(config, positionals[0], {
        json: values.json,
        outDir: values.out || '.',
        ledgerPath: values.ledger || null,
        name: values.name || null,
        slug: values.slug || null,
        type: values.type || null,
        private: values.private,
        visibility: values.visibility || null,
        tracks: values.tracks || null,
        flac: values.flac,
        coverArt: !values['no-cover-art'],
        wait: values.wait,
        strict: values.strict,
        dryRun: values['dry-run'],
      }),
  },
  {
    path: ['hearthis', 'import-sets'],
    usage:
      'tahti hearthis import-sets --from-user <handle> [--out <dir>] [--match <regex>] [--no-cover-art] [--skip-embeds] [--wait <seconds>] [--retries <n>] [--rounds <n>] [--force] [--dry-run] [--json]',
    summary:
      'Import every hearthis.at Set of an account as Tahti collections (local audio + cover art)',
    details: `One-liner for a full discography import. Lists every Set on hearthis.at for
--from-user, downloads downloadable tracks into a shared ledger under --out,
creates one Tahti collection per Set (title, description, cover), rehosts each
track's cover, and adds the sounds in Set order. Smaller Sets run first.
Resumable: finished Sets are recorded in <out>/.tahti-hearthis-import-sets.json
and skipped on the next run unless --force. Incomplete Sets (still processing)
are retried in-process and on the next run. Embed conflicts without a stored
page URL are localized using the Set track URL.
  --from-user <h>   hearthis.at handle (required), e.g. yaniho
  --out <dir>       Download + ledger + state folder (default: .)
  --match <regex>   Only Sets whose title matches (case-insensitive)
  --no-cover-art    Skip rehosting each track's cover onto the sound
  --skip-embeds     Do not convert existing hearthis.at embeds first
  --wait <seconds>  Processing wait per Set (default: ${DEFAULT_PROCESSING_WAIT_SEC})
  --retries <n>     Per-Set retries while tracks are still processing (default: 3)
  --rounds <n>      Full queue passes for remaining pending Sets (default: 2)
  --force           Re-import Sets already marked done in the state file
  --dry-run         Show the queue without downloading or writing`,
    options: {
      ...JSON_OPTION,
      'from-user': { type: 'string' },
      out: { type: 'string' },
      match: { type: 'string' },
      'no-cover-art': { type: 'boolean', default: false },
      'skip-embeds': { type: 'boolean', default: false },
      wait: { type: 'string' },
      retries: { type: 'string' },
      rounds: { type: 'string' },
      force: { type: 'boolean', default: false },
      'dry-run': { type: 'boolean', default: false },
    },
    run: (config, { values }) =>
      runHearthisImportSets(config, {
        fromUser: values['from-user'] || null,
        outDir: values.out || '.',
        match: values.match || null,
        coverArt: !values['no-cover-art'],
        convertEmbeds: !values['skip-embeds'],
        wait: values.wait
          ? Number.parseInt(values.wait, 10)
          : DEFAULT_PROCESSING_WAIT_SEC,
        retries: values.retries ? Number.parseInt(values.retries, 10) : 3,
        rounds: values.rounds ? Number.parseInt(values.rounds, 10) : 2,
        force: values.force,
        dryRun: values['dry-run'],
        json: values.json,
      }),
  },
  {
    path: ['notifications', 'list'],
    usage: 'tahti notifications list [--limit <n>] [--unread] [--json]',
    summary: 'List your notifications, newest first',
    details: `Calls GET /api/me/notifications. Unread rows are marked with * and the\nunread total is printed under the table.
  --limit <n>   How many to fetch, 1-50 (default: 30)
  --unread      Show only the unread ones from what was fetched`,
    options: {
      ...JSON_OPTION,
      limit: { type: 'string' },
      unread: { type: 'boolean', default: false },
    },
    run: (config, { values }) =>
      runNotificationsList(config, {
        json: values.json,
        limit: values.limit,
        unread: values.unread,
      }),
  },
  {
    path: ['notifications', 'read'],
    usage: 'tahti notifications read <id> | --all',
    summary: 'Mark a notification, or all of them, read',
    details: `Calls PATCH /api/me/notifications/:id/read, or POST
/api/me/notifications/read-all with --all. --all leaves sticky notices
(announcements you must acknowledge) unread; mark those by id. Needs a
token with the write scope. Get ids from \`tahti notifications list\`.
  --all         Mark every non-sticky notification read`,
    options: { all: { type: 'boolean', default: false } },
    positionals: 1,
    run: (config, { values, positionals }) =>
      runNotificationsRead(config, positionals[0], { all: values.all }),
  },
  {
    path: ['notifications', 'prefs'],
    usage:
      'tahti notifications prefs [--money-email on|off] [--money-inapp on|off] [--listener-email on|off] [--weekly-recap on|off] [--studio-jobs on|off] [--json]',
    summary: 'Show or change your notification preferences',
    details: `Calls GET /api/me/notification-preferences, or PATCH when you pass any
on/off flag. With no flags it shows the current settings.
  --money-email on|off      Email about money moves (sales, payouts)
  --money-inapp on|off      In-app money move notifications
  --listener-email on|off   Email about listener activity
  --weekly-recap on|off     Weekly recap email
  --studio-jobs on|off      In-app studio job notifications`,
    options: {
      ...JSON_OPTION,
      'money-email': { type: 'string' },
      'money-inapp': { type: 'string' },
      'listener-email': { type: 'string' },
      'weekly-recap': { type: 'string' },
      'studio-jobs': { type: 'string' },
    },
    run: (config, { values }) =>
      runNotificationsPrefs(config, {
        moneyEmail: values['money-email'],
        moneyInapp: values['money-inapp'],
        listenerEmail: values['listener-email'],
        weeklyRecap: values['weekly-recap'],
        studioJobs: values['studio-jobs'],
        json: values.json,
      }),
  },
  {
    path: ['notifications', 'unread'],
    usage: 'tahti notifications unread [--json]',
    summary: 'Count your unread notifications in total and per kind',
    details:
      'Calls GET /api/me/notifications/unread-counts: social, music, money, governance and other.',
    options: JSON_OPTION,
    run: (config, { values }) =>
      runNotificationsUnread(config, { json: values.json }),
  },
  {
    path: ['stats'],
    usage: 'tahti stats [--range <days>] [--json]',
    summary: 'Show your plays, downloads, followers and top tracks',
    details: `Calls GET /api/me/stats/summary and GET /api/me/stats/top-tracks (the ten
most played tracks). The counters are today and all time; --range sets the
window for the top tracks.
  --range <days>   One of: ${STATS_RANGES.join(', ')} (default: all)
--json prints { summary, topTracks } as the API sent them.`,
    options: { ...JSON_OPTION, range: { type: 'string' } },
    run: (config, { values }) =>
      runStats(config, { json: values.json, range: values.range }),
  },
  {
    path: ['purchases'],
    usage: 'tahti purchases [--json]',
    summary: 'List the music you have bought on Tahti',
    details: `Calls GET /api/me/purchases: paid purchases, newest first, with the artist,
the tier, the amount in euros and the tracks it unlocked.`,
    options: JSON_OPTION,
    run: (config, { values }) => runPurchases(config, { json: values.json }),
  },
  {
    path: ['blocks', 'list'],
    usage: 'tahti blocks list [--json]',
    summary: 'List the accounts you have blocked',
    details: 'Calls GET /api/me/blocks, newest first (up to 500).',
    options: JSON_OPTION,
    run: (config, { values }) => runBlocksList(config, { json: values.json }),
  },
  {
    path: ['blocks', 'add'],
    usage: 'tahti blocks add <username>',
    summary: 'Block an account',
    details: `Calls POST /api/me/blocks. A blocked account cannot message you, mention
you or comment on your tracks, and the follows, loves, reposts and
collection subscriptions between you are removed. Blocking twice is fine.
Needs a token with the write scope.`,
    options: {},
    positionals: 1,
    run: (config, { positionals }) => runBlocksAdd(config, positionals[0]),
  },
  {
    path: ['blocks', 'remove'],
    usage: 'tahti blocks remove <username>',
    summary: 'Unblock an account',
    details: `Calls DELETE /api/me/blocks/:username. What the block removed (follows,
loves, reposts, subscriptions) does not come back. Needs a token with the
write scope.`,
    options: {},
    positionals: 1,
    run: (config, { positionals }) => runBlocksRemove(config, positionals[0]),
  },
  {
    path: ['discussions', 'list'],
    usage: 'tahti discussions list [--json]',
    summary: 'List the discussion topics the board opened for members',
    details: `Calls GET /api/v1/governance/discussions: pinned topics first, then by
latest activity, with reply counts, new replies since you last opened a
topic you follow, and whether it is pinned, closed, followed or muted.
Members only.`,
    options: JSON_OPTION,
    run: (config, { values }) =>
      runDiscussionsList(config, { json: values.json }),
  },
  {
    path: ['discussions', 'show'],
    usage: 'tahti discussions show <id> [--before <reply#>] [--json]',
    summary: 'Read a discussion topic and its replies',
    details: `Calls GET /api/v1/governance/discussions/:id: the topic text and its latest
replies, oldest first. Opening a topic you follow marks its replies read.
  --before <reply#>   The page of replies before that one
                      (GET .../:id/posts?before=); long threads print the
                      command to run`,
    options: { ...JSON_OPTION, before: { type: 'string' } },
    positionals: 1,
    run: (config, { positionals, values }) =>
      runDiscussionsShow(config, positionals[0], {
        json: values.json,
        before: values.before,
      }),
  },
  {
    path: ['discussions', 'reply'],
    usage: 'tahti discussions reply <id> <text...>',
    summary: 'Reply to a discussion topic',
    details: `Calls POST /api/v1/governance/discussions/:id/posts with the words after the
id as one reply (up to 5000 characters). Replying follows the topic. A
closed topic takes no replies. Quote the text if it contains shell
characters. Needs a token with the write scope.`,
    options: {},
    positionals: Infinity,
    run: (config, { positionals }) =>
      runDiscussionsReply(config, positionals[0], positionals.slice(1)),
  },
  {
    path: ['discussions', 'edit'],
    usage: 'tahti discussions edit <id> <reply#> <text...>',
    summary: 'Fix one of your own replies',
    details: `Calls PATCH /api/v1/governance/discussions/:id/posts/:postId with the words
after the reply number (shown as #123 by \`tahti discussions show\`). Only your
own replies, while the topic is open; the reply is marked edited. Needs a
token with the write scope.`,
    options: {},
    positionals: Infinity,
    run: (config, { positionals }) =>
      runDiscussionsEdit(
        config,
        positionals[0],
        positionals[1],
        positionals.slice(2),
      ),
  },
  {
    path: ['discussions', 'read-all'],
    usage: 'tahti discussions read-all',
    summary: 'Mark every discussion you follow as read',
    details: `Calls POST /api/v1/governance/discussions/read-all, so the NEW column of
\`tahti discussions list\` goes back to empty. Needs a token with the write
scope.`,
    options: {},
    run: (config) => runDiscussionsReadAll(config),
  },
  {
    path: ['discussions', 'follow'],
    usage: 'tahti discussions follow <id>',
    summary: 'Follow a discussion topic without replying',
    details: `Calls PUT /api/v1/governance/discussions/:id/follow. New replies notify you.
Needs a token with the write scope.`,
    options: {},
    positionals: 1,
    run: (config, { positionals }) =>
      runDiscussionsFollow(config, positionals[0], true),
  },
  {
    path: ['discussions', 'unfollow'],
    usage: 'tahti discussions unfollow <id>',
    summary: 'Stop following a discussion topic',
    details: `Calls PUT /api/v1/governance/discussions/:id/follow. Replying again follows
it again. Needs a token with the write scope.`,
    options: {},
    positionals: 1,
    run: (config, { positionals }) =>
      runDiscussionsFollow(config, positionals[0], false),
  },
  {
    path: ['discussions', 'mute'],
    usage: 'tahti discussions mute <id>',
    summary: 'Keep following a topic without notifications',
    details: `Calls PUT /api/v1/governance/discussions/:id/mute. Needs a token with the
write scope.`,
    options: {},
    positionals: 1,
    run: (config, { positionals }) =>
      runDiscussionsMute(config, positionals[0], true),
  },
  {
    path: ['discussions', 'unmute'],
    usage: 'tahti discussions unmute <id>',
    summary: 'Get notified of new replies again',
    details: `Calls PUT /api/v1/governance/discussions/:id/mute. Needs a token with the
write scope.`,
    options: {},
    positionals: 1,
    run: (config, { positionals }) =>
      runDiscussionsMute(config, positionals[0], false),
  },
  {
    path: ['mentions'],
    usage: 'tahti mentions [--limit <n>] [--json]',
    summary: 'List where other artists have @mentioned you',
    details: `Calls GET /api/me/mentions, newest first: who, in what (bio, announcement,
release, newsletter, tracklist, chat) and where.
  --limit <n>   How many, 1-${MAX_MENTIONS_LIMIT} (default: 20)`,
    options: { ...JSON_OPTION, limit: { type: 'string' } },
    run: (config, { values }) =>
      runMentions(config, { json: values.json, limit: values.limit }),
  },
  {
    path: ['messages', 'list'],
    usage: 'tahti messages list [--json]',
    summary: 'List your direct-message conversations',
    details: `Calls GET /api/me/messages/conversations: who, unread count, last update
and the start of the last message, plus the unread total. Listing does not
mark anything read.`,
    options: JSON_OPTION,
    run: (config, { values }) => runMessagesList(config, { json: values.json }),
  },
  {
    path: ['messages', 'show'],
    usage:
      'tahti messages show <conversation-id> [--before <id>] [--limit <n>] [--json]',
    summary: 'Read one direct-message conversation',
    details: `Calls GET /api/me/messages/conversations/:id, oldest message first.
Reading the newest page marks the conversation read.
  --before <id>   Messages older than this message id or ISO date-time
  --limit <n>     Messages per page, 1-${MAX_MESSAGE_LIMIT}`,
    options: {
      ...JSON_OPTION,
      before: { type: 'string' },
      limit: { type: 'string' },
    },
    positionals: 1,
    run: (config, { values, positionals }) =>
      runMessagesShow(config, positionals[0], {
        before: values.before,
        limit: values.limit,
        json: values.json,
      }),
  },
  {
    path: ['messages', 'send'],
    usage: 'tahti messages send <username> <message...>',
    summary: 'Send a direct message',
    details: `Finds or starts your conversation with <username> (POST
/api/me/messages/conversations), then sends the words after it as one
message (up to 2000 characters). Quote the message if it contains shell
characters. Needs a token with the write scope.`,
    options: {},
    positionals: Infinity,
    run: (config, { positionals }) =>
      runMessagesSend(config, positionals[0], positionals.slice(1)),
  },
  {
    path: ['comments', 'list'],
    usage: 'tahti comments list <track|channel|event> <id> [--json]',
    summary: 'List comments on a track, channel or event',
    details: `Calls GET /api/comments/{track|channel|event}/:id. For channels, <id> is
the channel slug. Public; no token needed.`,
    options: JSON_OPTION,
    positionals: 2,
    run: (config, { values, positionals }) =>
      runCommentsList(config, positionals[0], positionals[1], {
        json: values.json,
      }),
  },
  {
    path: ['comments', 'add'],
    usage:
      'tahti comments add <track|channel|event> <id> <message...> [--reply <comment-id>] [--question] [--json]',
    summary: 'Post a comment or reply on a track, channel or event',
    details: `Calls POST /api/comments/{track|channel|event}/:id. Needs the write scope.
  --reply <id>   Reply under this top-level comment
  --question     Mark the comment as a question for the artist`,
    options: {
      ...JSON_OPTION,
      reply: { type: 'string' },
      question: { type: 'boolean', default: false },
    },
    positionals: Infinity,
    run: (config, { values, positionals }) =>
      runCommentsAdd(
        config,
        positionals[0],
        positionals[1],
        positionals.slice(2),
        {
          reply: values.reply,
          question: values.question,
          json: values.json,
        },
      ),
  },
  {
    path: ['comments', 'delete'],
    usage: 'tahti comments delete <comment-id>',
    summary: 'Delete a comment you wrote or own',
    details: `Calls DELETE /api/comments/:id. Needs the write scope.`,
    options: {},
    positionals: 1,
    run: (config, { positionals }) => runCommentsDelete(config, positionals[0]),
  },
  {
    path: ['comments', 'inbox'],
    usage:
      'tahti comments inbox [--filter all|questions|unanswered] [--limit <n>] [--seen] [--json]',
    summary: 'Read the artist comments/questions inbox',
    details: `Calls GET /api/me/comments/inbox: comments on your tracks, channel and
events, unanswered questions first. \`--seen\` marks the inbox read instead.
  --filter <f>   all, questions or unanswered (default: all)
  --limit <n>    How many, 1-100 (default: 50)
  --seen         Mark everything seen (POST /api/me/comments/inbox/seen)`,
    options: {
      ...JSON_OPTION,
      filter: { type: 'string' },
      limit: { type: 'string' },
      seen: { type: 'boolean', default: false },
    },
    run: (config, { values }) =>
      runCommentsInbox(config, {
        filter: values.filter,
        limit: values.limit,
        seen: values.seen,
        json: values.json,
      }),
  },
  {
    path: ['feed'],
    usage: 'tahti feed [--limit <n>] [--json]',
    summary: 'Show recent posts, tracks and releases from artists you follow',
    details: `Calls GET /api/me/feed, newest first: the date, the artist, what it is
(post, track, or the release type) and its title or the start of the post.
  --limit <n>   Show only the first n items`,
    options: { ...JSON_OPTION, limit: { type: 'string' } },
    run: (config, { values }) =>
      runFeed(config, { json: values.json, limit: values.limit }),
  },
  {
    path: ['follow'],
    usage: 'tahti follow <username>',
    summary: 'Follow an artist',
    details: `Calls POST /api/v1/artists/:username/follow and prints the follower count.
Needs a token with the write scope.`,
    options: {},
    positionals: 1,
    run: (config, { positionals }) =>
      runFollow(config, positionals[0], { follow: true }),
  },
  {
    path: ['unfollow'],
    usage: 'tahti unfollow <username>',
    summary: 'Stop following an artist',
    details: `Calls DELETE /api/v1/artists/:username/follow. Needs a token with the
write scope.`,
    options: {},
    positionals: 1,
    run: (config, { positionals }) =>
      runFollow(config, positionals[0], { follow: false }),
  },
  {
    path: ['following'],
    usage: 'tahti following [<username>] [--offset <n>] [--json]',
    summary: 'List the artists an account follows',
    details: `Calls GET /api/v1/artists/:username/following. Without a username, lists
your own follows. The artist may have hidden the list, which shows as empty.
  --offset <n>   Skip the first n accounts (30 per page)`,
    options: {
      ...JSON_OPTION,
      offset: { type: 'string' },
    },
    positionals: 1,
    run: (config, { values, positionals }) =>
      runFollowing(config, {
        username: positionals[0],
        offset: values.offset,
        json: values.json,
      }),
  },
  {
    path: ['followers'],
    usage: 'tahti followers [<username>] [--offset <n>] [--json]',
    summary: 'List the followers of an account',
    details: `Calls GET /api/v1/artists/:username/followers. Without a username, lists
the followers of your own account. An artist may hide the list, which shows
as empty.
  --offset <n>   Skip the first n accounts (30 per page)`,
    options: {
      ...JSON_OPTION,
      offset: { type: 'string' },
    },
    positionals: 1,
    run: (config, { values, positionals }) =>
      runFollowers(config, {
        username: positionals[0],
        offset: values.offset,
        json: values.json,
      }),
  },
  {
    path: ['like'],
    usage: 'tahti like <channel> <track-id>',
    summary: 'Love a track',
    details: `Calls POST /api/v1/c/:channel/sounds/:id/like and prints the new public
count. The track id is the one \`tahti likes\` and track links show. Needs a
token with the write scope.`,
    options: {},
    positionals: 2,
    run: (config, { positionals }) =>
      runSetLiked(config, positionals[0], positionals[1], true),
  },
  {
    path: ['unlike'],
    usage: 'tahti unlike <channel> <track-id>',
    summary: 'Stop loving a track',
    details: `Calls DELETE /api/v1/c/:channel/sounds/:id/like. Needs a token with the
write scope.`,
    options: {},
    positionals: 2,
    run: (config, { positionals }) =>
      runSetLiked(config, positionals[0], positionals[1], false),
  },
  {
    path: ['likes'],
    usage: 'tahti likes [--limit <n>] [--json]',
    summary: 'List the tracks you have loved',
    details: `Calls GET /api/me/likes, newest first: when you loved it, the artist, the
title and the track id. Only tracks that are still public (or your own) are
listed. The table leaves out the signed playback links; --json has them.
  --limit <n>   How many, 1-${MAX_LIKES_LIMIT} (default: 50)`,
    options: { ...JSON_OPTION, limit: { type: 'string' } },
    run: (config, { values }) =>
      runLikes(config, { json: values.json, limit: values.limit }),
  },
  {
    path: ['listening'],
    usage: 'tahti listening [--range 7|30|all] [--json]',
    summary:
      'Show your listening minutes and top artists/tracks across devices',
    details: `Calls GET /api/me/listening: total minutes, listens, and the top artists
and tracks by time across all your devices. Sourced from player heartbeats.
  --range <r>   One of: 7, 30, all (default: 30)`,
    options: { ...JSON_OPTION, range: { type: 'string' } },
    run: (config, { values }) =>
      runListening(config, { range: values.range, json: values.json }),
  },
  {
    path: ['stash', 'list'],
    usage: 'tahti stash list [--page <n>] [--limit <n>] [--json]',
    summary: 'List the files in your private stash (stems, masters)',
    details: `Calls GET /api/me/stash, newest first: id, file name, size, audio format and
how many shares each file has. The table never shows share links; --json
prints the API response, share tokens included.
  --page <n>    Page number (default: 1)
  --limit <n>   Files per page, 1-${MAX_STASH_LIMIT} (default: ${MAX_STASH_LIMIT})`,
    options: {
      ...JSON_OPTION,
      page: { type: 'string' },
      limit: { type: 'string' },
    },
    run: (config, { values }) =>
      runStashList(config, {
        json: values.json,
        page: values.page,
        limit: values.limit,
      }),
  },
  {
    path: ['stash', 'download'],
    usage: 'tahti stash download <id> [--out <dir>] [--force] [--url] [--json]',
    summary: 'Download a file from your private stash',
    details: `Calls GET /api/me/stash/:id/download for a short-lived link and saves the
file (stems, masters and other stash files) in --out.
  --out <dir>    Where to save (default: current directory)
  --force        Replace an existing file
  --url          Print the signed download link instead of saving`,
    options: {
      ...JSON_OPTION,
      out: { type: 'string' },
      force: { type: 'boolean', default: false },
      url: { type: 'boolean', default: false },
    },
    positionals: 1,
    run: (config, { values, positionals }) =>
      runStashDownload(config, positionals[0], {
        outDir: values.out,
        force: values.force,
        url: values.url,
        json: values.json,
      }),
  },
  {
    path: ['stash', 'share'],
    usage:
      'tahti stash share <id> [--user <username>] [--permission read|download] [--expires-days <n>] [--json]',
    summary: 'Create a share link for a stash file',
    details: `Calls POST /api/me/stash/:id/share. Returns the share token once; grant it
to a user or leave it open for anyone with the token. Needs a token with the
write scope.
  --user <username>       Only this user may use the share
  --permission <p>        read or download (default: read)
  --expires-days <n>      Expire after 0-365 days (0 or omitted: never)`,
    options: {
      ...JSON_OPTION,
      user: { type: 'string' },
      permission: { type: 'string' },
      'expires-days': { type: 'string' },
    },
    positionals: 1,
    run: (config, { values, positionals }) =>
      runStashShare(config, positionals[0], {
        user: values.user,
        permission: values.permission,
        expiresDays: values['expires-days'],
        json: values.json,
      }),
  },
  {
    path: ['stash', 'revoke-share'],
    usage: 'tahti stash revoke-share <share-id>',
    summary: 'Revoke a stash share link',
    details: `Calls DELETE /api/me/stash/shares/:shareId. Needs a token with the write
scope.`,
    options: {},
    positionals: 1,
    run: (config, { positionals }) =>
      runStashRevokeShare(config, positionals[0]),
  },
  {
    path: ['collections', 'list'],
    usage: 'tahti collections list [--json]',
    summary: 'List your collections (playlists, albums, mix series)',
    details: `Calls GET /api/me/collections, newest first: slug, name, type, visibility
and item count. Use the slug with \`tahti collections show\`.`,
    options: JSON_OPTION,
    run: (config, { values }) =>
      runCollectionsList(config, { json: values.json }),
  },
  {
    path: ['collections', 'create'],
    usage:
      'tahti collections create <name> [--slug <s>] [--type <t>] [--description <t>] [--private | --visibility <v>] [--cover-url <url>] [--json]',
    summary: 'Create a collection (playlist, album, mix series)',
    details: `Calls POST /api/me/collections; with --cover-url the API fetches the image
and sets it as the cover (POST /api/me/collections/:slug/cover/from-url).
Prints the new slug for \`tahti collections add\`. Needs a token with the
write scope.
  --slug <s>           URL slug (default: <username>-<name>, made by the API)
  --type <t>           One of: ${COLLECTION_TYPES.map((type) => type.toLowerCase().replace(/_/g, '-')).join(', ')} (default: custom)
  --description <t>    Up to 1000 characters
  --private            Draft: only you can see it
  --visibility <v>     public, unlisted or draft (default: public)
  --cover-url <url>    Cover image to fetch`,
    options: {
      ...JSON_OPTION,
      slug: { type: 'string' },
      type: { type: 'string' },
      description: { type: 'string' },
      private: { type: 'boolean', default: false },
      visibility: { type: 'string' },
      'cover-url': { type: 'string' },
    },
    positionals: 1,
    run: (config, { values, positionals }) =>
      runCollectionsCreate(config, positionals[0], {
        json: values.json,
        slug: values.slug,
        type: values.type,
        description: values.description,
        private: values.private,
        visibility: values.visibility,
        coverUrl: values['cover-url'],
      }),
  },
  {
    path: ['collections', 'edit'],
    usage:
      'tahti collections edit <slug> [--name <t>] [--description <t>] [--style <s>] [--public|--private|--visibility <v>] [--cover-url <url>] [--genres <a,b>] [--release-date <YYYY-MM-DD>] [--collaborative on|off] [--featured on|off] [--json]',
    summary:
      'Change the name, details or visibility of one of your collections',
    details: `Calls PATCH /api/me/collections/:slug with only the fields you give. Needs
a token with the write scope.
  --name <t>             New name (1-100 characters)
  --description <t>      New description; "" clears it
  --style <s>            One of: ${COLLECTION_STYLES.map((style) => style.toLowerCase().replace(/_/g, '-')).join(', ')}
  --private              Draft: only you can see it
  --public               Public on your profile
  --visibility <v>       public, unlisted or draft
  --cover-url <url>      Cover image URL; "" clears it
  --genres <a,b>         Up to 5 genres (comma-separated)
  --release-date <date>  Release date YYYY-MM-DD; "" clears it
  --collaborative on|off Allow others to add tracks
  --featured on|off      Mark as featured on your profile`,
    options: {
      ...JSON_OPTION,
      name: { type: 'string' },
      description: { type: 'string' },
      style: { type: 'string' },
      private: { type: 'boolean', default: false },
      public: { type: 'boolean', default: false },
      visibility: { type: 'string' },
      'cover-url': { type: 'string' },
      genres: { type: 'string' },
      'release-date': { type: 'string' },
      collaborative: { type: 'string' },
      featured: { type: 'string' },
    },
    positionals: 1,
    run: (config, { values, positionals }) =>
      runCollectionsEdit(
        config,
        positionals[0],
        {
          name: values.name,
          description: values.description,
          style: values.style,
          private: values.private,
          public: values.public,
          visibility: values.visibility,
          coverUrl: values['cover-url'],
          genres: values.genres,
          releaseDate: values['release-date'],
          collaborative: values.collaborative,
          featured: values.featured,
        },
        { json: values.json },
      ),
  },
  {
    path: ['collections', 'delete'],
    usage: 'tahti collections delete <slug> --yes',
    summary: 'Delete one of your collections',
    details: `Looks the collection up and, with --yes, calls DELETE /api/me/collections/:slug.
The collection and its item list are removed; the tracks stay in your library.
Needs a token with the write scope.`,
    options: { yes: { type: 'boolean', default: false } },
    positionals: 1,
    run: (config, { values, positionals }) =>
      runCollectionsDelete(config, positionals[0], { yes: values.yes }),
  },
  {
    path: ['collections', 'show'],
    usage: 'tahti collections show <slug> [--json]',
    summary: 'Show one of your collections with its items',
    details: `Calls GET /api/me/collections/:slug. Get slugs from \`tahti collections list\`.
Items someone else has since made private are marked "no longer public".
--json includes the API's short-lived signed audio URLs; the table never does.`,
    options: JSON_OPTION,
    positionals: 1,
    run: (config, { values, positionals }) =>
      runCollectionsShow(config, positionals[0], { json: values.json }),
  },
  {
    path: ['collections', 'add'],
    usage:
      'tahti collections add <slug> [<sound-id>...] [--release <id>] [--json]',
    summary: 'Add tracks or a release to one of your collections',
    details: `Calls POST /api/me/collections/:slug/items once per item, appending each to
the end. Your own tracks must have finished processing; other artists'
tracks must be public; a release must be yours and published. An item that
is already there is reported, not added twice. Exits with 1 when any item
fails. Needs a token with the write scope.
  --release <id>   Also add one of your releases`,
    options: { ...JSON_OPTION, release: { type: 'string' } },
    positionals: Infinity,
    run: (config, { values, positionals }) =>
      runCollectionsAdd(config, positionals[0], positionals.slice(1), {
        release: values.release,
        json: values.json,
      }),
  },
  {
    path: ['collections', 'remove'],
    usage: 'tahti collections remove <slug> <#>',
    summary: 'Remove an item from one of your collections',
    details: `Removes the item at position <#> as numbered by \`tahti collections show\`
(DELETE /api/me/collections/:slug/items/:itemId). Removes it from the
collection only; the track or release itself stays. Needs a token with
the write scope.`,
    options: {},
    positionals: 2,
    run: (config, { positionals }) =>
      runCollectionsRemove(config, positionals[0], positionals[1]),
  },
  {
    path: ['collections', 'reorder'],
    usage: 'tahti collections reorder <slug> <from> <to>',
    summary: 'Move an item to another position in one of your collections',
    details: `Fetches the collection, moves item <from> to position <to> (1-based, as
numbered by \`tahti collections show\`) and calls PUT
/api/me/collections/:slug/reorder with the new order. Needs a token with the
write scope.`,
    options: {},
    positionals: 3,
    run: (config, { positionals }) =>
      runCollectionsReorder(
        config,
        positionals[0],
        positionals[1],
        positionals[2],
      ),
  },
  {
    path: ['track'],
    usage: 'tahti track <id-or-link> [--json]',
    summary: 'Show a public track and its plays, likes and downloads',
    details: `Calls GET /api/v1/tracks/:id (public; the token is not sent). Accepts the
track id or a /t/<id> link. Prints the title, artist, length, genre,
release date and the public plays, likes, downloads and comments.`,
    options: JSON_OPTION,
    positionals: 1,
    run: (config, { values, positionals }) =>
      runTrack(config, positionals[0], { json: values.json }),
  },
  {
    path: ['users'],
    usage: 'tahti users <query> [--json]',
    summary: 'Search Tahti users by name or username',
    details: `Calls GET /api/users/search?q= for people you can message or follow.`,
    options: JSON_OPTION,
    positionals: 1,
    run: (config, { values, positionals }) =>
      runUsersSearch(config, positionals[0], { json: values.json }),
  },
  {
    path: ['channel'],
    usage: 'tahti channel [<slug>] [--json]',
    summary: 'Show whether a channel is live and what it plays',
    details: `Calls GET /api/channels/:slug (public; the token is not sent). With no slug,
first looks up your own channel with GET /api/auth/me. Prints the state
(and whether audio is coming in while live), now playing, up next, the
next scheduled broadcast, whether chat is on and the HLS stream URL.`,
    options: JSON_OPTION,
    positionals: 1,
    run: (config, { values, positionals }) =>
      runChannel(config, positionals[0], { json: values.json }),
  },
  {
    path: ['shell'],
    usage: 'tahti shell',
    summary:
      'Interactive TUI: library, search, likes, radio, queue, history (needs mpv)',
    details: `Opens a blessed terminal UI. Browse your library, search public tracks,
play the tracks you loved, tune Tahti Radio / internet-radio presets, and
manage a simple queue. History lists the tracks you played, newest first, and
is kept between sessions (shell-history.json next to the saved login); p goes
back to the previous one, or restarts the current track once it is past 3
seconds.
Playback uses an external mpv process (must be on PATH) over JSON IPC.
Requires a TTY and TAHTI_API_TOKEN. Keys: Tab focus, Enter play, Space
pause, n/p next/prev, ←/→ seek, / search, a queue, ? help, q quit.`,
    options: {},
    run: (config) => runShell(config),
  },
];

const ENVIRONMENT_HELP = `Environment:
  TAHTI_API_TOKEN   Personal API token (tahti.live → Settings → Account → API tokens).
                    Overrides the token saved by \`tahti login\`.
                    Required by every command except search and
                    channel <slug>. Commands that change something (their
                    --help says so) need a token with the write scope.
                    hearthis download-set only needs read
                    (files are fetched from hearthis.at, not uploaded to Tahti).
                    shell needs a token for library playback.
  TAHTI_API_URL     API base URL (default: https://api.tahti.live, or the
                    one saved by \`tahti login\`)

External tools:
  mpv               Required for \`tahti shell\` playback (install separately).`;

function commandList() {
  const width = Math.max(...COMMANDS.map((command) => command.usage.length));
  return COMMANDS.map(
    (command) => `  ${command.usage.padEnd(width)}  ${command.summary}`,
  ).join('\n');
}

const HELP = `tahti-cli — terminal-first access to Tahti

Usage:
${commandList()}
  tahti <command> --help   Show help for one command
  tahti --help             Show this help

${ENVIRONMENT_HELP}
`;

function commandHelp(command) {
  const jsonHelp = command.options?.json
    ? '  --json           Print the raw API response as JSON\n'
    : '';
  return `Usage: ${command.usage}

${command.summary}.

${command.details}
${jsonHelp}  -h, --help       Show this help

${ENVIRONMENT_HELP}
`;
}

function isHelpFlag(arg) {
  return arg === '--help' || arg === '-h';
}

function findCommand(argv) {
  return COMMANDS.filter((command) =>
    command.path.every((segment, index) => argv[index] === segment),
  ).sort((a, b) => b.path.length - a.path.length)[0];
}

function parseCommandArgs(command, args) {
  try {
    const parsed = parseArgs({
      args,
      options: command.options,
      allowPositionals: Boolean(command.positionals),
    });
    if (parsed.positionals.length > (command.positionals ?? 0)) {
      throw new CliError(
        `Unexpected argument: ${parsed.positionals[command.positionals ?? 0]}`,
      );
    }
    return parsed;
  } catch (error) {
    if (error instanceof CliError) {
      throw error;
    }
    throw new CliError(
      `${error.message}\nRun \`tahti ${command.path.join(' ')} --help\` for usage.`,
    );
  }
}

export async function main(argv) {
  if (argv.length === 0 || isHelpFlag(argv[0])) {
    console.log(HELP);
    return 0;
  }

  const command = findCommand(argv);
  if (!command) {
    const attempted = argv.filter((arg) => !arg.startsWith('-')).slice(0, 2);
    console.error(`Unknown command: ${attempted.join(' ') || argv[0]}\n`);
    console.error(HELP);
    return 1;
  }

  const args = argv.slice(command.path.length);
  if (args.some(isHelpFlag)) {
    console.log(commandHelp(command));
    return 0;
  }

  const parsed = parseCommandArgs(command, args);
  // A command returns its output, or `{ output, exitCode }` when it can
  // finish with something to show and still have failed (a partial import).
  const result = await command.run(resolveConfig(), parsed);
  if (typeof result === 'string') {
    if (result) {
      console.log(result);
    }
    return 0;
  }
  if (result.output) {
    console.log(result.output);
  }
  return result.exitCode;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  failIfExitingEarly();
  main(process.argv.slice(2))
    .then((code) => process.exit(code))
    .catch((error) => {
      if (error instanceof CliError) {
        console.error(`Error: ${error.message}`);
      } else {
        console.error(error);
      }
      process.exit(1);
    });
}
