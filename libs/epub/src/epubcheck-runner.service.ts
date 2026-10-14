import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export type EpubCheckSeverity =
  | 'FATAL'
  | 'ERROR'
  | 'WARNING'
  | 'USAGE'
  | 'INFO'
  | 'SUPPRESSED';

export interface EpubCheckFinding {
  id: string;
  severity: EpubCheckSeverity;
  message: string;
  location?: string;
}

export interface EpubCheckReport {
  version: string | null;
  findings: EpubCheckFinding[];
  fatalCount: number;
  errorCount: number;
  warningCount: number;
  /** True when there are no FATAL or ERROR messages. */
  valid: boolean;
}

/**
 * Runs EPUBCheck (the pinned jar) against a local EPUB file and parses its JSON
 * report. Gated on EPUBCHECK_JAR_PATH; when unset the runner is disabled and the
 * validation pipeline fails closed.
 */
@Injectable()
export class EpubCheckRunner {
  private readonly jarPath: string;
  private readonly javaBin: string;
  private readonly timeoutMs: number;

  readonly enabled: boolean;

  constructor(config: ConfigService) {
    this.jarPath = config.get<string>('EPUBCHECK_JAR_PATH', '').trim();
    this.javaBin = config.get<string>('EPUBCHECK_JAVA_BIN', 'java').trim();
    this.timeoutMs = config.get<number>('EPUBCHECK_TIMEOUT_MS', 120000);
    this.enabled = Boolean(this.jarPath);
  }

  async run(epubPath: string): Promise<EpubCheckReport> {
    if (!this.enabled) {
      throw new Error('EPUBCheck is not configured.');
    }

    const reportPath = join(
      tmpdir(),
      `epubcheck-${randomUUID()}.json`,
    );

    try {
      await this.spawnEpubCheck(epubPath, reportPath);
      const raw = await readFile(reportPath, 'utf8');
      return this.parseReport(JSON.parse(raw) as unknown);
    } finally {
      await rm(reportPath, { force: true });
    }
  }

  private spawnEpubCheck(
    epubPath: string,
    reportPath: string,
  ): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      const child = spawn(
        this.javaBin,
        ['-jar', this.jarPath, epubPath, '--json', reportPath, '--quiet'],
        { stdio: 'ignore' },
      );

      let settled = false;

      const timer = setTimeout(() => {
        if (settled) {
          return;
        }
        settled = true;
        child.kill('SIGKILL');
        reject(new Error('EPUBCheck timed out.'));
      }, this.timeoutMs);

      child.on('error', (error: Error) => {
        if (settled) {
          return;
        }
        settled = true;
        clearTimeout(timer);
        reject(error);
      });

      // EPUBCheck exits 1 when it finds errors; that is a valid report, not a
      // runner failure. Only a spawn error or a missing report is fatal.
      child.on('close', () => {
        if (settled) {
          return;
        }
        settled = true;
        clearTimeout(timer);
        resolve();
      });
    });
  }

  parseReport(report: unknown): EpubCheckReport {
    const root = this.asRecord(report);
    const checker = this.asRecord(root.checker);
    const version =
      typeof checker.checkerVersion === 'string'
        ? checker.checkerVersion
        : null;

    const rawMessages = Array.isArray(root.messages)
      ? root.messages
      : [];

    const findings: EpubCheckFinding[] = [];
    let fatalCount = 0;
    let errorCount = 0;
    let warningCount = 0;

    for (const entry of rawMessages) {
      const message = this.asRecord(entry);
      const severity = this.normalizeSeverity(message.severity);

      if (severity === 'FATAL') {
        fatalCount += 1;
      } else if (severity === 'ERROR') {
        errorCount += 1;
      } else if (severity === 'WARNING') {
        warningCount += 1;
      }

      findings.push({
        id:
          typeof message.ID === 'string' ? message.ID : 'UNKNOWN',
        severity,
        message:
          typeof message.message === 'string' ? message.message : '',
        location: this.firstLocation(message.locations),
      });
    }

    return {
      version,
      findings,
      fatalCount,
      errorCount,
      warningCount,
      valid: fatalCount === 0 && errorCount === 0,
    };
  }

  private normalizeSeverity(value: unknown): EpubCheckSeverity {
    const normalized =
      typeof value === 'string' ? value.toUpperCase() : '';

    switch (normalized) {
      case 'FATAL':
      case 'ERROR':
      case 'WARNING':
      case 'USAGE':
      case 'INFO':
      case 'SUPPRESSED':
        return normalized;
      default:
        return 'INFO';
    }
  }

  private firstLocation(value: unknown): string | undefined {
    if (!Array.isArray(value) || value.length === 0) {
      return undefined;
    }

    const location = this.asRecord(value[0]);
    const path =
      typeof location.path === 'string' ? location.path : undefined;

    if (!path) {
      return undefined;
    }

    const line =
      typeof location.line === 'number' && location.line >= 0
        ? location.line
        : undefined;

    return line === undefined ? path : `${path}:${line}`;
  }

  private asRecord(value: unknown): Record<string, unknown> {
    return value !== null &&
      typeof value === 'object' &&
      !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : {};
  }
}
