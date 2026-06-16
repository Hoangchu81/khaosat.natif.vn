import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../../src/app.module';
import { PrismaService } from '../../src/common/prisma/prisma.service';

describe('Auth Integration Tests', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const baseUrl = '/api';
  const testEmail = `test-${Date.now()}@natif-test.vn`;
  const testPassword = 'P@ssword123';

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email: { endsWith: '@natif-test.vn' } } });
    await app.close();
  });

  describe('POST /auth/register', () => {
    it('should register a new user with valid email and password', async () => {
      const res = await request(app.getHttpServer())
        .post(`${baseUrl}/auth/register`)
        .send({ email: testEmail, password: testPassword })
        .expect(201);

      expect(res.body).toHaveProperty('message');
      expect(res.body.message).toContain('xác thực');

      const user = await prisma.user.findUnique({ where: { email: testEmail } });
      expect(user).toBeDefined();
      expect(user?.emailVerified).toBe(false);
    });

    it('should fail with duplicate email', async () => {
      const res = await request(app.getHttpServer())
        .post(`${baseUrl}/auth/register`)
        .send({ email: testEmail, password: testPassword })
        .expect(409);

      expect(res.body.error).toContain('CONFLICT');
    });

    it('should fail with invalid email', async () => {
      await request(app.getHttpServer())
        .post(`${baseUrl}/auth/register`)
        .send({ email: 'not-an-email', password: testPassword })
        .expect(400);
    });

    it('should fail with weak password', async () => {
      await request(app.getHttpServer())
        .post(`${baseUrl}/auth/register`)
        .send({ email: `weak-${Date.now()}@natif-test.vn`, password: '123' })
        .expect(400);
    });
  });

  describe('POST /auth/login', () => {
    it('should login with correct credentials', async () => {
      await prisma.user.update({
        where: { email: testEmail },
        data: { emailVerified: true, emailVerifyToken: null },
      });

      const res = await request(app.getHttpServer())
        .post(`${baseUrl}/auth/login`)
        .send({ email: testEmail, password: testPassword })
        .expect(200);

      expect(res.body).toHaveProperty('accessToken');
      expect(res.body).toHaveProperty('refreshToken');
    });

    it('should fail with unverified email', async () => {
      const unverifiedEmail = `unverified-${Date.now()}@natif-test.vn`;
      await request(app.getHttpServer())
        .post(`${baseUrl}/auth/register`)
        .send({ email: unverifiedEmail, password: testPassword })
        .expect(201);

      const res = await request(app.getHttpServer())
        .post(`${baseUrl}/auth/login`)
        .send({ email: unverifiedEmail, password: testPassword })
        .expect(403);

      expect(res.body.error).toContain('xác thực email');
    });

    it('should fail with wrong password', async () => {
      await request(app.getHttpServer())
        .post(`${baseUrl}/auth/login`)
        .send({ email: testEmail, password: 'WrongPassword123' })
        .expect(401);
    });
  });

  describe('POST /auth/refresh', () => {
    let refreshToken: string;

    beforeAll(async () => {
      const res = await request(app.getHttpServer())
        .post(`${baseUrl}/auth/login`)
        .send({ email: testEmail, password: testPassword });
      refreshToken = res.body.refreshToken;
    });

    it('should refresh access token', async () => {
      const res = await request(app.getHttpServer())
        .post(`${baseUrl}/auth/refresh`)
        .send({ refreshToken })
        .expect(200);

      expect(res.body).toHaveProperty('accessToken');
      expect(res.body.accessToken).not.toEqual(refreshToken);
    });

    it('should fail with invalid refresh token', async () => {
      await request(app.getHttpServer())
        .post(`${baseUrl}/auth/refresh`)
        .send({ refreshToken: 'invalid-token' })
        .expect(401);
    });
  });

  describe('GET /auth/me', () => {
    let accessToken: string;

    beforeAll(async () => {
      const res = await request(app.getHttpServer())
        .post(`${baseUrl}/auth/login`)
        .send({ email: testEmail, password: testPassword });
      accessToken = res.body.accessToken;
    });

    it('should return current user info', async () => {
      const res = await request(app.getHttpServer())
        .get(`${baseUrl}/auth/me`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body).toHaveProperty('id');
      expect(res.body.email).toBe(testEmail);
    });

    it('should fail without token', async () => {
      await request(app.getHttpServer())
        .get(`${baseUrl}/auth/me`)
        .expect(401);
    });
  });
});
