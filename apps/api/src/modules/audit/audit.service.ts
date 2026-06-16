import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';

export interface AuditLogInput {
  actorUserId: bigint;
  action: string;
  entity: string;
  entityId?: bigint;
  detail?: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
}

@Injectable()
export class AuditService {
  constructor(private prisma: PrismaService) {}

  async log(input: AuditLogInput) {
    try {
      await this.prisma.auditLog.create({
        data: {
          actorUserId: input.actorUserId,
          action: input.action,
          entity: input.entity,
          entityId: input.entityId,
          detail: input.detail,
          ipAddress: input.ipAddress,
          userAgent: input.userAgent,
        },
      });
    } catch (e) {
      console.error('Audit log failed:', e);
    }
  }

  async getLogs(limit = 100, offset = 0) {
    return this.prisma.auditLog.findMany({
      take: limit,
      skip: offset,
      orderBy: { createdAt: 'desc' },
    });
  }
}
