import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../../src/app.module';
import { PrismaService } from '../../src/common/prisma/prisma.service';

describe('Organizations Integration Tests', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let accessToken: string;
  const baseUrl = '/api';
  const testEmail = `org-${Date.now()}@natif-test.vn`;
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

    // Setup: register and login user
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
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email: testEmail } });
    await app.close();
  });

  describe('POST /organizations', () => {
    it('should create organization with valid data', async () => {
      const res = await request(app.getHttpServer())
        .post(`${baseUrl}/organizations`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          taxCode: testTaxCode,
          orgName: 'Công ty Test NATIF',
          provinceCode: 'HCMC',
          orgType: 'STARTUP',
          contactName: 'Test Contact',
          contactPhone: '0912345678',
          contactEmail: 'contact@test.vn',
        })
        .expect(201);

      expect(res.body).toHaveProperty('id');
      expect(res.body.taxCode).toBe(testTaxCode);
      expect(res.body.orgName).toBe('Công ty Test NATIF');
    });

    it('should fail with duplicate tax code', async () => {
      await request(app.getHttpServer())
        .post(`${baseUrl}/organizations`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          taxCode: testTaxCode,
          orgName: 'Công ty Test 2',
          provinceCode: 'HANOI',
          orgType: 'SME',
          contactName: 'Contact 2',
          contactPhone: '0987654321',
          contactEmail: 'contact2@test.vn',
        })
        .expect(409);
    });

    it('should fail without auth', async () => {
      await request(app.getHttpServer())
        .post(`${baseUrl}/organizations`)
        .send({
          taxCode: '9999999999',
          orgName: 'Công ty No Auth',
          provinceCode: 'HCMC',
          orgType: 'STARTUP',
          contactName: 'Test',
          contactPhone: '0912345678',
          contactEmail: 'test@test.vn',
        })
        .expect(401);
    });
  });

  describe('GET /organizations/me', () => {
    it('should return user organization', async () => {
      const res = await request(app.getHttpServer())
        .get(`${baseUrl}/organizations/me`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body).toHaveProperty('id');
      expect(res.body.taxCode).toBe(testTaxCode);
    });
  });

  describe('PUT /organizations/me', () => {
    it('should update organization', async () => {
      const res = await request(app.getHttpServer())
        .put(`${baseUrl}/organizations/me`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          orgName: 'Công ty Test Updated',
          contactName: 'Updated Contact',
          contactPhone: '0911111111',
          contactEmail: 'updated@test.vn',
        })
        .expect(200);

      expect(res.body.orgName).toBe('Công ty Test Updated');
      expect(res.body.contactPhone).toBe('0911111111');
    });
  });

  describe('GET /organizations/lookup', () => {
    it('should lookup organization by tax code', async () => {
      const res = await request(app.getHttpServer())
        .get(`${baseUrl}/organizations/lookup?taxCode=${testTaxCode}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body).toHaveProperty('taxCode');
      expect(res.body.orgName).toBe('Công ty Test Updated');
    });

    it('should return null for non-existent tax code', async () => {
      const res = await request(app.getHttpServer())
        .get(`${baseUrl}/organizations/lookup?taxCode=0000000000`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body).toBeNull();
    });
  });
});
