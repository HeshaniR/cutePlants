import { describe, expect, it } from 'vitest';
import {
  MAX_BACKUP_FILE_BYTES,
  MAX_IMAGE_UPLOAD_BYTES,
  neutralizeCsvFormula,
  safeJsonParse,
  sanitizeImageDataUrl,
  sanitizeNonNegativeNumber,
  sanitizeText,
  validateImageUploadFile,
} from './security';
import { buildSalesCsvString, buildSuppliesCsvString, escapeCsv, parseBackupJson } from './export';
import { PlantItem, SupplyExpense } from '../types';

describe('Security: CSV Formula Injection Protection', () => {
  it('neutralizes formula prefixes (=, +, @, tab, CR, non-numeric -)', () => {
    expect(neutralizeCsvFormula('=CMD|\'/C calc\'!A0')).toBe("'=CMD|'/C calc'!A0");
    expect(neutralizeCsvFormula('+HYPERLINK("http://evil.com")')).toBe(
      '\'+HYPERLINK("http://evil.com")',
    );
    expect(neutralizeCsvFormula('@SUM(A1:A5)')).toBe("'@SUM(A1:A5)");
    expect(neutralizeCsvFormula('-1+1')).toBe("'-1+1");
    expect(neutralizeCsvFormula('\t=1+1')).toBe("'\t=1+1");
  });

  it('preserves normal strings and valid negative numeric values', () => {
    expect(neutralizeCsvFormula('Golden Snake Plant')).toBe('Golden Snake Plant');
    expect(neutralizeCsvFormula('-250')).toBe('-250');
    expect(escapeCsv(-250)).toBe('-250');
  });

  it('neutralizes malicious payloads inside exported Sales and Supplies CSVs', () => {
    const evilPlant: PlantItem = {
      id: 'p1',
      name: '=HYPERLINK("https://evil.test","Click")',
      category: 'Indoor',
      potSize: 'Small',
      listingPrice: 1000,
      materials: { potCost: 200, basePlantCost: 0, otherCost: 0 },
      pottingHelpers: [],
      status: 'available',
      pottedDate: '2026-05-01',
      createdAt: 1,
    };
    const csv = buildSalesCsvString([evilPlant]);
    expect(csv).toContain(`"'=HYPERLINK(""https://evil.test"",""Click"")"`);

    const evilSupply: SupplyExpense = {
      id: 's1',
      category: 'compost',
      name: '+2+3',
      quantity: 1,
      unitLabel: 'bag',
      totalCost: 500,
      unitCost: 500,
      date: '2026-05-01',
      notes: '@SUM(1,2)',
      createdAt: 1,
    };
    const supCsv = buildSuppliesCsvString([evilSupply]);
    expect(supCsv).toContain("'+2+3");
    expect(supCsv).toContain(`"'@SUM(1,2)"`);
  });
});

describe('Security: Image Data URL & Upload Validation', () => {
  it('allows safe JPEG, PNG, WebP, and script-free SVG data URLs', () => {
    const jpeg = 'data:image/jpeg;base64,/9j/4AAQSkZJRg==';
    const png = 'data:image/png;base64,iVBORw0KGgo=';
    const safeSvg = 'data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%3E%3Ccircle%20r%3D%2210%22%2F%3E%3C%2Fsvg%3E';

    expect(sanitizeImageDataUrl(jpeg)).toBe(jpeg);
    expect(sanitizeImageDataUrl(png)).toBe(png);
    expect(sanitizeImageDataUrl(safeSvg)).toBe(safeSvg);
  });

  it('blocks XSS schemes, external URLs, HTML data URLs, and active SVG payloads', () => {
    expect(sanitizeImageDataUrl('javascript:alert(1)')).toBeUndefined();
    expect(sanitizeImageDataUrl('https://tracker.evil.com/pixel.png')).toBeUndefined();
    expect(sanitizeImageDataUrl('data:text/html,<script>alert(1)</script>')).toBeUndefined();

    const xssSvg1 =
      'data:image/svg+xml;charset=utf-8,' +
      encodeURIComponent('<svg><script>alert(1)</script></svg>');
    const xssSvg2 =
      'data:image/svg+xml;charset=utf-8,' +
      encodeURIComponent('<svg onload="alert(1)"></svg>');
    const xssSvg3 =
      'data:image/svg+xml;charset=utf-8,' +
      encodeURIComponent('<svg><foreignObject><body>hi</body></foreignObject></svg>');

    expect(sanitizeImageDataUrl(xssSvg1)).toBeUndefined();
    expect(sanitizeImageDataUrl(xssSvg2)).toBeUndefined();
    expect(sanitizeImageDataUrl(xssSvg3)).toBeUndefined();
  });

  it('rejects oversized (>2MB) data URLs', () => {
    const huge = `data:image/jpeg;base64,${'A'.repeat(2 * 1024 * 1024 + 10)}`;
    expect(sanitizeImageDataUrl(huge)).toBeUndefined();
  });

  it('validates uploaded image files and blocks SVG, non-images, and >15MB files', () => {
    expect(() => validateImageUploadFile({ type: 'image/jpeg', size: 500_000 })).not.toThrow();
    expect(() => validateImageUploadFile({ type: 'text/html', size: 100 })).toThrow(
      /valid image file/i,
    );
    expect(() => validateImageUploadFile({ type: 'image/svg+xml', size: 100 })).toThrow(
      /SVG uploads are blocked/i,
    );
    expect(() =>
      validateImageUploadFile({ type: 'image/png', size: MAX_IMAGE_UPLOAD_BYTES + 1 }),
    ).toThrow(/too large/i);
  });
});

