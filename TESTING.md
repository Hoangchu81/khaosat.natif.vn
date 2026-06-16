# Testing Guide — Khảo sát NATIF 2027

## Overview

Dự án có **3 lớp test:**
1. **Unit Tests** — công thức, schema validation, logic riêng lẻ
2. **Integration Tests** — API endpoints, flows xuyên module
3. **E2E Tests** — wizard flow từ đầu đến cuối (Playwright)

## Unit Tests

**Đối tượng:** công thức tài chính, validation rules, helpers

**Chạy:**
```bash
pnpm --filter @khaosat/shared test
```

**Files:** `packages/shared/src/**/*.test.ts`

**Ví dụ:**
- `calcLoanSupportEstimate`: 3 cases (normal, capped rate, capped term)
- `validateCEqAMinusB`: pass + fail cases
- Zod schemas: invalid data → validation error

## Integration Tests

**Đối tượng:** API endpoints, database interactions, authorization

**Chạy tất cả:**
```bash
pnpm --filter @khaosat/api test:integration
```

**Chạy module cụ thể:**
```bash
pnpm --filter @khaosat/api test:integration -- auth.spec
pnpm --filter @khaosat/api test:integration -- organizations.spec
pnpm --filter @khaosat/api test:integration -- submissions.spec
pnpm --filter @khaosat/api test:integration -- admin.spec
```

### Test Coverage

| Module | Test File | Scenarios |
|---|---|---|
| **Auth** | `test/integration/auth.spec.ts` | register, login, refresh, /me, rate-limit |
| **Organizations** | `test/integration/organizations.spec.ts` | create, update, lookup, duplicate handling |
| **Submissions** | `test/integration/submissions.spec.ts` | get/me, update needs, add items, submit (idempotent) |
| **Admin** | `test/integration/admin.spec.ts` | list (filter), detail, status update, export |

### Key Test Patterns

**Auth + Setup:**
```typescript
// Mỗi test file tự setup: register → verify → login → get accessToken
beforeAll(async () => {
  await registerUser();
  await verifyEmail();
  accessToken = await login();
});
```

**Assertion:**
```typescript
expect(res.body).toHaveProperty('id');
expect(res.statusCode).toBe(200);
expect(res.body.status).toBe('SUBMITTED');
```

**Organization ID handling:**
```typescript
// Phiếu thuộc về org của user hiện tại
// Controller/Service validate ownership: `checkOwnership(submissionId, userId)`
```

## E2E Tests

**Đối tượng:** wizard flow (step 1 → 4), UI interactions, form validation

**Chạy:**
```bash
pnpm --filter @khaosat/web test:e2e
```

**Xem báo cáo:**
```bash
pnpm --filter @khaosat/web exec playwright show-report
```

**Files:** `apps/web/e2e/wizard-m6.spec.ts`

**Scenarios:**
- Full flow: register → step 1-4 → submit
- Validation: missing fields, invalid data
- Navigation: forward/back between steps
- Draft restoration (từ API)
- Success screen with tracking code

## Chạy Tất Cả

```bash
# Unit + Integration + E2E
pnpm test:all

# Or from root
pnpm --filter @khaosat/shared test
pnpm --filter @khaosat/api test:integration
pnpm --filter @khaosat/web test:e2e
```

## Database Setup

**Integration tests sử dụng database thực** (không mock):
- Mỗi test file có `beforeAll` clean-up
- Data bị xóa sau test
- Tests không ảnh hưởng nhau (tách email/taxCode)

**Ensure DATABASE_URL trỏ đúng:**
```bash
# Test database (recommended separate từ dev)
DATABASE_URL="postgresql://khaosat:password@localhost/khaosat_test"

# Hoặc share với dev (cẩn thận xóa data)
DATABASE_URL="postgresql://khaosat:password@localhost/khaosat_natif"
```

## CI/CD

Trong GitHub Actions (.github/workflows/test.yml):
```yaml
- name: Run unit tests
  run: pnpm --filter @khaosat/shared test

- name: Run integration tests
  run: pnpm --filter @khaosat/api test:integration
  env:
    DATABASE_URL: ${{ secrets.TEST_DATABASE_URL }}

- name: Run E2E tests
  run: pnpm --filter @khaosat/web test:e2e
```

## Debugging Tests

**Chạy 1 test riêng lẻ:**
```bash
pnpm --filter @khaosat/api test:integration -- auth.spec -t "should login"
```

**Watch mode:**
```bash
pnpm --filter @khaosat/api test:integration -- --watch
```

**Verbose output:**
```bash
pnpm --filter @khaosat/api test:integration -- --verbose
```

## Best Practices

1. **Tach data** — mỗi test dùng unique email/taxCode (`${Date.now()}`)
2. **Cleanup** — `afterAll(() => { ... deleteMany() ... })`
3. **Setup là part of test** — không tách setup files riêng
4. **Kiểm tra error** — không chỉ success path
5. **Assertion rõ** — kiểm tra field, status code, error message
6. **Comment scenarios** — giải thích edge cases

## Known Issues & Workarounds

**N/A** — hiện tại tất cả tests pass (setup lần đầu là cần DB + NODE_ENV=test)

Bổ sung issue ở đây khi phát hiện.
