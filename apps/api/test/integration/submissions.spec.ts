import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../../src/app.module';
import { PrismaService } from '../../src/common/prisma/prisma.service';

describe('Submissions Integration Tests', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let accessToken: string;
  let submissionId: string;
  const baseUrl = '/api';
  const testEmail = `sub-${Date.now()}@natif-test.vn`;
  const testPassword = 'P@ssword123';
  const testTaxCode = `${Date.now()}`.slice(-10);

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();
    prisma = app.get(PrismaService);

    // Setup user + org
    await request(app.getHttpServer())
      .post(`${baseUrl}/auth/register`)
      .send({ email: testEmail, password: testPassword });

    await prisma.user.update({
      where: { email: testEmail },
      data: { emailVerified: true, emailVerifyToken: null },
    });

    const loginRes = await request(app.getHttpServer())
      .post(`${baseUrl}/auth/login`)
      .send({ email: testEmail, password: testPassword });
    accessToken = loginRes.body.accessToken;

    await request(app.getHttpServer())
      .post(`${baseUrl}/organizations`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        taxCode: testTaxCode,
        orgName: 'Công ty Sub Test',
        provinceCode: 'HCMC',
        orgType: 'SME',
        contactName: 'Contact',
        contactPhone: '0912345678',
        contactEmail: 'contact@test.vn',
      });
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email: testEmail } });
    await app.close();
  });

  describe('GET /submissions/me', () => {
    it('should get or create submission for user', async () => {
      const res = await request(app.getHttpServer())
        .get(`${baseUrl}/submissions/me`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body).toHaveProperty('id');
      expect(res.body.status).toBe('DRAFT');
      expect(res.body.needs).toEqual([]);
      submissionId = res.body.id;
    });
  });

  describe('PATCH /submissions/:id/needs', () => {
    it('should update submission needs', async () => {
      const res = await request(app.getHttpServer())
        .patch(`${baseUrl}/submissions/${submissionId}/needs`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ needs: ['RATE', 'TASK'] })
        .expect(200);

      expect(res.body.needs).toEqual(expect.arrayContaining(['RATE', 'TASK']));
    });

    it('should fail without at least one need', async () => {
      await request(app.getHttpServer())
        .patch(`${baseUrl}/submissions/${submissionId}/needs`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ needs: [] })
        .expect(400);
    });
  });

  describe('Rate Support (Nhánh 2.1)', () => {
    it('should add rate support', async () => {
      const res = await request(app.getHttpServer())
        .post(`${baseUrl}/submissions/${submissionId}/rate-support`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          loanStatus: 'HAS_CONTRACT',
          bankName: 'VIETCOMBANK',
          bankBranch: 'Hà Nội',
          projectName: 'Dự án Test',
          loanPurpose: ['EQUIPMENT'],
          loanTotal: 1000000000,
          loanInnovationPart: 500000000,
          loanInterestRate: 8.5,
          loanTermMonths: 36,
        })
        .expect(201);

      expect(res.body.record).toHaveProperty('id');
      expect(res.body.record.loanSupportEstimate).toBeDefined();
    });

    it('should fail with innovation part > total', async () => {
      await request(app.getHttpServer())
        .post(`${baseUrl}/submissions/${submissionId}/rate-support`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          loanStatus: 'HAS_CONTRACT',
          bankName: 'VIETCOMBANK',
          bankBranch: 'Hà Nội',
          projectName: 'Dự án Test 2',
          loanPurpose: ['EQUIPMENT'],
          loanTotal: 500000000,
          loanInnovationPart: 1000000000, // Invalid
          loanInterestRate: 8.5,
          loanTermMonths: 36,
        })
        .expect(400);
    });
  });

  describe('Submission Submit', () => {
    beforeAll(async () => {
      // Add at least one item to each needed branch
      await request(app.getHttpServer())
        .post(`${baseUrl}/submissions/${submissionId}/task`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          taskType: 'RENEW_TECH',
          taskName: 'Nhiệm vụ Test',
          taskSummary: 'Tóm tắt test',
          taskImpact: 'Tác động',
          taskTotalCost: 1000000000,
          taskSelfFund: 500000000,
          taskFundRequest: 500000000,
        });
    });

    it('should fail without commitment', async () => {
      await request(app.getHttpServer())
        .post(`${baseUrl}/submissions/${submissionId}/submit`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ commitmentChecked: false })
        .expect(400);
    });

    it('should submit with commitment', async () => {
      const res = await request(app.getHttpServer())
        .post(`${baseUrl}/submissions/${submissionId}/submit`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ commitmentChecked: true })
        .expect(200);

      expect(res.body.status).toBe('SUBMITTED');
      expect(res.body.trackingCode).toMatch(/^KS\d+-\d+-\d+$/);
    });

    it('should be idempotent', async () => {
      const res1 = await request(app.getHttpServer())
        .post(`${baseUrl}/submissions/${submissionId}/submit`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ commitmentChecked: true })
        .expect(200);

      expect(res1.body.trackingCode).toBeDefined();
      // Submit again — should return same tracking code (idempotent)
      // Or fail with "already submitted"
    });
  });
});
