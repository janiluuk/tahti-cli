import { EventEmitter } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { failIfExitingEarly, streamToFile } from './stream-to-file.js';

let dir;

afterEach(async () => {
  if (dir) {
    await rm(dir, { recursive: true, force: true });
    dir = undefined;
  }
});

describe('streamToFile', () => {
  it('writes the whole body to the file', async () => {
    dir = await mkdtemp(join(tmpdir(), 'stf-'));
    const path = join(dir, 'out.bin');
    await streamToFile(new Response('hello set').body, path);
    expect(await readFile(path, 'utf8')).toBe('hello set');
  });

  it('fails instead of hanging when the connection stops sending', async () => {
    dir = await mkdtemp(join(tmpdir(), 'stf-'));
    const stalled = new ReadableStream({
      start(controller) {
        controller.enqueue(new TextEncoder().encode('partial'));
      },
    });
    await expect(
      streamToFile(stalled, join(dir, 'out.bin'), { stallMs: 50 }),
    ).rejects.toThrow(/connection stalled/);
  });
});

describe('failIfExitingEarly', () => {
  it('turns an exit with a command still running into exit code 1', () => {
    const proc = Object.assign(new EventEmitter(), { exit: vi.fn() });
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    failIfExitingEarly(proc);
    proc.emit('beforeExit', 0);
    expect(proc.exit).toHaveBeenCalledWith(1);
    expect(error.mock.calls[0][0]).toMatch(/stopped before it finished/);
    error.mockRestore();
  });

  it('can be removed', () => {
    const proc = Object.assign(new EventEmitter(), { exit: vi.fn() });
    const remove = failIfExitingEarly(proc);
    remove();
    proc.emit('beforeExit', 0);
    expect(proc.exit).not.toHaveBeenCalled();
  });
});
