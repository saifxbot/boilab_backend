import { createReadStream } from 'node:fs';
import { createConnection, type Socket } from 'node:net';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface ClamAvResult {
  clean: boolean;
  /** Signature name when a threat is found. */
  signature?: string;
  /** Raw clamd response line, for diagnostics. */
  raw: string;
}

/**
 * ClamAV malware scanner using the clamd INSTREAM protocol over TCP.
 *
 * Gated on CLAMAV_HOST: when clamd is not configured the scanner is disabled,
 * and the validation pipeline fails closed rather than certifying an unscanned
 * asset as clean.
 */
@Injectable()
export class ClamAvScanner {
  private readonly host: string;
  private readonly port: number;
  private readonly timeoutMs: number;

  readonly enabled: boolean;

  constructor(config: ConfigService) {
    this.host = config.get<string>('CLAMAV_HOST', '').trim();
    this.port = config.get<number>('CLAMAV_PORT', 3310);
    this.timeoutMs = config.get<number>('CLAMAV_TIMEOUT_MS', 30000);
    this.enabled = Boolean(this.host);
  }

  async scanFile(filePath: string): Promise<ClamAvResult> {
    if (!this.enabled) {
      throw new Error('ClamAV is not configured.');
    }

    return new Promise<ClamAvResult>((resolve, reject) => {
      const socket = createConnection({
        host: this.host,
        port: this.port,
      });

      let response = '';
      let settled = false;

      const timer = setTimeout(() => {
        finish(() => reject(new Error('ClamAV scan timed out.')));
      }, this.timeoutMs);

      const finish = (action: () => void): void => {
        if (settled) {
          return;
        }
        settled = true;
        clearTimeout(timer);
        socket.destroy();
        action();
      };

      socket.on('error', (error: Error) => finish(() => reject(error)));
      socket.on('data', (chunk: Buffer) => {
        response += chunk.toString('utf8');
      });
      socket.on('end', () =>
        finish(() => {
          try {
            resolve(this.parseResponse(response));
          } catch (error) {
            reject(error instanceof Error ? error : new Error(String(error)));
          }
        }),
      );

      socket.on('connect', () => {
        socket.write('zINSTREAM\0');
        this.streamFile(socket, filePath, (error) =>
          finish(() => reject(error)),
        );
      });
    });
  }

  private streamFile(
    socket: Socket,
    filePath: string,
    onError: (error: Error) => void,
  ): void {
    const fileStream = createReadStream(filePath, {
      highWaterMark: 64 * 1024,
    });

    fileStream.on('data', (chunk: string | Buffer) => {
      const buffer = Buffer.isBuffer(chunk)
        ? chunk
        : Buffer.from(chunk);
      const size = Buffer.alloc(4);
      size.writeUInt32BE(buffer.length, 0);
      socket.write(size);
      socket.write(buffer);
    });

    fileStream.on('end', () => {
      // Zero-length chunk terminates the INSTREAM upload.
      socket.write(Buffer.alloc(4));
    });

    fileStream.on('error', onError);
  }

  parseResponse(response: string): ClamAvResult {
    const raw = response.replace(/\0/g, '').trim();

    if (/\bFOUND$/.test(raw)) {
      const signature = raw
        .replace(/^stream:\s*/i, '')
        .replace(/\s+FOUND$/i, '')
        .trim();
      return { clean: false, signature, raw };
    }

    if (/\bOK$/.test(raw)) {
      return { clean: true, raw };
    }

    throw new Error(`Unexpected ClamAV response: ${raw || '<empty>'}`);
  }
}
