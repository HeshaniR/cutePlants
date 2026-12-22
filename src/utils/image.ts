import { Capacitor } from '@capacitor/core';
import { AppSettings, PlantItem } from '../types';
import { formatMoney } from './format';
import { validateImageUploadFile } from './security';

/**
 * Compresses an uploaded or camera-captured image File into a lightweight JPEG data URL
 * suitable for fast offline IndexedDB storage (~60-120KB).
 */
export async function compressImageFile(
  file: File,
  maxDimension = 900,
  quality = 0.78,
): Promise<string> {
  validateImageUploadFile(file);
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read selected image.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          const ratio = Math.min(maxDimension / width, maxDimension / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas not supported.'));
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (e) => reject(e);
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function buildPlantShareText(plant: PlantItem, settings: AppSettings): string {
  const price = formatMoney(plant.sale?.salePrice ?? plant.listingPrice, settings.currencySymbol);
  const lines = [
    `🌿 *${plant.name}* (${plant.potSize} Pot)`,
    `💰 Price: *${price}*`,
  ];
  if (plant.notes) lines.push(`✨ ${plant.notes}`);
  if (settings.businessName) lines.push(`🏡 ${settings.businessName}`);
  if (settings.phoneNumber) lines.push(`📞 WhatsApp / Call: ${settings.phoneNumber}`);
  return lines.join('\n');
}

async function renderPlantCardCanvas(
  plant: PlantItem,
  settings: AppSettings,
): Promise<HTMLCanvasElement> {
  const width = 900;
  const height = 1160;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  // Warm linen background
  ctx.fillStyle = '#F6F4EE';
  ctx.fillRect(0, 0, width, height);

  // Botanical header bar
  ctx.fillStyle = '#1F5A3D';
  ctx.fillRect(0, 0, width, 116);

  // Business name
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 36px system-ui, -apple-system, sans-serif';
  ctx.fillText(settings.businessName || 'CutePlants Nursery', 48, 72);

  // Status badge on right
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  drawRoundedRect(ctx, width - 250, 34, 202, 48, 24);
  ctx.fill();
  ctx.fillStyle = '#E8F5EE';
  ctx.font = '600 22px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(plant.status === 'sold' ? 'SOLD OUT' : 'AVAILABLE NOW', width - 149, 66);
  ctx.textAlign = 'left';

  // Photo frame
  const photoX = 48;
  const photoY = 152;
  const photoW = width - 96;
  const photoH = 660;

  ctx.save();
  drawRoundedRect(ctx, photoX, photoY, photoW, photoH, 32);
  ctx.clip();

  if (plant.photoDataUrl) {
    try {
      const img = await loadImage(plant.photoDataUrl);
      const scale = Math.max(photoW / img.width, photoH / img.height);
      const drawW = img.width * scale;
      const drawH = img.height * scale;
      const offsetX = photoX + (photoW - drawW) / 2;
      const offsetY = photoY + (photoH - drawH) / 2;
      ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
    } catch {
      ctx.fillStyle = '#DFECE4';
      ctx.fillRect(photoX, photoY, photoW, photoH);
    }
  } else {
    ctx.fillStyle = '#DFECE4';
    ctx.fillRect(photoX, photoY, photoW, photoH);
    ctx.fillStyle = '#1F5A3D';
    ctx.font = '600 34px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Fresh Potted Plant', width / 2, photoY + photoH / 2);
    ctx.textAlign = 'left';
  }
  ctx.restore();

  // Price pill overlay
  const priceText = formatMoney(plant.listingPrice, settings.currencySymbol);
  ctx.font = '800 44px system-ui, -apple-system, sans-serif';
  const priceWidth = Math.max(220, ctx.measureText(priceText).width + 64);
  ctx.fillStyle = '#C86D51';
  drawRoundedRect(ctx, photoX + photoW - priceWidth - 24, photoY + photoH - 96, priceWidth, 72, 20);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.fillText(priceText, photoX + photoW - priceWidth / 2 - 24, photoY + photoH - 46);
  ctx.textAlign = 'left';

  // Details Card
  ctx.fillStyle = '#FFFFFF';
  drawRoundedRect(ctx, 48, 844, width - 96, 268, 28);
  ctx.fill();

  // Plant Name
  ctx.fillStyle = '#1A2620';
  ctx.font = '800 46px system-ui, -apple-system, sans-serif';
  const title = plant.name.length > 28 ? `${plant.name.slice(0, 27)}…` : plant.name;
  ctx.fillText(title, 84, 918);

  // Category & Pot size
  const metaText = `${plant.category}  •  ${plant.potSize} Pot`;
  ctx.fillStyle = '#2D7A53';
  ctx.font = '600 26px system-ui, -apple-system, sans-serif';
  ctx.fillText(metaText, 84, 964);

  // Optional notes
  if (plant.notes) {
    ctx.fillStyle = '#55665E';
    ctx.font = '400 24px system-ui, -apple-system, sans-serif';
    const noteLine = plant.notes.length > 56 ? `${plant.notes.slice(0, 55)}…` : plant.notes;
    ctx.fillText(noteLine, 84, 1014);
  }

  // Footer contact line
  ctx.fillStyle = '#73827A';
  ctx.font = '600 24px system-ui, -apple-system, sans-serif';
  const contactLine = settings.phoneNumber
    ? `Order via WhatsApp / Call: ${settings.phoneNumber}`
    : `Message us to reserve this plant!`;
  ctx.fillText(contactLine, 84, 1076);

  return canvas;
}

/**
 * Generates a PNG Data URL of the branded WhatsApp Plant Card (for live preview & native sharing).
 */
export async function generatePlantCardDataUrl(
  plant: PlantItem,
  settings: AppSettings,
): Promise<string> {
  const canvas = await renderPlantCardCanvas(plant, settings);
  return canvas.toDataURL('image/png', 0.95);
}

/**
 * Generates a clean, WhatsApp-ready plant price card PNG Blob.
 */
export async function generatePlantCardBlob(
  plant: PlantItem,
  settings: AppSettings,
): Promise<Blob> {
  const canvas = await renderPlantCardCanvas(plant, settings);
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Could not create card image.'));
      },
      'image/png',
      0.95,
    );
  });
}

