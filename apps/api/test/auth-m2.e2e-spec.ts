/**
 * E2E test M2: Đăng ký → Xác thực email → Đăng nhập → Tạo hồ sơ tổ chức
 * Chạy với: pnpm --filter @khaosat/api test:e2e
 * Yêu cầu: PostgreSQL test DB đã migrate (DATABASE_URL_TEST)
 */
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/common/prisma/prisma.service';

describe('M2 — Auth & Organization (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let accessToken: string;
  let verifyToken: string;

  const TEST_EMAIL = `test-m2-${Date.now()}@natif-test.vn`;
  const TEST_PASSWORD = 'P@ssword123';

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, transform: true }),
    );
    await app.init();

    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    // Cleanup test data
    await prisma.user.deleteMany({ where: { email: { endsWith: '@natif-test.vn' } } });
    await app.close();
  });

  // ─── Đăng ký ───

  it('POST /auth/register → 201 + gửi email xác thực', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({ email: TEST_EMAIL, password: TEST_PASSWORD })
      .expect(201);

    expect(res.body.message).toContain('email xác thực');

    // Lấy token từ DB để test (thay vì cần SMTP thật)
    const user = await prisma.user.findUnique({ where: { email: TEST_EMAIL } });
    expect(user).toBeTruthy();
    expect(user!.emailVerified).toBe(false);
    verifyToken = user!.emailVerifyToken!;
    expect(verifyToken).toBeTruthy();
  });

  it('POST /auth/register với email trùng → 409', async () => {
    await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({ email: TEST_EMAIL, password: TEST_PASSWORD })
      .expect(409);
  });

  // ─── Đăng nhập trước khi verify → bị chặn ───

  it('POST /auth/login với email chưa verify → 401', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: TEST_EMAIL, password: TEST_PASSWORD })
      .expect(401);

    expect(res.body.message).toContain('xác thực');
  });

  // ─── Xác thực email ───

  it('POST /auth/verify-email với token hợp lệ → 201', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/auth/verify-email')
      .send({ token: verifyToken })
      .expect(201);

    expect(res.body.message).toContain('thành công');

    const user = await prisma.user.findUnique({ where: { email: TEST_EMAIL } });
    expect(user!.emailVerified).toBe(true);
    expect(user!.emailVerifyToken).toBeNull();
  });

  it('POST /auth/verify-email với token đã dùng → 400', async () => {
    await request(app.getHttpServer())
      .post('/api/auth/verify-email')
      .send({ token: verifyToken })
      .expect(400);
  });

  // ─── Đăng nhập sau verify ───

  it('POST /auth/login sau verify → 201 + tokens', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: TEST_EMAIL, password: TEST_PASSWORD })
      .expect(201);

    expect(res.body.accessToken).toBeTruthy();
    expect(res.body.refreshToken).toBeTruthy();
    accessToken = res.body.accessToken;
  });

  it('GET /auth/me → 200 + user info', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(res.body.email).toBe(TEST_EMAIL);
    expect(res.body.role).toBe('ORG_USER');
  });

  // ─── Tạo hồ sơ tổ chức ───

  it('POST /organizations → 201 + hồ sơ tổ chức', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/organizations')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        taxCode: '9876543210',
        orgName: 'Công ty TNHH Test NATIF',
        provinceCode: 'HANOI',
        addressDetail: '1 Đại Cồ Việt',
        orgType: 'STARTUP',
        contactName: 'Nguyễn Test',
        contactPhone: '0912345678',
        contactEmail: 'contact@test-natif.vn',
      })
      .expect(201);

    expect(res.body.taxCode).toBe('9876543210');
    expect(res.body.orgName).toBe('Công ty TNHH Test NATIF');
  });

  it('POST /organizations với MST trùng → 409', async () => {
    await request(app.getHttpServer())
      .post('/api/organizations')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        taxCode: '9876543210',
        orgName: 'Công ty khác',
        provinceCode: 'HCMC',
        orgType: 'OTHER',
        contactName: 'Test',
        contactPhone: '0987654321',
        contactEmail: 'other@test.vn',
      })
      .expect(409);
  });

  it('GET /organizations/me → trả về hồ sơ đã tạo', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/organizations/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(res.body.taxCode).toBe('9876543210');
  });

  // ─── MST lookup ───

  it('GET /organizations/lookup?taxCode=0123456789 → mock data', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/organizations/lookup?taxCode=0123456789')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(res.body).not.toBeNull();
    expect(res.body.orgName).toBeTruthy();
  });

  // ─── Forgot/Reset password ───

  it('POST /auth/forgot-password → 201 (không lộ email có/không)', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/auth/forgot-password')
      .send({ email: TEST_EMAIL })
      .expect(201);

    expect(res.body.message).toBeTruthy();
  });

  it('POST /auth/forgot-password với email không tồn tại → cùng response 201', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/auth/forgot-password')
      .send({ email: 'nonexistent@test.vn' })
      .expect(201);

    expect(res.body.message).toBeTruthy();
  });
});
