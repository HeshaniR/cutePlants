/**
 * Security & input sanitization helpers for CutePlants Nursery.
 * Protects against CSV formula injection, malicious image/SVG data URLs,
 * prototype pollution on JSON restore, and oversized/malformed inputs.
 */

export const MAX_BACKUP_FILE_BYTES = 25 * 1024 * 1024; // 25 MB
export const MAX_IMAGE_UPLOAD_BYTES = 15 * 1024 * 1024; // 15 MB
export const MAX_TEXT_LENGTH = 200;
export const MAX_NOTES_LENGTH = 500;

const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

/**
 * Strips prototype-pollution keys recursively from parsed JSON objects.
 */
export function stripDangerousKeys<T>(input: T): T {
  if (Array.isArray(input)) {
    return input.map((item) => stripDangerousKeys(item)) as unknown as T;
  }
  if (input !== null && typeof input === 'object') {
    const clean: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(input as Record<string, unknown>)) {
      if (DANGEROUS_KEYS.has(key)) continue;
      clean[key] = stripDangerousKeys(value);
    }
    return clean as T;
  }
  return input;
}

/**
 * Safely parses JSON while stripping __proto__, constructor, and prototype keys.
 */
export function safeJsonParse<T = unknown>(raw: string): T {
  const parsed = JSON.parse(raw);
  return stripDangerousKeys(parsed) as T;
}

/**
 * Sanitizes plain text fields: strips control characters, trims, and clamps length.
 */
export function sanitizeText(value: unknown, maxLength = MAX_TEXT_LENGTH): string {
  if (typeof value !== 'string') return '';
  // Remove non-printable ASCII control chars except newline/tab
  const cleaned = value.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '').trim();
  return cleaned.slice(0, maxLength);
}

/**
 * Ensures a numeric value is finite and clamped within safe bounds.
 */
export function sanitizeNonNegativeNumber(value: unknown, max = 100_000_000): number {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return 0;
  return Math.min(num, max);
}

/**
 * Validates that a photoDataUrl is a safe image data URL (JPEG, PNG, WebP, or script-free SVG).
 * Rejects javascript:, http(s): tracking pixels, data:text/html, and active SVG payloads.
 */
export function sanitizeImageDataUrl(value: unknown): string | undefined {
  if (typeof value !== 'string' || !value.trim()) return undefined;
  const trimmed = value.trim();

  // Reject oversized data URLs (> 2MB per single compressed plant image)
  if (trimmed.length > 2 * 1024 * 1024) return undefined;

  if (/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=\s]+$/i.test(trimmed)) {
    return trimmed;
  }

  if (/^data:image\/svg\+xml(;charset=utf-8)?,/i.test(trimmed)) {
    let decoded = trimmed;
    try {
      decoded = decodeURIComponent(trimmed);
    } catch {
      return undefined;
    }
    // Block script tags, event handlers (onload=, onclick=), javascript: URIs, and foreignObject
    if (
      /<script\b/i.test(decoded) ||
      /\bon[a-z]+\s*=/i.test(decoded) ||
      /javascript:/i.test(decoded) ||
      /<foreignObject\b/i.test(decoded) ||
      /<iframe\b/i.test(decoded)
    ) {
      return undefined;
    }
    return trimmed;
  }

  return undefined;
}

/**
 * Validates an uploaded image File before reading it into memory.
 */
export function validateImageUploadFile(file: Pick<File, 'type' | 'size'>): void {
  if (!file.type || !file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (JPEG, PNG, or WebP).');
  }
  if (file.type === 'image/svg+xml') {
    throw new Error('SVG uploads are blocked for security. Please upload a photo (JPG/PNG/WebP).');
  }
  if (file.size > MAX_IMAGE_UPLOAD_BYTES) {
    throw new Error('Image is too large (max 15 MB). Please choose a smaller photo.');
  }
}

/**
 * Neutralizes CSV Formula Injection (Excel/Sheets DDE injection) while preserving negative numbers.
 * Values starting with =, +, @, tab, CR, or a non-numeric leading - are prefixed with a single quote.
 */
export function neutralizeCsvFormula(raw: string): string {
  if (!raw) return raw;
  const first = raw[0];
  if (first === '=' || first === '+' || first === '@' || first === '\t' || first === '\r') {
    return `'${raw}`;
  }
  if (first === '-' && !/^-\d+(\.\d+)?$/.test(raw)) {
    return `'${raw}`;
  }
  return raw;
}
