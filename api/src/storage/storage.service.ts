import { Injectable, Logger } from '@nestjs/common';
import { S3Client, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { Upload } from '@aws-sdk/lib-storage';
import { extname } from 'path';
import { randomUUID } from 'crypto';
import { Readable } from 'stream';

@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);
  private readonly s3: S3Client;
  private readonly bucket: string;
  private readonly publicUrl: string;

  constructor() {
    this.bucket = process.env.S3_BUCKET ?? '';
    this.publicUrl = (process.env.S3_PUBLIC_URL ?? '').replace(/\/$/, '');

    this.s3 = new S3Client({
      region: process.env.S3_REGION ?? 'auto',
      ...(process.env.S3_ENDPOINT && { endpoint: process.env.S3_ENDPOINT }),
      credentials: {
        accessKeyId: process.env.S3_ACCESS_KEY_ID ?? '',
        secretAccessKey: process.env.S3_SECRET_ACCESS_KEY ?? '',
      },
      forcePathStyle: !!process.env.S3_ENDPOINT,
    });
  }

  async upload(
    buffer: Buffer,
    mimetype: string,
    originalname: string,
    folder: string,
  ): Promise<string> {
    const ext = extname(originalname) || this.extFromMime(mimetype);
    const key = `${folder}/${randomUUID()}${ext}`;

    const upload = new Upload({
      client: this.s3,
      params: {
        Bucket: this.bucket,
        Key: key,
        Body: Readable.from(buffer),
        ContentType: mimetype,
      },
    });

    await upload.done();
    return `${this.publicUrl}/${key}`;
  }

  async delete(url: string): Promise<void> {
    const key = url.replace(`${this.publicUrl}/`, '');
    if (!key || key === url) return;

    try {
      await this.s3.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: key }));
    } catch (err) {
      this.logger.warn(`Failed to delete S3 object ${key}: ${(err as Error).message}`);
    }
  }

  private extFromMime(mime: string): string {
    const map: Record<string, string> = {
      'image/jpeg': '.jpg',
      'image/png': '.png',
      'image/webp': '.webp',
      'image/gif': '.gif',
    };
    return map[mime] ?? '.jpg';
  }
}
