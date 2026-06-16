import { Module } from '@nestjs/common';
import { MailService } from './mail.service';
import { SmsService } from './sms.service';
import { NotificationService } from './notification.service';

@Module({
  providers: [MailService, SmsService, NotificationService],
  exports: [MailService, SmsService, NotificationService],
})
export class NotificationModule {}