function dataUrlToBlob(dataUrl: string): Blob {
  const [header, base64] = dataUrl.split(',');
  const mime = header.match(/data:(.*?);/)?.[1] || 'image/png';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

/**
 * Shares the generated Plant Card via:
 * 1. Native Android/iOS Share Sheet (Capacitor Filesystem + Share) when running inside the APK.
 * 2. Web Share API on mobile browsers.
 * 3. Direct PNG download fallback on desktop browsers.
 */
export async function shareOrDownloadPlantCard(
  plant: PlantItem,
  settings: AppSettings,
  preRenderedDataUrl?: string,
): Promise<'shared' | 'downloaded'> {
  const safeName = plant.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'plant';
  const fileName = `${safeName}-card.png`;
  const shareText = buildPlantShareText(plant, settings);

  // Native Android / iOS APK path
  if (Capacitor.isNativePlatform()) {
    const dataUrl = preRenderedDataUrl ?? (await generatePlantCardDataUrl(plant, settings));
    const base64Data = dataUrl.split(',')[1];
    const [{ Filesystem, Directory }, { Share }] = await Promise.all([
      import('@capacitor/filesystem'),
      import('@capacitor/share'),
    ]);

    const written = await Filesystem.writeFile({
      path: fileName,
      data: base64Data,
      directory: Directory.Cache,
    });

    await Share.share({
      title: plant.name,
      text: shareText,
      files: [written.uri],
      dialogTitle: 'Share Plant Card',
    });
    return 'shared';
  }

  // Web / PWA path
  const blob = preRenderedDataUrl
    ? dataUrlToBlob(preRenderedDataUrl)
    : await generatePlantCardBlob(plant, settings);
  const file = new File([blob], fileName, { type: 'image/png' });

  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    await navigator.share({
      title: plant.name,
      text: shareText,
      files: [file],
    });
    return 'shared';
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  return 'downloaded';
}
