import { BadRequestException } from '@nestjs/common';
import { diskStorage } from 'multer';
import * as path from 'path';
import * as crypto from 'crypto';
import type { Request } from 'express';

const ALLOWED_MIME_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB

function makeMulterOptions(prefix: string) {
  return {
    storage: diskStorage({
      destination: (
        _req: Request,
        _file: Express.Multer.File,
        cb: (error: Error | null, destination: string) => void,
      ) => {
        cb(null, process.env.UPLOAD_DIR ?? '/var/www/khaosat/uploads');
      },
      filename: (
        _req: Request,
        file: Express.Multer.File,
        cb: (error: Error | null, filename: string) => void,
      ) => {
        const ext = path.extname(file.originalname).toLowerCase();
        cb(null, `${prefix}-${crypto.randomBytes(12).toString('hex')}${ext}`);
      },
    }),
    limits: { fileSize: MAX_FILE_SIZE_BYTES },
    fileFilter: (
      _req: Request,
      file: Express.Multer.File,
      cb: (error: Error | null, acceptFile: boolean) => void,
    ) => {
      if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
        cb(new BadRequestException('Chỉ chấp nhận PDF/JPG/PNG, dung lượng ≤ 5MB.'), false);
        return;
      }
      cb(null, true);
    },
  };
}

export const voucherDocMulterOptions = makeMulterOptions('voucher');

export const legalDocMulterOptions = makeMulterOptions('legal');
