import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import multer from 'multer';

const uploadsDir = fileURLToPath(new URL('../uploads/', import.meta.url));
fs.mkdirSync(uploadsDir, { recursive: true });

const ALLOWED_MIME_EXT = new Map([
  ['image/jpeg', ['.jpg', '.jpeg']],
  ['image/png', ['.png']],
  ['image/webp', ['.webp']]
]);

const storage = multer.diskStorage({
  destination: uploadsDir,
  filename: (req, file, done) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const safeExt = ALLOWED_MIME_EXT.get(file.mimetype)?.includes(ext)
      ? ext
      : ALLOWED_MIME_EXT.get(file.mimetype)?.[0] || '.jpg';
    done(null, `${crypto.randomUUID()}${safeExt}`);
  }
});

export default multer({
  storage,
  limits: { fileSize: 4 * 1024 * 1024 },
  fileFilter: (req, file, done) => {
    const allowedExts = ALLOWED_MIME_EXT.get(file.mimetype);
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (!allowedExts || (ext && !allowedExts.includes(ext))) {
      return done(
        Object.assign(new Error('Upload a valid JPG, PNG, or WebP image'), { status: 400 })
      );
    }
    return done(null, true);
  }
});
