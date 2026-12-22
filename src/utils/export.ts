import { Capacitor } from '@capacitor/core';
import {
  AppSettings,
  BackupPayload,
  Helper,
  HelperPayout,
  PlantItem,
  SupplyExpense,
} from '../types';
import { buildBackupPayload, normalizeDataset } from '../db/storage';
import { getMaterialTotal } from './profit';
import { todayISO } from './format';
import {
  MAX_BACKUP_FILE_BYTES,
  neutralizeCsvFormula,
  safeJsonParse,
} from './security';

async function saveOrDownloadTextFile(content: string, filename: string, mimeType: string) {
  if (Capacitor.isNativePlatform()) {
    const [{ Filesystem, Directory, Encoding }, { Share }] = await Promise.all([
      import('@capacitor/filesystem'),
      import('@capacitor/share'),
    ]);
    const written = await Filesystem.writeFile({
      path: filename,
      data: content,
      directory: Directory.Cache,
      encoding: Encoding.UTF8,
    });
    await Share.share({
      title: filename,
      files: [written.uri],
      dialogTitle: `Save or Share ${filename}`,
    });
    return;
  }

  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function escapeCsv(val: string | number | boolean | undefined): string {
  const raw = val === undefined || val === null ? '' : String(val);
  const safe = typeof val === 'number' ? raw : neutralizeCsvFormula(raw);
  if (safe.includes(',') || safe.includes('"') || safe.includes('\n') || safe.includes('\r')) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function exportFullBackupJson(data: {
  plants: PlantItem[];
  supplies: SupplyExpense[];
  payouts: HelperPayout[];
  helpers: Helper[];
  settings: AppSettings;
}): Promise<void> {
  const payload = buildBackupPayload(data);
  return saveOrDownloadTextFile(
    JSON.stringify(payload, null, 2),
    `cuteplants-backup-${todayISO()}.json`,
    'application/json',
  );
}

export async function parseBackupJson(
  file: Pick<File, 'text'> & { size?: number },
): Promise<BackupPayload> {
  if (typeof file.size === 'number' && file.size > MAX_BACKUP_FILE_BYTES) {
    throw new Error('Backup file is too large (max 25 MB).');
  }
  const text = await file.text();
  if (text.length > MAX_BACKUP_FILE_BYTES) {
    throw new Error('Backup file is too large (max 25 MB).');
  }
  const parsed = safeJsonParse<Record<string, unknown>>(text);
  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.plants) || !Array.isArray(parsed.supplies)) {
    throw new Error('This file does not look like a valid CutePlants backup.');
  }

  const normalized = normalizeDataset({
    plants: parsed.plants,
    supplies: parsed.supplies,
    payouts: Array.isArray(parsed.payouts) ? parsed.payouts : [],
    helpers: Array.isArray(parsed.helpers) ? parsed.helpers : [],
    settings: (parsed.settings as Record<string, unknown>) ?? {},
  });

  return {
    version: 2,
    exportedAt: typeof parsed.exportedAt === 'string' ? parsed.exportedAt : new Date().toISOString(),
    ...normalized,
  };
}

export function buildSalesCsvString(plants: PlantItem[]): string {
  const headers = [
    'Plant Name',
    'Category',
    'Pot Size',
    'Status',
    'Potted Date',
    'Sold Date',
    'Customer',
    'Listing Price',
    'Sale Price',
    'Pot Cost',
    'Base Plant Cost',
    'Other Direct Cost',
    'Total Direct Cost',
    'Helper Shares Breakdown',
    'Total Helper Shares',
    'Owner Sale Profit',
  ];

  const rows = plants.map((p) => {
    const matTotal = getMaterialTotal(p.materials);
    const sharesText = p.sale
      ? p.sale.helperShares
          .map((h) => `${h.helperName} (${h.roleLabel}): ${h.amount}`)
          .join('; ')
      : (p.pottingHelpers ?? [])
          .map((h) => `${h.helperName} (${h.roleLabel}): ${h.payType === 'fixed' ? h.rate : `${h.rate}%`}`)
          .join('; ');

    return [
      p.name,
      p.category,
      p.potSize,
      p.status,
      p.pottedDate,
      p.sale?.soldAt ?? '',
      p.sale?.customerName ?? '',
      p.listingPrice,
      p.sale?.salePrice ?? '',
      p.materials.potCost,
      p.materials.basePlantCost,
      p.materials.otherCost,
      matTotal,
      sharesText,
      p.sale?.totalHelperShares ?? '',
      p.sale?.ownerNetProfit ?? '',
    ]
      .map(escapeCsv)
      .join(',');
  });

  return [headers.map(escapeCsv).join(','), ...rows].join('\n');
}

export function exportSalesCsv(plants: PlantItem[]): Promise<void> {
  const csv = buildSalesCsvString(plants);
  return saveOrDownloadTextFile(
    csv,
    `cuteplants-plants-${todayISO()}.csv`,
    'text/csv;charset=utf-8',
  );
}

export function buildSuppliesCsvString(supplies: SupplyExpense[]): string {
  const headers = [
    'Date',
    'Category',
    'Item Name',
    'Quantity',
    'Unit',
    'Unit Cost',
    'Total Cost',
    'Notes',
  ];
  const rows = supplies.map((s) =>
    [s.date, s.category, s.name, s.quantity, s.unitLabel, s.unitCost, s.totalCost, s.notes ?? '']
      .map(escapeCsv)
      .join(','),
  );
  return [headers.map(escapeCsv).join(','), ...rows].join('\n');
}

export function exportSuppliesCsv(supplies: SupplyExpense[]): Promise<void> {
  const csv = buildSuppliesCsvString(supplies);
  return saveOrDownloadTextFile(
    csv,
    `cuteplants-supplies-${todayISO()}.csv`,
    'text/csv;charset=utf-8',
  );
}
