/**
 * E2E test M5: Nhánh 2.2 Voucher, 2.3 Nhiệm vụ ĐMST, 2.4 Hoạt động ĐMST
 * Chạy với: pnpm --filter @khaosat/api test:e2e
 */
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/common/prisma/prisma.service';

describe('M5 — Nhánh 2.2, 2.3, 2.4 (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let accessToken: string;
  let submissionId: string;

  const TEST_EMAIL = `test-m5-${Date.now()}@natif-test.vn`;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();
    prisma = app.get(PrismaService);

    await request(app.getHttpServer()).post('/api/auth/register').send({ email: TEST_EMAIL, password: 'P@ssword123' });
    await prisma.user.update({ where: { email: TEST_EMAIL }, data: { emailVerified: true, emailVerifyToken: null } });
    const loginRes = await request(app.getHttpServer()).post('/api/auth/login').send({ email: TEST_EMAIL, password: 'P@ssword123' });
    accessToken = loginRes.body.accessToken;

    await request(app.getHttpServer()).post('/api/organizations').set('Authorization', `Bearer ${accessToken}`).send({
      taxCode: `${Date.now()}`.slice(-10),
      orgName: 'Công ty Test M5',
      provinceCode: 'HCMC',
      orgType: 'STARTUP',
      contactName: 'Test M5',
      contactPhone: '0912345678',
      contactEmail: 'test@m5.vn',
    });

    const subRes = await request(app.getHttpServer()).get('/api/submissions/me').set('Authorization', `Bearer ${accessToken}`);
    submissionId = subRes.body.id;
    await request(app.getHttpServer()).patch(`/api/submissions/${submissionId}/needs`).set('Authorization', `Bearer ${accessToken}`)
      .send({ needs: ['VOUCHER', 'TASK', 'ACTIVITY'] });
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email: { endsWith: '@natif-test.vn' } } });
    await app.close();
  });

  // ─── Nhánh 2.2 Voucher ───

  describe('Voucher (V1–V4)', () => {
    it('POST /voucher — sản phẩm đủ điều kiện (V4)', async () => {
      const res = await request(app.getHttpServer())
        .post(`/api/submissions/${submissionId}/voucher`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          voucherRole: 'SUPPLIER',
          productIndex: 1,
          productName: 'Phần mềm quản lý chuỗi cung ứng AI',
          techPriorityGroup: ['STRATEGIC', 'HIGH_TECH'],
          productHasLegal: 'YES',
          productHasCommercialPlan: 'YES',
          productInnovationDesc: 'Ứng dụng AI phân tích dữ liệu chuỗi cung ứng thời gian thực',
        })
        .expect(201);

      expect(res.body.productEligible).toBe(true);
    });

    it('POST /voucher — sản phẩm chưa đủ điều kiện V2 (hasLegal=NO → eligible=false)', async () => {
      const res = await request(app.getHttpServer())
        .post(`/api/submissions/${submissionId}/voucher`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          voucherRole: 'SUPPLIER',
          productIndex: 2,
          productName: 'Robot hàn tự động',
          techPriorityGroup: ['NONE'],
          productHasLegal: 'NO',
        })
        .expect(201);

      expect(res.body.productEligible).toBe(false);
    });

    it('POST /voucher — sản phẩm thứ 3 (giới hạn tối đa)', async () => {
      await request(app.getHttpServer())
        .post(`/api/submissions/${submissionId}/voucher`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          voucherRole: 'SUPPLIER',
          productIndex: 3,
          productName: 'Thiết bị IoT nông nghiệp',
          techPriorityGroup: ['ENCOURAGED'],
          productHasLegal: 'YES',
          productHasCommercialPlan: 'YES',
        })
        .expect(201);
    });

    it('POST /voucher — thêm sản phẩm thứ 4 → bị chặn V1', async () => {
      await request(app.getHttpServer())
        .post(`/api/submissions/${submissionId}/voucher`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          voucherRole: 'SUPPLIER',
          productIndex: 4,
          productName: 'SP thứ 4',
          techPriorityGroup: ['NONE'],
          productHasLegal: 'YES',
          productHasCommercialPlan: 'YES',
        })
        .expect(400);
    });
  });

  // ─── Nhánh 2.3 Nhiệm vụ ĐMST ───

  describe('Nhiệm vụ ĐMST (T1–T5)', () => {
    let taskId: string;

    it('POST /task — C = A − B hợp lệ', async () => {
      const res = await request(app.getHttpServer())
        .post(`/api/submissions/${submissionId}/task`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          taskType: 'RENEW_TECH',
          taskName: 'Đổi mới dây chuyền sản xuất linh kiện điện tử',
          taskSummary: 'Nghiên cứu và ứng dụng công nghệ SMT thế hệ mới để nâng cao năng suất sản xuất linh kiện điện tử, giảm tỷ lệ lỗi từ 2% xuống dưới 0.5%.',
          taskOutputs: ['PROCESS_LINE', 'CERTIFIED_PRODUCT'],
          taskImpact: 'Tăng năng suất 30%, tạo thêm 50 việc làm kỹ thuật cao.',
          taskTotalCost: 5_000_000_000,
          taskSelfFund: 2_000_000_000,
          taskFundRequest: 3_000_000_000,
        })
        .expect(201);

      expect(BigInt(res.body.taskFundRequest)).toBe(BigInt(3_000_000_000));
      expect(res.body.tag).toBe('ND268_TASK_RENEW_TECH');
      taskId = res.body.id;
    });

    it('POST /task — C ≠ A − B → 400 (T4)', async () => {
      await request(app.getHttpServer())
        .post(`/api/submissions/${submissionId}/task`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          taskType: 'IP_DEV',
          taskName: 'Đăng ký bằng sáng chế',
          taskSummary: 'Phát triển và đăng ký bản quyền sở hữu trí tuệ.',
          taskImpact: 'Bảo vệ tài sản trí tuệ.',
          taskTotalCost: 500_000_000,
          taskSelfFund: 100_000_000,
          taskFundRequest: 450_000_000, // Sai: phải là 400_000_000
        })
        .expect(400);
    });

    it('PATCH /task/:id — cập nhật thành công', async () => {
      const res = await request(app.getHttpServer())
        .patch(`/api/submissions/${submissionId}/task/${taskId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          taskType: 'RENEW_TECH',
          taskName: 'Đổi mới dây chuyền sản xuất (cập nhật)',
          taskSummary: 'Phiên bản cập nhật.',
          taskImpact: 'Tác động nâng cao.',
          taskTotalCost: 5_000_000_000,
          taskSelfFund: 2_500_000_000,
          taskFundRequest: 2_500_000_000,
        })
        .expect(200);

      expect(res.body.taskName).toContain('cập nhật');
    });

    it('DELETE /task/:id — xóa thành công', async () => {
      const newTaskRes = await request(app.getHttpServer())
        .post(`/api/submissions/${submissionId}/task`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          taskType: 'STARTUP_SUPPORT',
          taskName: 'Nhiệm vụ tạm để xóa',
          taskSummary: 'Test delete.',
          taskImpact: 'N/A',
          taskTotalCost: 100_000_000,
          taskSelfFund: 0,
          taskFundRequest: 100_000_000,
        });

      await request(app.getHttpServer())
        .delete(`/api/submissions/${submissionId}/task/${newTaskRes.body.id}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);
    });
  });

  // ─── Nhánh 2.4 Hoạt động ĐMST ───

  describe('Hoạt động ĐMST (A1–A3)', () => {
    it('POST /activity — C = A − B hợp lệ', async () => {
      const res = await request(app.getHttpServer())
        .post(`/api/submissions/${submissionId}/activity`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          tag: 'ND265_K6_A',
          activityName: 'Khóa đào tạo chuyển đổi số cho SME',
          activityScope: 'NATIONAL',
          activityBeneficiaries: ['SME', 'STARTUP'],
          activityDesc: 'Tổ chức 4 khóa đào tạo, mỗi khóa 50 người, thời gian 3 ngày.',
          kpiOrgsSupported: 20,
          kpiParticipants: 200,
          kpiTechConnected: 10,
          activityTotalCost: 2_000_000_000,
          activitySelfFund: 500_000_000,
          activityFundRequest: 1_500_000_000,
        })
        .expect(201);

      expect(BigInt(res.body.activityFundRequest)).toBe(BigInt(1_500_000_000));
      expect(res.body.tag).toBe('ND265_K6_A');
    });

    it('POST /activity — C ≠ A − B → 400 (A2)', async () => {
      await request(app.getHttpServer())
        .post(`/api/submissions/${submissionId}/activity`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          tag: 'ND265_K6_BC',
          activityName: 'Hội thảo kết nối đổi mới',
          activityTotalCost: 1_000_000_000,
          activitySelfFund: 200_000_000,
          activityFundRequest: 900_000_000, // Sai: phải là 800_000_000
        })
        .expect(400);
    });

    it('POST /activity — nhiều nhóm (A1: ≥1 nhóm)', async () => {
      await request(app.getHttpServer())
        .post(`/api/submissions/${submissionId}/activity`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          tag: 'ND265_K6_DE',
          activityName: 'Techfest 2027 — Ngày hội ĐMST vùng',
          activityScope: 'REGIONAL',
          activityBeneficiaries: ['STARTUP', 'STUDENT'],
          kpiParticipants: 1000,
          activityTotalCost: 3_000_000_000,
          activitySelfFund: 1_000_000_000,
          activityFundRequest: 2_000_000_000,
        })
        .expect(201);
    });

    it('GET /submissions/:id → đủ 3 nhánh có dữ liệu', async () => {
      const res = await request(app.getHttpServer())
        .get(`/api/submissions/${submissionId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body.voucherProducts.length).toBe(3);
      expect(res.body.innovationTasks.length).toBeGreaterThanOrEqual(1);
      expect(res.body.innovationActivities.length).toBe(2);
    });
  });
});
