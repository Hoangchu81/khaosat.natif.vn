# Hướng dẫn cài đặt & chạy dự án

## Yêu cầu
- Node.js 20 LTS — cài tại https://nodejs.org hoặc `nvm install 20`
- pnpm — `npm install -g pnpm`
- PostgreSQL 16 — chạy local hoặc Docker

## 1. Cài đặt dependencies

```bash
# Từ thư mục gốc khaosat-natif/
pnpm install
```

## 2. Cấu hình môi trường

```bash
cp .env.example .env
# Sửa: DATABASE_URL, JWT_SECRET, JWT_REFRESH_SECRET, SMTP_*, ORG_* trong .env
```

**Logo Setup:**
- Đặt file logo NATIF (SVG/PNG) tại: `apps/web/public/logo-natif.svg`
- Cập nhật `apps/web/src/lib/organization.ts` nếu cần đổi logo path hoặc thông tin quỹ

**Thông tin Quỹ NATIF:**
```
Quỹ Đổi Mới Công Nghệ Quốc Gia (NATIF)
Tầng 5, 113 Trần Duy Hưng, Phường Yên Hòa, Thành phố Hà Nội
Hotline: 0913-060-581
Email: contact@natif.vn
Website: https://natif.vn
```

## 3. Tạo database PostgreSQL

```sql
-- Chạy trong psql
CREATE EXTENSION IF NOT EXISTS citext;
CREATE DATABASE khaosat_natif;
CREATE USER khaosat WITH PASSWORD 'changeme';
GRANT ALL PRIVILEGES ON DATABASE khaosat_natif TO khaosat;
```

## 4. Migrate & Seed

```bash
# Generate Prisma client
pnpm db:generate

# Chạy migration
pnpm db:migrate

# Seed danh mục (34 tỉnh, NH, nhóm CN, CONFIG ngưỡng pháp lý…)
pnpm db:seed
```

Kết quả mong đợi: `Seeded 98 catalog items.`

## 4.5. Docker Development (Optional)

```bash
# Start all services (DB + API + Web + MailHog)
docker-compose up -d

# Logs
docker-compose logs -f

# Stop
docker-compose down
```

**Services:**
- Web: http://localhost:3000
- API: http://localhost:3001/api
- PostgreSQL: localhost:5432
- MailHog: http://localhost:8025

## 5. Chạy development

```bash
# Chạy API (NestJS, port 3001) và Web (Next.js, port 3000) cùng lúc
pnpm dev:api   # terminal 1
pnpm dev:web   # terminal 2
```

- API: http://localhost:3001/api
- Swagger docs: http://localhost:3001/api/docs
- Web: http://localhost:3000

## 6. Chạy tests

### Unit tests (công thức tài chính)

```bash
# Test shared package (schemas, formulas)
pnpm --filter @khaosat/shared test
```

### Integration tests (API + flows)

```bash
# Test auth, organizations, submissions, admin endpoints
pnpm --filter @khaosat/api test:integration
```

Test files: `apps/api/test/integration/*.spec.ts`

**Chạy scope cụ thể:**
```bash
# Chỉ test auth
pnpm --filter @khaosat/api test:integration -- auth.spec

# Chỉ test submissions
pnpm --filter @khaosat/api test:integration -- submissions.spec
```

**Cả unit + integration:**
```bash
pnpm --filter @khaosat/api test:all
```

### E2E tests (Playwright)

```bash
# Test workflow wizard (step 1 → 4 → submit)
pnpm --filter @khaosat/web test:e2e

# Xem báo cáo HTML
pnpm --filter @khaosat/web exec playwright show-report
```

### Chạy tất cả tests

```bash
pnpm test:all  # Tất cả unit + integration + e2e
```

## 6. Chạy unit tests (cũ)

```bash
# Test công thức tài chính và schema validation
pnpm --filter @khaosat/shared test
```

## Branding & Components

