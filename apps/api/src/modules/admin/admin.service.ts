import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';

export interface ListSubmissionsQuery {
  year?: number;
  status?: string;
  province?: string;
  need?: string;
  tag?: string;
  q?: string;
  limit?: number;
  offset?: number;
}

@Injectable()
export class AdminService {
  constructor(private prisma: PrismaService) {}

  async listSubmissions(query: ListSubmissionsQuery) {
    const { year = 2027, status, province, need, tag, q, limit = 50, offset = 0 } = query;
    const where: any = { surveyYear: year };
    if (status) where.status = status;
    if (province || q) {
      where.organization = { AND: [
        province ? { provinceCode: province } : {},
        q ? { OR: [{ taxCode: { contains: q } }, { orgName: { contains: q } }, { contactName: { contains: q } }] } : {},
      ].filter((x) => Object.keys(x).length > 0) };
    }
    if (need) where.needs = { has: need };
    if (tag) where.OR = [
      { rateSupports: { some: { tag } } },
      { voucherProducts: { some: { tag } } },
      { innovationTasks: { some: { tag } } },
      { innovationActivities: { some: { tag } } },
    ];

    const [total, submissions] = await Promise.all([
      this.prisma.submission.count({ where }),
      this.prisma.submission.findMany({
        where,
        include: { organization: true, rateSupports: true, voucherProducts: true, innovationTasks: true, innovationActivities: true },
        orderBy: { updatedAt: 'desc' },
        take: limit,
        skip: offset,
      }),
    ]);
    return { total, submissions };
  }

  async getSubmissionDetail(id: bigint) {
    return this.prisma.submission.findUnique({
      where: { id },
      include: { organization: true, rateSupports: true, voucherProducts: true, innovationTasks: true, innovationActivities: true },
    });
  }

  async updateSubmissionStatus(id: bigint, status: string) {
    const validStatuses = ['DRAFT', 'UNDER_REVIEW', 'ACCEPTED', 'REJECTED'];
    if (!validStatuses.includes(status)) throw new BadRequestException('Trạng thái không hợp lệ.');
    return this.prisma.submission.update({ where: { id }, data: { status: status as any }, include: { organization: true } });
  }

  async getAllForExport(year: number, statuses: string[] = ['SUBMITTED', 'UNDER_REVIEW', 'ACCEPTED']) {
    return this.prisma.submission.findMany({
      where: { surveyYear: year, status: { in: statuses as any } },
      include: { organization: true, rateSupports: true, voucherProducts: { where: { productEligible: true } }, innovationTasks: true, innovationActivities: true },
      orderBy: { createdAt: 'desc' },
    });
  }
}
