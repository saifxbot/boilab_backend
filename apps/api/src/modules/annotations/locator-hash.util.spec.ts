import { locatorHash } from './locator-hash.util';

describe('locatorHash', () => {
  it('is stable regardless of key order', () => {
    const a = locatorHash({ href: 'ch1.xhtml', locations: { progression: 0.5 } });
    const b = locatorHash({ locations: { progression: 0.5 }, href: 'ch1.xhtml' });
    expect(a).toBe(b);
  });

  it('is a 64-char hex sha-256', () => {
    expect(locatorHash({ href: 'x' })).toMatch(/^[0-9a-f]{64}$/);
  });

  it('differs for different locators', () => {
    expect(locatorHash({ href: 'a' })).not.toBe(locatorHash({ href: 'b' }));
  });
});