| File | Mô tả |
|---|---|
| `apps/web/src/lib/organization.ts` | Config NATIF info (name, address, phone, email, logo path) |
| `apps/web/src/components/AppHeader.tsx` | Header với logo + title (sticky top nav) |
| `apps/web/src/components/Footer.tsx` | Footer với logo, thông tin liên hệ, links |
| `apps/web/public/logo-natif.svg` | Logo Quỹ NATIF (cần tạo/upload) |

**Sử dụng:**
- Import `AppHeader` vào layout.tsx (hoặc per-page)
- Import `Footer` vào layout.tsx
- Sửa thông tin trong `organization.ts` nếu cần

## Cấu trúc thư mục

```
khaosat-natif/
├── apps/
│   ├── api/          # NestJS — backend
│   └── web/          # Next.js — frontend
├── packages/
│   └── shared/       # zod schemas, enums, công thức (dùng chung)
└── prisma/
    ├── schema.prisma # CSDL
    └── seed.ts       # Seed danh mục
```

## Deployment

**Local Docker:** `docker-compose up` — full stack with mock email, DB, API, web

**Production VPS:** See `DEPLOYMENT.md`
- Ubuntu 22.04 LTS
- Nginx (reverse proxy) + Let's Encrypt SSL
- PM2 (process manager) — auto-restart, clustering
- PostgreSQL 16
- Daily backups, monitoring, scaling guide

**Files:**
- `Dockerfile.api`, `Dockerfile.web` — multi-stage builds
- `docker-compose.yml` — local dev stack
- `nginx.conf` — reverse proxy + security headers
- `ecosystem.config.js` — PM2 config
- `khaosat.service` — systemd service file
- `DEPLOYMENT.md` — step-by-step guide

## Milestones

| Milestone | Nội dung |
|---|---|
| M1 ✅ | Monorepo, Prisma schema, seed, shared package |
| M2 ✅ | Auth JWT (register → email verify → login), forgot/reset password, Organization Phần 1, MST lookup mock, file upload legal doc |
| M3 | API auto-fill MST từ Cổng đăng ký DN quốc gia (cần API key thật — BusinessRegistryService interface đã sẵn sàng) |
| M4 ✅ | Submission core + nhánh 2.1 lãi suất (xem chi tiết bên dưới) |
| M5 ✅ | Nhánh 2.2 Voucher, 2.3 Nhiệm vụ ĐMST, 2.4 Hoạt động ĐMST (backend + frontend) |
| M6 ✅ | Hoàn thiện wizard (WizardStepBar, file upload Voucher, full step4 summary, Playwright e2e) |
| M7 ✅ | Admin dashboard + filter + Export Excel (exceljs, Biểu 3-2/2-1) |
| M8 ✅ | Notification (email/SMS), Audit log, Rate-limit |

## M7 — Admin endpoints + Export

| Method | Path | Mô tả | Quyền |
|---|---|---|---|
| GET | /api/admin/submissions | Danh sách phiếu, filter: `status, province, need, tag, q` | FUND_STAFF |
| GET | /api/admin/submissions/:id | Chi tiết 1 phiếu | FUND_STAFF |
| PATCH | /api/admin/submissions/:id/status | Đổi trạng thái | FUND_STAFF |
| GET | /api/admin/export?type=ALL\|RATE\|VOUCHER\|TASK\|ACTIVITY\|BIEU_3_2\|BIEU_2_1 | Xuất Excel | FUND_STAFF |

**Sheets trong Excel:**
- `HoTroLaiSuat`, `Voucher`, `NhiemVuDMST`, `HoatDongDMST`: phẳng, mỗi dòng = 1 nhu cầu
- `TongHop_TheoTag`: pivot group by tag, sum(fund_request)
- Định dạng tiền: `#,##0`

## M8 — Notification & Audit & Rate-limit

