import { createWriteStream } from 'node:fs';
import { Readable, Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';

export const DOWNLOAD_STALL_MS = 60_000;

export async function streamToFile(
  body,
  path,
  { stallMs = DOWNLOAD_STALL_MS } = {},
) {
  const source = Readable.fromWeb(body);
  let timer;
  const arm = () => {
    clearTimeout(timer);
    timer = setTimeout(
      () =>
        source.destroy(
          new Error(
            `no data for ${Math.round(stallMs / 1000)} s, connection stalled`,
          ),
        ),
      stallMs,
    );
  };
  const watch = new Transform({
    transform(chunk, _encoding, callback) {
      arm();
      callback(null, chunk);
    },
  });
  arm();
  try {
    await pipeline(source, watch, createWriteStream(path));
  } finally {
    clearTimeout(timer);
  }
}

export function failIfExitingEarly(proc = process) {
  const onBeforeExit = () => {
    console.error(
      'Error: the command stopped before it finished (a download or request was cut off). Run it again.',
    );
    proc.exit(1);
  };
  proc.once('beforeExit', onBeforeExit);
  return () => proc.off('beforeExit', onBeforeExit);
}
