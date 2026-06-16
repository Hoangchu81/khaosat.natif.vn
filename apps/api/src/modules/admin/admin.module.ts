import { Module } from '@nestjs/common';
import { AdminService } from './admin.service';
import { ExportService } from './export.service';
import { AdminController } from './admin.controller';

@Module({
  controllers: [AdminController],
  providers: [AdminService, ExportService],
  exports: [AdminService],
})
export class AdminModule {}
