import { PDFDocument } from 'pdf-lib';
import sharp from 'sharp';
import path from 'path';
import fs from 'fs/promises';
import { PREVIEWS_DIR } from '../config/multer.js';
import { v4 as uuidv4 } from 'uuid';

/**
 * Generate preview image from PDF file
 * @param pdfPath - Full path to PDF file
 * @returns Path to generated preview image (relative to uploads directory)
 */
export async function generatePDFPreview(pdfPath: string): Promise<string | null> {
  try {
    // Read PDF file
    const pdfBytes = await fs.readFile(pdfPath);
    const pdfDoc = await PDFDocument.load(pdfBytes);

    // Get first page
    const pages = pdfDoc.getPages();
    if (pages.length === 0) {
      return null;
    }

    // For now, just return null as PDF preview generation requires additional setup
    // In production, you would use pdf-to-image or similar library
    return null;
  } catch (error) {
    console.error('Error generating PDF preview:', error);
    return null;
  }
}

/**
 * Generate thumbnail for image
 * @param imagePath - Full path to image file
 * @returns Path to generated thumbnail (relative to uploads directory)
 */
export async function generateImageThumbnail(imagePath: string): Promise<string | null> {
  try {
    const thumbnailName = `thumb_${uuidv4()}.jpg`;
    const thumbnailPath = path.join(PREVIEWS_DIR, thumbnailName);

    await sharp(imagePath)
      .resize(300, 300, {
        fit: 'inside',
        withoutEnlargement: true,
      })
      .jpeg({ quality: 80 })
      .toFile(thumbnailPath);

    return `previews/${thumbnailName}`;
  } catch (error) {
    console.error('Error generating image thumbnail:', error);
    return null;
  }
}

/**
 * Get relative path for file storage
 */
export function getRelativePath(fullPath: string, uploadsDir: string): string {
  return path.relative(uploadsDir, fullPath).replace(/\\/g, '/');
}