describe('Security: Prototype Pollution & Untrusted JSON Backup Sanitization', () => {
  it('strips __proto__, constructor, and prototype keys without polluting Object.prototype', () => {
    const malicious =
      '{"__proto__":{"polluted":true},"constructor":{"prototype":{"evil":1}},"plants":[],"supplies":[]}';
    const parsed = safeJsonParse<Record<string, unknown>>(malicious);

    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    expect(({} as Record<string, unknown>).evil).toBeUndefined();
    expect(Object.prototype.hasOwnProperty.call(parsed, '__proto__')).toBe(false);
    expect(Object.prototype.hasOwnProperty.call(parsed, 'constructor')).toBe(false);
  });

  it('rejects backup files exceeding max size limit', async () => {
    await expect(
      parseBackupJson({
        size: MAX_BACKUP_FILE_BYTES + 1,
        text: async () => '{}',
      }),
    ).rejects.toThrow(/too large/i);
  });

  it('sanitizes malicious photo URLs, negative/NaN numbers, and oversized text on backup restore', async () => {
    const maliciousBackup = JSON.stringify({
      version: 2,
      settings: {
        businessName: `  My\x00Nursery${'A'.repeat(200)}  `,
        currencySymbol: 'Rs.',
      },
      helpers: [
        {
          id: 'h1',
          name: 'Helper\x07Name',
          roleLabel: 'Sales',
          stage: 'sale',
          payType: 'percent',
          defaultRate: 9999, // should clamp to 100%
          active: true,
          createdAt: 1,
        },
      ],
      plants: [
        {
          id: 'p1',
          name: 'Poisoned Plant',
          category: 'Indoor',
          potSize: 'Medium',
          photoDataUrl: 'javascript:alert(document.cookie)',
          listingPrice: -5000,
          materials: { potCost: Number.NaN, basePlantCost: -200, otherCost: 0 },
          pottingHelpers: [],
          status: 'available',
          pottedDate: '2026-05-01',
          createdAt: 1,
        },
      ],
      supplies: [
        {
          id: 's1',
          category: 'invalid_category',
          name: 'Test',
          quantity: -5,
          unitLabel: 'bags',
          totalCost: -100,
          unitCost: 0,
          date: '2026-05-01',
          createdAt: 1,
        },
      ],
      payouts: [],
    });

    const restored = await parseBackupJson({ text: async () => maliciousBackup });

    expect(restored.settings.businessName.length).toBeLessThanOrEqual(80);
    expect(restored.settings.businessName).not.toContain('\x00');
    expect(restored.helpers[0].defaultRate).toBe(100);
    expect(restored.helpers[0].name).toBe('HelperName');
    expect(restored.plants[0].photoDataUrl).toBeUndefined();
    expect(restored.plants[0].listingPrice).toBe(0);
    expect(restored.plants[0].materials).toEqual({ potCost: 0, basePlantCost: 0, otherCost: 0 });
    expect(restored.supplies[0].category).toBe('other');
    expect(restored.supplies[0].quantity).toBe(1);
    expect(restored.supplies[0].totalCost).toBe(0);
  });

  it('clamps text control chars and finite number bounds properly', () => {
    expect(sanitizeText('Hello\x00\x1FWorld', 20)).toBe('HelloWorld');
    expect(sanitizeNonNegativeNumber(Number.POSITIVE_INFINITY)).toBe(0);
    expect(sanitizeNonNegativeNumber(-42)).toBe(0);
    expect(sanitizeNonNegativeNumber(500, 100)).toBe(100);
  });
});
