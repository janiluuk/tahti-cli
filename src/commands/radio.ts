import { apiGet } from '../api-client.js';
import { formatDate, formatDetails, formatTable } from '../format.js';

type RadioNowResponse = {
  nowPlaying?: {
    title?: string | null;
    artist?: string | null;
    showName?: string | null;
    startedAt?: string | null;
  } | null;
  title?: string | null;
  artist?: string | null;
  show?: { title?: string | null; host?: string | null } | null;
  listeners?: number | null;
};

type RadioSlot = {
  id?: string;
  title?: string | null;
  showTitle?: string | null;
  host?: string | null;
  startsAt?: string | null;
  endsAt?: string | null;
};

type RadioStation = {
  id?: string;
  slug?: string;
  name?: string | null;
  genre?: string | null;
  country?: string | null;
  streamUrl?: string | null;
};

export async function runRadioNow(
  config: Parameters<typeof apiGet>[1],
  { json = false }: { json?: boolean } = {},
): Promise<string> {
  const data = (await apiGet('/api/v1/radio', config, {
    auth: false,
  })) as RadioNowResponse;
  if (json) {
    return JSON.stringify(data, null, 2);
  }
  const track = data.nowPlaying;
  const title = track?.title ?? data.title ?? 'Tahti Radio';
  const artist = track?.artist ?? data.artist ?? '';
  const show = track?.showName ?? data.show?.title ?? '';
  const rows: [string, string][] = [['Now playing', title]];
  if (artist) {
    rows.push(['Artist', artist]);
  }
  if (show) {
    rows.push(['Show', show]);
  }
  if (typeof data.listeners === 'number') {
    rows.push(['Listeners', String(data.listeners)]);
  }
  return formatDetails(rows);
}

export async function runRadioSchedule(
  config: Parameters<typeof apiGet>[1],
  { json = false }: { json?: boolean } = {},
): Promise<string> {
  const result = (await apiGet('/api/v1/radio/slots', config, {
    auth: false,
  })) as RadioSlot[] | { slots?: RadioSlot[] };
  if (json) {
    return JSON.stringify(result, null, 2);
  }
  const slots = Array.isArray(result) ? result : (result.slots ?? []);
  if (slots.length === 0) {
    return 'No upcoming radio shows scheduled.';
  }
  return formatTable(
    ['STARTS', 'ENDS', 'SHOW', 'HOST'],
    slots.map((slot) => [
      slot.startsAt ? formatDate(slot.startsAt) : '',
      slot.endsAt ? formatDate(slot.endsAt) : '',
      slot.title ?? slot.showTitle ?? '',
      slot.host ?? '',
    ]),
  );
}

export async function runRadioStations(
  config: Parameters<typeof apiGet>[1],
  { json = false }: { json?: boolean } = {},
): Promise<string> {
  const result = (await apiGet(
    '/api/v1/internet-radio/presets/enabled',
    config,
    { auth: false },
  )) as
    RadioStation[] | { stations?: RadioStation[]; presets?: RadioStation[] };
  if (json) {
    return JSON.stringify(result, null, 2);
  }
  const stations = Array.isArray(result)
    ? result
    : (result.stations ?? result.presets ?? []);
  if (stations.length === 0) {
    return 'No radio stations available.';
  }
  return formatTable(
    ['NAME', 'GENRE', 'COUNTRY', 'STREAM'],
    stations.map((station) => [
      station.name ?? station.slug ?? '',
      station.genre ?? '',
      station.country ?? '',
      station.streamUrl ?? '',
    ]),
  );
}
