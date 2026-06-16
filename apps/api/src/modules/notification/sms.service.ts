import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class SmsService {
  private readonly logger = new Logger(SmsService.name);

  async sendConfirmationSms(phone: string, trackingCode: string): Promise<void> {
    // v1: no-op hoặc log chỉ
    // Integrate eSMS/Viettel qua ENV khi cần
    this.logger.log(`SMS to ${phone}: Xác nhận nộp hồ sơ. Mã theo dõi: ${trackingCode}`);
  }

  async sendStatusChangeSms(phone: string, newStatus: string): Promise<void> {
    this.logger.log(`SMS to ${phone}: Trạng thái hồ sơ: ${newStatus}`);
  }
}
