import { EventEmitter } from 'node:events';
import type { ConfigService } from '@nestjs/config';
import { ClamAvScanner } from './clamav-scanner.service';

const createConnectionMock = jest.fn();
const createReadStreamMock = jest.fn();

jest.mock('node:net', () => ({
  // eslint-disable-next-line @typescript-eslint/consistent-type-imports
  ...jest.requireActual<typeof import('node:net')>('node:net'),
  createConnection: (...args: unknown[]): unknown =>
    createConnectionMock(...args),
}));

jest.mock('node:fs', () => ({
  // eslint-disable-next-line @typescript-eslint/consistent-type-imports
  ...jest.requireActual<typeof import('node:fs')>('node:fs'),
  createReadStream: (...args: unknown[]): unknown =>
    createReadStreamMock(...args),
}));

class FakeSocket extends EventEmitter {
  readonly written: Buffer[] = [];
  write = (data: string | Buffer): boolean => {
    this.written.push(Buffer.isBuffer(data) ? data : Buffer.from(data));
    return true;
  };
  destroy = (): void => undefined;
}

function configFrom(
  values: Record<string, unknown>,
): ConfigService {
  return {
    get: (key: string, defaultValue?: unknown) =>
      key in values ? values[key] : defaultValue,
  } as unknown as ConfigService;
}

const ENABLED = {
  CLAMAV_HOST: '127.0.0.1',
  CLAMAV_PORT: 3310,
  CLAMAV_TIMEOUT_MS: 30000,
};

describe('ClamAvScanner', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('parseResponse', () => {
    const scanner = new ClamAvScanner(configFrom(ENABLED));

    it('treats an OK response as clean', () => {
      expect(scanner.parseResponse('stream: OK\0')).toEqual({
        clean: true,
        raw: 'stream: OK',
      });
    });

    it('extracts the signature from a FOUND response', () => {
      expect(
        scanner.parseResponse('stream: Eicar-Test-Signature FOUND\0'),
      ).toEqual({
        clean: false,
        signature: 'Eicar-Test-Signature',
        raw: 'stream: Eicar-Test-Signature FOUND',
      });
    });

    it('throws on an unexpected response', () => {
      expect(() => scanner.parseResponse('ERROR: broken')).toThrow(
        /Unexpected ClamAV response/,
      );
    });
  });

  it('is disabled and refuses to scan when no host is configured', async () => {
    const scanner = new ClamAvScanner(configFrom({ CLAMAV_PORT: 3310 }));
    expect(scanner.enabled).toBe(false);
    await expect(scanner.scanFile('/tmp/x.epub')).rejects.toThrow(
      /not configured/,
    );
  });

  it('streams the file over INSTREAM and resolves a clean result', async () => {
    const socket = new FakeSocket();
    const fileStream = new EventEmitter();
    createConnectionMock.mockReturnValue(socket);
    createReadStreamMock.mockReturnValue(fileStream);

    const scanner = new ClamAvScanner(configFrom(ENABLED));
    const promise = scanner.scanFile('/tmp/book.epub');

    socket.emit('connect');
    fileStream.emit('data', Buffer.from('epub-bytes'));
    fileStream.emit('end');
    socket.emit('data', Buffer.from('stream: OK\0'));
    socket.emit('end');

    await expect(promise).resolves.toEqual({
      clean: true,
      raw: 'stream: OK',
    });

    expect(socket.written[0].toString('utf8')).toBe('zINSTREAM\0');
    // 4-byte length prefix for the "epub-bytes" chunk.
    expect(socket.written[1].readUInt32BE(0)).toBe('epub-bytes'.length);
    expect(socket.written[2].toString('utf8')).toBe('epub-bytes');
    // trailing zero-length terminator.
    expect(socket.written[3].readUInt32BE(0)).toBe(0);
  });

  it('resolves an infected result with the signature', async () => {
    const socket = new FakeSocket();
    const fileStream = new EventEmitter();
    createConnectionMock.mockReturnValue(socket);
    createReadStreamMock.mockReturnValue(fileStream);

    const scanner = new ClamAvScanner(configFrom(ENABLED));
    const promise = scanner.scanFile('/tmp/bad.epub');

    socket.emit('connect');
    fileStream.emit('end');
    socket.emit('data', Buffer.from('stream: Win.Test.EICAR FOUND\0'));
    socket.emit('end');

    await expect(promise).resolves.toEqual({
      clean: false,
      signature: 'Win.Test.EICAR',
      raw: 'stream: Win.Test.EICAR FOUND',
    });
  });
});
