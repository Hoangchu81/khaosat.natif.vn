import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags, ApiQuery } from '@nestjs/swagger';
import { CatalogService } from './catalog.service';

@ApiTags('catalog')
@Controller('catalog')
export class CatalogController {
  constructor(private catalogService: CatalogService) {}

  @ApiQuery({ name: 'type', required: true, description: 'Loại danh mục: PROVINCE, BANK, TECH_GROUP, TASK_TYPE, ACTIVITY_GROUP, BENEFICIARY, LOAN_PURPOSE, TASK_OUTPUT, FEEDBACK_TAG, FIELD_VSIC, FIELD_TT24, CONFIG' })
  @Get()
  findByType(@Query('type') type: string) {
    return this.catalogService.findByType(type);
  }
}
