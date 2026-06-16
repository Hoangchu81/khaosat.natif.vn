import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';

@Injectable()
export class CatalogService {
  constructor(private prisma: PrismaService) {}

  async findByType(type: string) {
    return this.prisma.catalog.findMany({
      where: { type, isActive: true },
      orderBy: { sortOrder: 'asc' },
    });
  }

  async getConfig(code: string) {
    return this.prisma.catalog.findUnique({
      where: { type_code: { type: 'CONFIG', code } },
    });
  }

  async getAllConfigs() {
    return this.prisma.catalog.findMany({
      where: { type: 'CONFIG', isActive: true },
    });
  }
}
