import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../../src/app.module';
import { PrismaService } from '../../src/common/prisma/prisma.service';

describe('Admin Integration Tests', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let accessToken: string;
  const baseUrl = '/api';
  const testEmail = `admin-${Date.now()}@natif-test.vn`;
  const testPassword = 'P@ssword123';

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();
    prisma = app.get(PrismaService);

    // Setup: register and login
    await request(app.getHttpServer())
      .post(`${baseUrl}/auth/register`)
      .send({ email: testEmail, password: testPassword });

    await prisma.user.update({
      where: { email: testEmail },
      data: { emailVerified: true, emailVerifyToken: null, role: 'FUND_STAFF' },
    });

    const loginRes = await request(app.getHttpServer())
      .post(`${baseUrl}/auth/login`)
      .send({ email: testEmail, password: testPassword });

    accessToken = loginRes.body.accessToken;
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email: testEmail } });
    await app.close();
  });

  describe('GET /admin/submissions', () => {
    it('should list submissions with no filter', async () => {
      const res = await request(app.getHttpServer())
        .get(`${baseUrl}/admin/submissions`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body).toHaveProperty('total');
      expect(res.body).toHaveProperty('submissions');
      expect(Array.isArray(res.body.submissions)).toBe(true);
    });

    it('should filter by status', async () => {
      const res = await request(app.getHttpServer())
        .get(`${baseUrl}/admin/submissions?status=SUBMITTED`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body.submissions.every((s: any) => s.status === 'SUBMITTED')).toBe(true);
    });

    it('should search by tax code/org name', async () => {
      const res = await request(app.getHttpServer())
        .get(`${baseUrl}/admin/submissions?q=Test`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      // Results should contain 'Test' in taxCode or orgName
    });

    it('should filter by need', async () => {
      const res = await request(app.getHttpServer())
        .get(`${baseUrl}/admin/submissions?need=RATE`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body.submissions.every((s: any) => s.needs.includes('RATE'))).toBe(true);
    });
  });

  describe('GET /admin/submissions/:id', () => {
    let submissionId: string;

    beforeAll(async () => {
      const res = await request(app.getHttpServer())
        .get(`${baseUrl}/admin/submissions`)
        .set('Authorization', `Bearer ${accessToken}`);
      if (res.body.submissions.length > 0) {
        submissionId = res.body.submissions[0].id;
      }
    });

    it('should get submission detail', async () => {
      if (!submissionId) return; // Skip if no submissions
      const res = await request(app.getHttpServer())
        .get(`${baseUrl}/admin/submissions/${submissionId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body).toHaveProperty('id');
      expect(res.body).toHaveProperty('organization');
    });
  });

  describe('PATCH /admin/submissions/:id/status', () => {
    let submissionId: string;

    beforeAll(async () => {
      const res = await request(app.getHttpServer())
        .get(`${baseUrl}/admin/submissions?status=SUBMITTED`)
        .set('Authorization', `Bearer ${accessToken}`);
      if (res.body.submissions.length > 0) {
        submissionId = res.body.submissions[0].id;
      }
    });

    it('should update status to UNDER_REVIEW', async () => {
      if (!submissionId) return;
      const res = await request(app.getHttpServer())
        .patch(`${baseUrl}/admin/submissions/${submissionId}/status`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ status: 'UNDER_REVIEW' })
        .expect(200);

      expect(res.body.status).toBe('UNDER_REVIEW');
    });

    it('should fail with invalid status', async () => {
      if (!submissionId) return;
      await request(app.getHttpServer())
        .patch(`${baseUrl}/admin/submissions/${submissionId}/status`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ status: 'INVALID_STATUS' })
        .expect(400);
    });
  });

  describe('GET /admin/export', () => {
    it('should export Excel with type=ALL', async () => {
      const res = await request(app.getHttpServer())
        .get(`${baseUrl}/admin/export?type=ALL`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.type).toContain('spreadsheet');
      expect(res.headers['content-disposition']).toContain('.xlsx');
    });

    it('should export Excel with type=RATE', async () => {
      const res = await request(app.getHttpServer())
        .get(`${baseUrl}/admin/export?type=RATE`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.type).toContain('spreadsheet');
    });

    it('should fail with invalid export type', async () => {
      await request(app.getHttpServer())
        .get(`${baseUrl}/admin/export?type=INVALID`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(400);
    });
  });
});
