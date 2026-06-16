import { Injectable, ConflictException, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { BusinessRegistryService } from './business-registry.service';
import { CreateOrganizationDto } from './dto/create-organization.dto';
import { UpdateOrganizationDto } from './dto/update-organization.dto';

@Injectable()
export class OrganizationsService {
  constructor(
    private prisma: PrismaService,
    private registry: BusinessRegistryService,
  ) {}

  async create(userId: bigint, dto: CreateOrganizationDto) {
    const existing = await this.prisma.organization.findUnique({
      where: { taxCode: dto.taxCode },
    });
    if (existing) {
      throw new ConflictException('Mã số thuế đã tồn tại trên hệ thống.');
    }
    const org = await this.prisma.organization.create({
      data: { ...dto, ownerUserId: userId },
    });

    await this.prisma.auditLog.create({
      data: {
        actorUserId: userId,
        action: 'CREATE_ORG',
        entity: 'organization',
        entityId: org.id,
        detail: { taxCode: dto.taxCode },
      },
    });

    return org;
  }

  async findByOwner(userId: bigint) {
    return this.prisma.organization.findFirst({
      where: { ownerUserId: userId },
    });
  }

  async findById(id: bigint) {
    const org = await this.prisma.organization.findUnique({ where: { id } });
    if (!org) throw new NotFoundException('Không tìm thấy hồ sơ tổ chức.');
    return org;
  }

  async update(id: bigint, userId: bigint, dto: UpdateOrganizationDto) {
    const org = await this.prisma.organization.findFirst({
      where: { id, ownerUserId: userId },
    });
    if (!org) throw new NotFoundException('Không tìm thấy hồ sơ tổ chức.');
    return this.prisma.organization.update({ where: { id }, data: dto });
  }

  async setLegalDocPath(id: bigint, userId: bigint, legalDocPath: string) {
    const org = await this.prisma.organization.findFirst({
      where: { id, ownerUserId: userId },
    });
    if (!org) throw new ForbiddenException('Không có quyền cập nhật hồ sơ này.');
    return this.prisma.organization.update({ where: { id }, data: { legalDocPath } });
  }

  /**
   * Tra cứu MST — kết hợp local DB + Cổng ĐKDN.
   * Trả về thông tin nếu tìm thấy, null nếu không có.
   */
  async lookupTaxCode(taxCode: string) {
    // Ưu tiên local DB (đã có hồ sơ)
    const localOrg = await this.prisma.organization.findUnique({ where: { taxCode } });
    if (localOrg) {
      return {
        taxCode,
        orgName: localOrg.orgName,
        addressDetail: localOrg.addressDetail,
        provinceCode: localOrg.provinceCode,
        source: 'local_db' as const,
        alreadyRegistered: true,
      };
    }

    // Gọi Cổng ĐKDN quốc gia (mock nếu chưa có key)
    const result = await this.registry.lookup(taxCode);
    if (!result) return null;
    return { ...result, alreadyRegistered: false };
  }
}
