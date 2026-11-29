import { downloadCsv, greeting, toInputDate, toIso } from '../utils/format';

describe('format helpers', () => {
  it('formats dates for date inputs', () => {
    expect(toInputDate('2026-03-05T10:00:00Z')).toBe('2026-03-05');
    expect(toInputDate(undefined)).toBe('');
  });
  it('returns null for empty ISO input', () => {
    expect(toIso('')).toBeNull();
  });
  it('greets by time of day', () => {
    expect(['Good morning', 'Good afternoon', 'Good evening']).toContain(greeting());
  });
  it('does nothing for an empty CSV', () => {
    expect(() => downloadCsv('x.csv', [])).not.toThrow();
  });
});
