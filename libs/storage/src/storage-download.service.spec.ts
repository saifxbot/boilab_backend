import { Readable } from 'node:stream';
import type { ConfigService } from '@nestjs/config';
import { StorageService } from './storage.service';

const sendMock = jest.fn();
const pipelineMock = jest.fn();
const createWriteStreamMock = jest.fn(() => ({ kind: 'ws' }));

jest.mock('@aws-sdk/client-s3', () => ({
  S3Client: jest
    .fn()
    .mockImplementation(() => ({
      send: (...args: unknown[]): unknown => sendMock(...args),
    })),
  GetObjectCommand: jest
    .fn()
    .mockImplementation((input: unknown) => ({ input, __command: 'get' })),
  PutObjectCommand: jest.fn(),
}));

jest.mock('@aws-sdk/s3-request-presigner', () => ({
  getSignedUrl: jest.fn(),
}));

jest.mock('@aws-sdk/cloudfront-signer', () => ({
  getSignedUrl: jest.fn(),
}));

jest.mock('node:stream/promises', () => ({
  pipeline: (...args: unknown[]): unknown => pipelineMock(...args),
}));

jest.mock('node:fs', () => ({
  // eslint-disable-next-line @typescript-eslint/consistent-type-imports
  ...jest.requireActual<typeof import('node:fs')>('node:fs'),
  createWriteStream: (): unknown => createWriteStreamMock(),
}));

function configFrom(
  values: Record<string, unknown>,
): ConfigService {
  return {
    get: (key: string, defaultValue?: unknown) =>
      key in values ? values[key] : defaultValue,
    getOrThrow: (key: string) => {
      if (!(key in values)) {
        throw new Error(`missing ${key}`);
      }
      return values[key];
    },
  } as unknown as ConfigService;
}

describe('StorageService.downloadToFile', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('streams an S3 object body to a local file', async () => {
    const body = Readable.from(['epub-bytes']);
    sendMock.mockResolvedValue({ Body: body });
    pipelineMock.mockResolvedValue(undefined);

    const service = new StorageService(
      configFrom({ AWS_REGION: 'eu-north-1', S3_PRIVATE_BUCKET: 'bucket' }),
    );

    await service.downloadToFile('quarantine/u1.epub', '/tmp/u1.epub');

    expect(sendMock).toHaveBeenCalledTimes(1);
    expect(pipelineMock).toHaveBeenCalledTimes(1);
    const [source] = pipelineMock.mock.calls[0] as unknown as [
      unknown,
      unknown,
    ];
    expect(source).toBe(body);
  });

  it('throws when storage is not configured', async () => {
    const service = new StorageService(
      configFrom({ AWS_REGION: 'eu-north-1', S3_PRIVATE_BUCKET: '' }),
    );

    await expect(
      service.downloadToFile('k', '/tmp/x'),
    ).rejects.toThrow();
    expect(sendMock).not.toHaveBeenCalled();
  });
});
