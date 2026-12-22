import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { formatMoney, formatShortDate, generateId, isDateInPeriod } from './format';

describe('formatMoney', () => {
  it('formats LKR amounts with space after Rs.', () => {
    expect(formatMoney(1850, 'Rs.')).toBe('Rs. 1,850');
    expect(formatMoney(0, 'Rs.')).toBe('Rs. 0');
  });

  it('formats negative amounts cleanly', () => {
    expect(formatMoney(-250, 'Rs.')).toBe('-Rs. 250');
  });

  it('formats single-character symbols without extra space', () => {
    expect(formatMoney(1200, '₹')).toBe('₹1,200');
    expect(formatMoney(45.6, '$')).toBe('$46');
  });

  it('handles non-finite numbers gracefully', () => {
    expect(formatMoney(Number.NaN, 'Rs.')).toBe('Rs. 0');
    expect(formatMoney(Number.POSITIVE_INFINITY, 'Rs.')).toBe('Rs. 0');
  });
});

describe('formatShortDate', () => {
  it('formats valid ISO dates', () => {
    expect(formatShortDate('2026-05-15')).toBe('May 15, 2026');
  });

  it('returns empty string or input on invalid dates', () => {
    expect(formatShortDate('')).toBe('');
    expect(formatShortDate('invalid')).toBe('invalid');
  });
});

describe('generateId', () => {
  it('generates unique prefixed identifiers', () => {
    const a = generateId('plt');
    const b = generateId('plt');
    expect(a.startsWith('plt_')).toBe(true);
    expect(b.startsWith('plt_')).toBe(true);
    expect(a).not.toBe(b);
  });
});

describe('isDateInPeriod', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 4, 15, 12, 0, 0)); // May 15, 2026
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('always returns true for "all"', () => {
    expect(isDateInPeriod('2020-01-01', 'all')).toBe(true);
  });

  it('filters "this_month" accurately', () => {
    expect(isDateInPeriod('2026-05-01', 'this_month')).toBe(true);
    expect(isDateInPeriod('2026-05-15', 'this_month')).toBe(true);
    expect(isDateInPeriod('2026-04-30', 'this_month')).toBe(false);
    expect(isDateInPeriod('2025-05-15', 'this_month')).toBe(false);
  });

  it('filters "last_month" accurately including year boundaries', () => {
    expect(isDateInPeriod('2026-04-20', 'last_month')).toBe(true);
    expect(isDateInPeriod('2026-05-01', 'last_month')).toBe(false);

    vi.setSystemTime(new Date(2026, 0, 10, 12, 0, 0)); // Jan 10, 2026
    expect(isDateInPeriod('2025-12-28', 'last_month')).toBe(true);
    expect(isDateInPeriod('2026-01-01', 'last_month')).toBe(false);
  });

  it('filters "this_week" (last 7 days including today)', () => {
    expect(isDateInPeriod('2026-05-15', 'this_week')).toBe(true);
    expect(isDateInPeriod('2026-05-09', 'this_week')).toBe(true);
    expect(isDateInPeriod('2026-05-08', 'this_week')).toBe(false);
    expect(isDateInPeriod('2026-05-16', 'this_week')).toBe(false);
  });
});
