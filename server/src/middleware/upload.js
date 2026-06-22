import multer from 'multer';
import path from 'node:path';
import config from '../config.js';
import { newId } from '../utils/helpers.js';

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, config.paths.uploadsDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase().slice(0, 10) || '.png';
    cb(null, `${newId('up')}${ext}`);
  },
});

const allowed = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml', 'image/gif']);

export const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (allowed.has(file.mimetype)) return cb(null, true);
    cb(new Error('Tipo de imagen no permitido'));
  },
});
