export function formatMoney(amount: number, symbol = 'Rs.'): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const negative = safe < 0;
  const formatted = Math.abs(Math.round(safe)).toLocaleString('en-US');
  const space = symbol.endsWith('.') || symbol.length > 1 ? ' ' : '';
  return `${negative ? '-' : ''}${symbol}${space}${formatted}`;
}

export function todayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatShortDate(isoDate: string): string {
  if (!isoDate) return '';
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function generateId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function isDateInPeriod(
  isoDate: string,
  period: 'all' | 'this_month' | 'last_month' | 'this_week',
): boolean {
  if (period === 'all') return true;
  if (!isoDate) return false;
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return false;
  const dt = new Date(y, m - 1, d);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  if (period === 'this_month') {
    return dt.getFullYear() === today.getFullYear() && dt.getMonth() === today.getMonth();
  }
  if (period === 'last_month') {
    const prev = new Date(today.getFullYear(), today.getMonth() - 1, 1);
    return dt.getFullYear() === prev.getFullYear() && dt.getMonth() === prev.getMonth();
  }
  if (period === 'this_week') {
    const diffDays = (today.getTime() - dt.getTime()) / (1000 * 60 * 60 * 24);
    return diffDays >= 0 && diffDays < 7;
  }
  return true;
}