**Notification Module** (`apps/api/src/modules/notification/`):
- `MailService`: SMTP via Nodemailer. Methods: `sendConfirmationEmail()`, `sendStatusChangeEmail()`. Config: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`.
- `SmsService`: Stub (v1: no-op log; integrate eSMS/Viettel via ENV when ready).
- Integrate into `submissions.service.ts`: call `mailService.sendConfirmationEmail()` after `submitSubmission()`.

**Audit Module** (`apps/api/src/modules/audit/`):
- `AuditService`: log to `audit_log` table. Methods: `log(input)`, `getLogs()`.
- Integrate: call `auditService.log({userId, action: 'SUBMIT', entityType: 'SUBMISSION', ...})` in key endpoints.
- Actions tracked: `LOGIN`, `SUBMIT`, `VIEW_SUBMISSION`, `UPDATE_STATUS`, `EXPORT`.

**Rate-limit** (`apps/api/src/common/guards/`):
- `RateLimitGuard`: 10 requests/minute per IP. Apply globally or per-route.
- `AuthRateLimitGuard`: 5 login attempts/minute per IP. Apply to `POST /auth/login`.
- v1: in-memory Map. Upgrade to Redis in production.

**Integration steps (manual — to be done):**
1. Add `MailService`, `AuditService` to submissions.service.ts constructor.
2. Call `mailService.sendConfirmationEmail(org.contactEmail, trackingCode, org.orgName)` after `submitSubmission()`.
3. Call `auditService.log(...)` in key actions (submit, status change, export, etc.).
4. Add `@UseGuards(AuthRateLimitGuard)` to `POST /auth/login` in auth.controller.ts.

**.env variables (for M8):**
```
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
SMTP_FROM=noreply@khaosat.natif.vn
```

## M7 — Frontend pages

| Route | Mô tả |
|---|---|
| /admin | Dashboard: bảng phiếu, filter, export button |
| /admin/submissions/:id | Chi tiết phiếu (wip) |

## M2 — Auth endpoints

| Method | Path | Mô tả |
|---|---|---|
| POST | /api/auth/register | Đăng ký, gửi email verify |
| POST | /api/auth/verify-email | Xác thực email bằng token |
| GET  | /api/auth/verify-email?token=... | Verify từ link email |
| POST | /api/auth/resend-verification | Gửi lại email verify |
| POST | /api/auth/login | Đăng nhập (phải verify trước) |
| POST | /api/auth/refresh | Làm mới access token |
| POST | /api/auth/forgot-password | Yêu cầu reset password |
| POST | /api/auth/reset-password | Đặt lại mật khẩu |
| GET  | /api/auth/me | Thông tin user hiện tại |

## M4 — Submission endpoints

| Method | Path | Mô tả |
|---|---|---|
| GET  | /api/submissions/me?year=2027 | Lấy (hoặc tạo) phiếu DRAFT của user hiện tại |
| GET  | /api/submissions/:id | Chi tiết phiếu (kiểm tra ownership) |
| PATCH| /api/submissions/:id/needs | Cập nhật danh sách nhu cầu (Bước 2) |
| POST | /api/submissions/:id/save-draft | Lưu nháp |
| POST | /api/submissions/:id/rate-support | Thêm khoản vay hỗ trợ lãi suất |
| PATCH| /api/submissions/:id/rate-support/:rsId | Sửa khoản vay |
| DELETE| /api/submissions/:id/rate-support/:rsId | Xóa khoản vay |
| POST | /api/submissions/:id/submit | Nộp hồ sơ (sinh tracking_code, idempotent) |

## M4 — Frontend pages

| Route | Mô tả |
|---|---|
| /survey | Bước 1 — Hồ sơ tổ chức (MST auto-fill) |
| /survey/step2 | Bước 2 — Chọn nhóm nhu cầu (multi-select) |
| /survey/step3 | Bước 3 — Khai báo nhánh 2.1 lãi suất + live preview công thức |
| /survey/step4 | Bước 4 — Cam kết + Nộp hồ sơ + màn xác nhận tracking_code |

## M5 — Submission endpoints (nhánh 2.2–2.4)

| Method | Path | Mô tả |
|---|---|---|
| POST   | /api/submissions/:id/voucher         | Thêm sản phẩm voucher (SUPPLIER ≤3, V1) |
| PATCH  | /api/submissions/:id/voucher/:vpId   | Sửa sản phẩm voucher |
| DELETE | /api/submissions/:id/voucher/:vpId   | Xóa sản phẩm voucher |
| POST   | /api/submissions/:id/task            | Thêm nhiệm vụ ĐMST (C=A−B bắt buộc, T4) |
| PATCH  | /api/submissions/:id/task/:taskId    | Sửa nhiệm vụ ĐMST |
| DELETE | /api/submissions/:id/task/:taskId    | Xóa nhiệm vụ ĐMST |
| POST   | /api/submissions/:id/activity        | Thêm hoạt động ĐMST (C=A−B bắt buộc, A2) |
| PATCH  | /api/submissions/:id/activity/:actId | Sửa hoạt động ĐMST |
| DELETE | /api/submissions/:id/activity/:actId | Xóa hoạt động ĐMST |

## M5 — Frontend components

| File | Mô tả |
|---|---|
| `apps/web/src/components/survey/VoucherSection.tsx`          | Nhánh 2.2 — thêm/sửa/xóa sản phẩm, V1–V5 |
| `apps/web/src/components/survey/InnovationTaskSection.tsx`   | Nhánh 2.3 — thêm/sửa/xóa nhiệm vụ, T2–T5 |
| `apps/web/src/components/survey/InnovationActivitySection.tsx` | Nhánh 2.4 — thêm/sửa/xóa hoạt động, A1–A3 |

## M5 — E2E tests

```bash
pnpm --filter @khaosat/api test:e2e -- --testPathPattern=submission-m5
```

Bao gồm: V1 (max 3 SUPPLIER), V2/V4 (eligible flag), T4 (C=A−B task), A2 (C=A−B activity), PATCH/DELETE cho cả 3 nhánh.

## M6 — Frontend components

| File | Mô tả |
|---|---|
| `apps/web/src/components/survey/WizardStepBar.tsx` | Thanh tiến trình 4 bước (step 1-4) — active, done, pending |
| `apps/web/src/components/survey/FileUploadField.tsx` | Drag-drop input cho file upload (PDF/JPG/PNG ≤5MB) — dùng trong Voucher |

## M6 — Submission file upload endpoint

| Method | Path | Mô tả |
|---|---|---|
| POST | /api/submissions/:id/voucher/:vpId/upload?fileType={legal\|catalogue} | Tải lên file pháp lý/catalogue cho 1 sản phẩm Voucher (max 5 file, mỗi ≤5MB) |

## M6 — E2E testing (Playwright)

```bash
# Cài đặt Playwright browsers
pnpm --filter @khaosat/web exec playwright install

# Chạy e2e tests
pnpm --filter @khaosat/web test:e2e

# Xem báo cáo chi tiết
pnpm --filter @khaosat/web exec playwright show-report
```

Test file: `apps/web/e2e/wizard-m6.spec.ts` — kiểm tra luồng hoàn chỉnh Step 1 → 4 → submit, WizardStepBar, file upload, full summary.

## M2 — Organization endpoints

| Method | Path | Mô tả |
|---|---|---|
| POST | /api/organizations | Tạo hồ sơ tổ chức (Phần 1) |
| GET  | /api/organizations/me | Hồ sơ của người dùng đang đăng nhập |
| GET  | /api/organizations/lookup?taxCode=... | Auto-fill MST |
| GET  | /api/organizations/:id | Chi tiết hồ sơ |
| PUT  | /api/organizations/:id | Cập nhật hồ sơ |
| POST | /api/organizations/:id/legal-doc | Upload hồ sơ pháp lý (PDF/JPG/PNG ≤5MB) |
