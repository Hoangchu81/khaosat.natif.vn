/**
 * E2E test M4: Submission core + Nhánh 2.1 lãi suất
 * Luồng: login → GET /submissions/me → PATCH needs → POST rate-support → submit
 * Chạy với: pnpm --filter @khaosat/api test:e2e
 */
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/common/prisma/prisma.service';

describe('M4 — Submission core & nhánh 2.1 lãi suất (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let accessToken: string;
  let submissionId: string;
  let rateSupportId: string;

  const TEST_EMAIL = `test-m4-${Date.now()}@natif-test.vn`;
  const TEST_PASSWORD = 'P@ssword123';

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();
    prisma = app.get(PrismaService);

    // Tạo user và login nhanh (tái dùng logic từ M2)
    await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({ email: TEST_EMAIL, password: TEST_PASSWORD });

    const user = await prisma.user.findUnique({ where: { email: TEST_EMAIL } });
    await prisma.user.update({
      where: { email: TEST_EMAIL },
      data: { emailVerified: true, emailVerifyToken: null },
    });

    const loginRes = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: TEST_EMAIL, password: TEST_PASSWORD });
    accessToken = loginRes.body.accessToken;

    // Tạo hồ sơ tổ chức
    await request(app.getHttpServer())
      .post('/api/organizations')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        taxCode: `${Date.now()}`.slice(-10),
        orgName: 'Công ty Test M4',
        provinceCode: 'HANOI',
        addressDetail: '1 Đại Cồ Việt',
        orgType: 'STARTUP',
        contactName: 'Nguyễn M4',
        contactPhone: '0912345678',
        contactEmail: 'contact@m4-test.vn',
      });
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email: { endsWith: '@natif-test.vn' } } });
    await app.close();
  });

  // ─── GET /submissions/me ───

  it('GET /submissions/me → tạo mới DRAFT nếu chưa có', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/submissions/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(res.body.status).toBe('DRAFT');
    expect(res.body.needs).toEqual([]);
    submissionId = res.body.id;
  });

  it('GET /submissions/me lần 2 → trả cùng phiếu (idempotent)', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/submissions/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(res.body.id).toBe(submissionId);
  });

  // ─── Cập nhật needs ───

  it('PATCH /submissions/:id/needs không có needs → 400', async () => {
    await request(app.getHttpServer())
      .patch(`/api/submissions/${submissionId}/needs`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ needs: [] })
      .expect(400);
  });

  it('PATCH /submissions/:id/needs với RATE → 200', async () => {
    const res = await request(app.getHttpServer())
      .patch(`/api/submissions/${submissionId}/needs`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ needs: ['RATE'] })
      .expect(200);

    expect(res.body.needs).toContain('RATE');
  });

  // ─── Thêm khoản vay (nhánh 2.1) ───

  it('POST /submissions/:id/rate-support → 201 với dữ liệu hợp lệ', async () => {
    const res = await request(app.getHttpServer())
      .post(`/api/submissions/${submissionId}/rate-support`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        loanStatus: 'HAS_CONTRACT',
        contractNumber: 'HD001/2025',
        contractDate: '2025-01-15',
        bankName: 'VIETINBANK',
        bankBranch: 'Chi nhánh Hà Nội',
        projectName: 'Dự án đổi mới công nghệ sản xuất',
        loanPurpose: ['RENEW_TECH', 'EQUIPMENT'],
        loanTotal: 2_000_000_000,
        loanInnovationPart: 1_500_000_000,
        loanInterestRate: 9.5,
        loanTermMonths: 36,
      })
      .expect(201);

    expect(res.body.record).toBeDefined();
    expect(res.body.record.projectName).toBe('Dự án đổi mới công nghệ sản xuất');
    // Kiểm tra công thức: rate_eff = min(9.5*50/100, 6) = min(4.75, 6) = 4.75%
    // support = 1_500_000_000 * 0.0475 * 3 = 213_750_000
    expect(BigInt(res.body.record.loanSupportEstimate)).toBe(BigInt(213_750_000));
    rateSupportId = res.body.record.id;
  });

  it('POST /submissions/:id/rate-support lãi suất 14% → áp trần 6%', async () => {
    const res = await request(app.getHttpServer())
      .post(`/api/submissions/${submissionId}/rate-support`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        loanStatus: 'HAS_CONTRACT',
        contractNumber: 'HD002/2025',
        bankName: 'BIDV',
        bankBranch: 'Hội sở',
        projectName: 'Dự án chuyển giao công nghệ',
        loanPurpose: ['TRANSFER_TECH'],
        loanTotal: 1_000_000_000,
        loanInnovationPart: 1_000_000_000,
        loanInterestRate: 14,
        loanTermMonths: 12,
      })
      .expect(201);

    // rate_eff = min(14*50/100, 6) = min(7, 6) = 6%
    // support = 1_000_000_000 * 0.06 * 1 = 60_000_000
    expect(BigInt(res.body.record.loanSupportEstimate)).toBe(BigInt(60_000_000));
  });

  it('POST /submissions/:id/rate-support lãi suất 14% thời hạn 72 tháng → áp trần 60 tháng', async () => {
    const res = await request(app.getHttpServer())
      .post(`/api/submissions/${submissionId}/rate-support`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        loanStatus: 'HAS_CONTRACT',
        contractNumber: 'HD003/2025',
        bankName: 'AGRIBANK',
        bankBranch: 'TP.HCM',
        projectName: 'Dự án thời hạn dài',
        loanPurpose: ['INNOVATION'],
        loanTotal: 1_000_000_000,
        loanInnovationPart: 1_000_000_000,
        loanInterestRate: 10,
        loanTermMonths: 72,
      })
      .expect(201);

    // rate_eff = min(5, 6) = 5%, years_cap = 60/12 = 5
    // support = 1_000_000_000 * 0.05 * 5 = 250_000_000
    expect(BigInt(res.body.record.loanSupportEstimate)).toBe(BigInt(250_000_000));
  });

  // ─── Save draft ───

  it('POST /submissions/:id/save-draft → 201', async () => {
    const res = await request(app.getHttpServer())
      .post(`/api/submissions/${submissionId}/save-draft`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(201);

    expect(res.body.status).toBe('DRAFT');
  });

  // ─── GET submission ───

  it('GET /submissions/:id → trả đầy đủ rateSupports', async () => {
    const res = await request(app.getHttpServer())
      .get(`/api/submissions/${submissionId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(res.body.rateSupports.length).toBe(3);
  });

  // ─── DELETE rate support ───

  it('DELETE /submissions/:id/rate-support/:rsId → xóa thành công', async () => {
    const all = await request(app.getHttpServer())
      .get(`/api/submissions/${submissionId}`)
      .set('Authorization', `Bearer ${accessToken}`);

    const toDelete = all.body.rateSupports[2].id;
    await request(app.getHttpServer())
      .delete(`/api/submissions/${submissionId}/rate-support/${toDelete}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    const after = await request(app.getHttpServer())
      .get(`/api/submissions/${submissionId}`)
      .set('Authorization', `Bearer ${accessToken}`);
    expect(after.body.rateSupports.length).toBe(2);
  });

  // ─── Submit ───

  it('POST /submissions/:id/submit không có cam kết → 400', async () => {
    await request(app.getHttpServer())
      .post(`/api/submissions/${submissionId}/submit`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ commitmentChecked: false })
      .expect(400);
  });

  it('POST /submissions/:id/submit với cam kết → sinh tracking_code', async () => {
    const res = await request(app.getHttpServer())
      .post(`/api/submissions/${submissionId}/submit`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ commitmentChecked: true })
      .expect(201);

    expect(res.body.status).toBe('SUBMITTED');
    expect(res.body.trackingCode).toMatch(/^KS2027-/);
  });

  it('POST /submissions/:id/submit lần 2 → 409 (idempotent)', async () => {
    await request(app.getHttpServer())
      .post(`/api/submissions/${submissionId}/submit`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ commitmentChecked: true })
      .expect(409);
  });
});
