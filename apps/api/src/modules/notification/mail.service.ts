import { Injectable, Logger } from '@nestjs/common';
import * as nodemailer from 'nodemailer';

@Injectable()
export class MailService {
  private transporter: nodemailer.Transporter;
  private readonly logger = new Logger(MailService.name);

  constructor() {
    const host = process.env.SMTP_HOST || 'localhost';
    const port = parseInt(process.env.SMTP_PORT ?? '587', 10);
    const secure = process.env.SMTP_SECURE === 'true';
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;
    const from = process.env.SMTP_FROM || 'noreply@khaosat.natif.vn';

    this.transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      auth: user && pass ? { user, pass } : undefined,
    });

    this.logger.log(`Mail service initialized: ${host}:${port}`);
  }

  async sendConfirmationEmail(email: string, trackingCode: string, orgName: string) {
    const html = `
      <h2>Xác nhận nộp hồ sơ khảo sát</h2>
      <p>Kính gửi ${orgName},</p>
      <p>Quỹ NATIF đã nhận được phiếu khảo sát nhu cầu của quý đơn vị.</p>
      <p><strong>Mã theo dõi:</strong> <code style="font-size:14px; font-weight:bold; background:#f0f0f0; padding:4px 8px;">${trackingCode}</code></p>
      <p>Vui lòng lưu mã này để tra cứu trạng thái hồ sơ.</p>
      <p>Cán bộ Quỹ NATIF sẽ xem xét hồ sơ trong vòng <strong>15 ngày làm việc</strong>.</p>
      <p>Liên hệ: <a href="mailto:info@natif.vn">info@natif.vn</a></p>
    `;

    try {
      await this.transporter.sendMail({
        from: process.env.SMTP_FROM || 'noreply@khaosat.natif.vn',
        to: email,
        subject: `Xác nhận nộp hồ sơ khảo sát NATIF 2027 — ${trackingCode}`,
        html,
      });
      this.logger.log(`Confirmation email sent to ${email}`);
    } catch (e) {
      this.logger.error(`Failed to send confirmation email to ${email}:`, e);
    }
  }

  async sendStatusChangeEmail(email: string, newStatus: string, orgName: string) {
    const statusLabel: Record<string, string> = {
      UNDER_REVIEW: 'Đang xét duyệt',
      ACCEPTED: 'Chấp thuận',
      REJECTED: 'Từ chối',
    };

    const html = `
      <h2>Thay đổi trạng thái hồ sơ</h2>
      <p>Kính gửi ${orgName},</p>
      <p>Trạng thái hồ sơ khảo sát của quý đơn vị đã được cập nhật thành: <strong>${statusLabel[newStatus] || newStatus}</strong></p>
      <p>Liên hệ: <a href="mailto:info@natif.vn">info@natif.vn</a> nếu cần hỗ trợ.</p>
    `;

    try {
      await this.transporter.sendMail({
        from: process.env.SMTP_FROM || 'noreply@khaosat.natif.vn',
        to: email,
        subject: `Cập nhật trạng thái hồ sơ NATIF 2027`,
        html,
      });
      this.logger.log(`Status change email sent to ${email}: ${newStatus}`);
    } catch (e) {
      this.logger.error(`Failed to send status change email to ${email}:`, e);
    }
  }
}
