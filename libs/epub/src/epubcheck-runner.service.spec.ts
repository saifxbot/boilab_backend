import type { ConfigService } from '@nestjs/config';
import { EpubCheckRunner } from './epubcheck-runner.service';

function configFrom(
  values: Record<string, unknown>,
): ConfigService {
  return {
    get: (key: string, defaultValue?: unknown) =>
      key in values ? values[key] : defaultValue,
  } as unknown as ConfigService;
}

const ENABLED = {
  EPUBCHECK_JAR_PATH: '/opt/epubcheck/epubcheck.jar',
  EPUBCHECK_JAVA_BIN: 'java',
  EPUBCHECK_TIMEOUT_MS: 120000,
};

describe('EpubCheckRunner', () => {
  const runner = new EpubCheckRunner(configFrom(ENABLED));

  it('is disabled and refuses to run when no jar is configured', async () => {
    const disabled = new EpubCheckRunner(configFrom({}));
    expect(disabled.enabled).toBe(false);
    await expect(disabled.run('/tmp/x.epub')).rejects.toThrow(
      /not configured/,
    );
  });

  it('parses a clean report as valid', () => {
    const report = runner.parseReport({
      checker: { checkerVersion: '5.1.0' },
      messages: [],
    });

    expect(report).toEqual({
      version: '5.1.0',
      findings: [],
      fatalCount: 0,
      errorCount: 0,
      warningCount: 0,
      valid: true,
    });
  });

  it('counts warnings but stays valid, capturing location', () => {
    const report = runner.parseReport({
      checker: { checkerVersion: '5.1.0' },
      messages: [
        {
          ID: 'HTM-004',
          severity: 'WARNING',
          message: 'Deprecated element',
          locations: [{ path: 'chapter1.xhtml', line: 12 }],
        },
      ],
    });

    expect(report.valid).toBe(true);
    expect(report.warningCount).toBe(1);
    expect(report.findings[0]).toEqual({
      id: 'HTM-004',
      severity: 'WARNING',
      message: 'Deprecated element',
      location: 'chapter1.xhtml:12',
    });
  });

  it('marks a report with errors or fatals as invalid', () => {
    const report = runner.parseReport({
      checker: { checkerVersion: '5.1.0' },
      messages: [
        { ID: 'RSC-005', severity: 'ERROR', message: 'Bad resource' },
        { ID: 'PKG-003', severity: 'FATAL', message: 'Corrupt container' },
      ],
    });

    expect(report.valid).toBe(false);
    expect(report.errorCount).toBe(1);
    expect(report.fatalCount).toBe(1);
  });

  it('tolerates a malformed report shape', () => {
    const report = runner.parseReport(null);
    expect(report).toEqual({
      version: null,
      findings: [],
      fatalCount: 0,
      errorCount: 0,
      warningCount: 0,
      valid: true,
    });
  });

  it('defaults an unknown severity to INFO', () => {
    const report = runner.parseReport({
      messages: [{ ID: 'X', severity: 'MYSTERY', message: 'hmm' }],
    });

    expect(report.findings[0].severity).toBe('INFO');
    expect(report.valid).toBe(true);
  });
});
