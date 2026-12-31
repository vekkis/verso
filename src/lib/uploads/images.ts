import path from "path";
import fs from "fs/promises";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import exifr from "exifr";

const MAX_UPLOAD_BYTES = 15 * 1024 * 1024; // 15 MB
const FULL_MAX_PX = 1920;
const THUMB_MAX_PX = 480;
const ALLOWED_MIME = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/heic",
  "image/heif",
]);

export function getUploadDir(): string {
  return process.env.UPLOAD_DIR || path.resolve(process.cwd(), "data/uploads");
}

export function isValidUploadPath(relPath: string): boolean {
  return /^(full|thumb)\/[a-f0-9-]+\.webp$/i.test(relPath);
}

export interface SavedPhotoResult {
  filePath: string;
  thumbPath: string;
  width: number;
  height: number;
  sizeBytes: number;
  takenAt: Date;
}

export async function processAndSavePhoto(file: File): Promise<SavedPhotoResult> {
  if (!ALLOWED_MIME.has(file.type.toLowerCase()) && !file.type.startsWith("image/")) {
    throw new Error("Tiedoston on oltava kuva (JPEG, PNG, WebP tai HEIC).");
  }
  if (file.size === 0) {
    throw new Error("Kuvatiedosto on tyhjä.");
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error("Kuva on liian suuri (enintään 15 Mt).");
  }

  const inputBuffer = Buffer.from(await file.arrayBuffer());

  let takenAt = new Date();
  try {
    const exif = await exifr.parse(inputBuffer, ["DateTimeOriginal", "CreateDate"]);
    const rawDate = exif?.DateTimeOriginal ?? exif?.CreateDate;
    if (rawDate instanceof Date && !Number.isNaN(rawDate.getTime())) {
      takenAt = rawDate;
    }
  } catch {
    // Ignore EXIF parsing failures on stripped or unsupported images
  }

  const uploadDir = getUploadDir();
  const fullDir = path.join(uploadDir, "full");
  const thumbDir = path.join(uploadDir, "thumb");
  await fs.mkdir(fullDir, { recursive: true });
  await fs.mkdir(thumbDir, { recursive: true });

  const id = randomUUID();
  const filePath = `full/${id}.webp`;
  const thumbPath = `thumb/${id}.webp`;

  const fullResult = await sharp(inputBuffer)
    .rotate()
    .resize({
      width: FULL_MAX_PX,
      height: FULL_MAX_PX,
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: 82 })
    .toFile(path.join(uploadDir, filePath));

  await sharp(inputBuffer)
    .rotate()
    .resize({
      width: THUMB_MAX_PX,
      height: THUMB_MAX_PX,
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: 78 })
    .toFile(path.join(uploadDir, thumbPath));

  return {
    filePath,
    thumbPath,
    width: fullResult.width,
    height: fullResult.height,
    sizeBytes: fullResult.size,
    takenAt,
  };
}

export async function deletePhotoFiles(
  filePath: string,
  thumbPath: string
): Promise<void> {
  const uploadDir = getUploadDir();
  const targets = [filePath, thumbPath].filter(isValidUploadPath);
  await Promise.all(
    targets.map((rel) =>
      fs.unlink(path.join(uploadDir, rel)).catch(() => undefined)
    )
  );
}
