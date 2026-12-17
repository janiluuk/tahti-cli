import { apiGet, apiPost, CliError } from '../api-client.js';
import { formatDate, formatTable } from '../format.js';

type ListeningParty = {
  id: string;
  title?: string | null;
  status?: string | null;
  startsAt?: string | null;
  host?: { displayName?: string | null; username?: string | null } | null;
  hostName?: string | null;
};

export async function runPartiesList(
  config: Parameters<typeof apiGet>[1],
  { json = false }: { json?: boolean } = {},
): Promise<string> {
  const result = (await apiGet('/api/v1/listening-parties', config, {
    auth: false,
  })) as ListeningParty[] | { parties?: ListeningParty[] };
  if (json) {
    return JSON.stringify(result, null, 2);
  }
  const parties = Array.isArray(result) ? result : (result.parties ?? []);
  if (parties.length === 0) {
    return 'No upcoming listening parties.';
  }
  return formatTable(
    ['ID', 'TITLE', 'HOST', 'STATUS', 'STARTS'],
    parties.map((party) => [
      party.id,
      party.title ?? '',
      party.host?.displayName ?? party.host?.username ?? party.hostName ?? '',
      party.status ?? '',
      party.startsAt ? formatDate(party.startsAt) : '',
    ]),
  );
}

export async function runPartiesRemind(
  config: Parameters<typeof apiPost>[2],
  id: string | undefined,
  { json = false }: { json?: boolean } = {},
): Promise<string> {
  if (!id) {
    throw new CliError(
      'Missing listening party id.\nRun `tahti parties remind --help` for usage.',
    );
  }
  const result = await apiPost(
    `/api/v1/listening-parties/${encodeURIComponent(id)}/reminder`,
    {},
    config,
  );
  if (json) {
    return JSON.stringify(result, null, 2);
  }
  return `Reminder set for listening party ${id}.`;
}
