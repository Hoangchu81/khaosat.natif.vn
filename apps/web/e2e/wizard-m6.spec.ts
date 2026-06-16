import { test, expect } from '@playwright/test';

test.describe('M6 — Wizard hoàn chỉnh (e2e)', () => {
  let email: string;
  let password: string;

  test.beforeAll(() => {
    email = `test-m6-${Date.now()}@natif-test.vn`;
    password = 'P@ssword123';
  });

  test('Luồng hoàn chỉnh: Đăng ký → Step 1-4 → Nộp hồ sơ', async ({ page, context }) => {
    // ─── ĐĂNG KÝ ───
    await page.goto('/');
    await page.click('button:has-text("Đăng ký")');

    const emailInput = page.locator('input[type="email"]');
    const passwordInput = page.locator('input[type="password"]');
    await emailInput.fill(email);
    await passwordInput.fill(password);
    await page.click('button:has-text("Đăng ký")');

    // Xác thực email (mock)
    await page.goto(`/auth/verify-email?token=test`);
    // (Hoặc sử dụng API trực tiếp để bypass verify)

    // ─── ĐĂNG NHẬP ───
    await page.goto('/');
    await page.click('button:has-text("Đăng nhập")');
    await emailInput.fill(email);
    await passwordInput.fill(password);
    await page.click('button:has-text("Đăng nhập")');

    // Kiểm tra redirect đến /survey (step 1)
    await expect(page).toHaveURL(/survey$/);

    // ─── STEP 1 — Thông tin tổ chức ───
    await page.fill('input[placeholder*="Mã số thuế"]', `${Date.now()}`.slice(-10));
    await page.fill('input[placeholder*="Tên"]', 'Công ty Test M6');
    await page.select('select', 'HCMC');
    await page.fill('input[placeholder*="Liên hệ"]', 'Test Contact');
    await page.fill('input[placeholder*="Điện thoại"]', '0912345678');
    await page.fill('input[placeholder*="Email"]', 'test@m6.vn');
    await page.click('button:has-text("Lưu & Tiếp tục")');

    // ─── STEP 2 — Chọn nhu cầu ───
    await expect(page).toHaveURL(/step2$/);
    // Chọn tất cả 4 nhánh
    await page.click('label:has-text("Hỗ trợ lãi suất")');
    await page.click('label:has-text("Voucher")');
    await page.click('label:has-text("Nhiệm vụ ĐMST")');
    await page.click('label:has-text("Hoạt động ĐMST")');
    await page.click('button:has-text("Lưu & Tiếp tục")');

    // ─── STEP 3 — Khai báo chi tiết ───
    await expect(page).toHaveURL(/step3$/);

    // Kiểm tra WizardStepBar hiển thị step 3 active
    await expect(page.locator('text=Khai báo chi tiết')).toBeVisible();

    // Nhánh 2.1: Thêm 1 khoản vay
    await page.click('button:has-text("Thêm khoản vay")');
    await page.click('label:has-text("Đã có hợp đồng cho vay")');
    await page.fill('input[placeholder*="HD001"]', 'HD001/2026');
    await page.fill('input[placeholder*="Chi nhánh"]', 'Hà Nội');
    await page.select('select', 'VIETCOMBANK');
    await page.fill('input[placeholder*="Tên dự án"]', 'Dự án test M6');
    await page.click('label:has-text("Ứng dụng công nghệ mới")');
    await page.fill('input[placeholder*="1.000.000.000"]', '1000000000'); // Tổng vay
    await page.locator('input[placeholder*="1.000.000.000"]').nth(1).fill('500000000'); // Phần ĐMST
    await page.fill('input[type="number"]', '8.5'); // Lãi suất
    await page.locator('input[type="number"]').nth(1).fill('36'); // Thời hạn
    await page.click('button:has-text("Lưu khoản vay")');

    // Nhánh 2.2: Thêm 1 sản phẩm voucher
    await page.click('h3:has-text("Voucher")').then(h => h.locator('..').locator('button:has-text("Thêm")')).click();
    await page.click('label:has-text("Đơn vị cung cấp")');
    await page.fill('input[placeholder*="Tên sản phẩm"]', 'Sản phẩm test M6');
    await page.click('label:has-text("Công nghệ chiến lược")');
    await page.click('label:has-text("Có").nth(0)'); // hasLegal
    await page.click('label:has-text("Có").nth(1)'); // hasCommercialPlan
    await page.click('button:has-text("Lưu sản phẩm")');

    // File upload cho sản phẩm voucher
    const fileInput = page.locator('input[type="file"]').nth(0);
    // (Mock: không upload file thực, chỉ kiểm tra UI hiển thị)
    await expect(fileInput).toBeVisible();

    // Nhánh 2.3: Thêm 1 nhiệm vụ ĐMST
    await page.click('h3:has-text("Nhiệm vụ")').then(h => h.locator('..').locator('button:has-text("Thêm")')).click();
    await page.fill('input[placeholder*="Tên nhiệm vụ"]', 'Nhiệm vụ test M6');
    await page.fill('textarea', 'Mô tả nhiệm vụ test'); // taskSummary
    await page.fill('input[placeholder*="Tác động"]', 'Tác động test');
    await page.fill('input[placeholder*="1.000.000.000"]', '1000000000'); // taskTotalCost
    await page.locator('input[placeholder*="1.000.000.000"]').nth(1).fill('400000000'); // taskSelfFund
    await page.click('button:has-text("Lưu nhiệm vụ")');

    // Nhánh 2.4: Thêm 1 hoạt động ĐMST
    await page.click('h3:has-text("Hoạt động")').then(h => h.locator('..').locator('button:has-text("Thêm")')).click();
    await page.fill('input[placeholder*="Tên hoạt động"]', 'Hoạt động test M6');
    await page.click('label:has-text("Toàn quốc")'); // activityScope
    await page.click('label:has-text("SME")'); // beneficiary
    await page.fill('input[placeholder*="Số DNNVH"]', '10'); // kpiOrgsSupported
    await page.fill('input[placeholder*="1.000.000.000"]', '1000000000'); // activityTotalCost
    await page.locator('input[placeholder*="1.000.000.000"]').nth(1).fill('500000000'); // activitySelfFund
    await page.click('button:has-text("Lưu hoạt động")');

    // Kiểm tra cảnh báo validations (nếu có)
    await expect(page.locator('text=ước tính')).toBeVisible(); // Preview công thức

    // Next to step 4
    await page.click('button:has-text("Lưu & Tiếp tục")');

    // ─── STEP 4 — Cam kết & Nộp ───
    await expect(page).toHaveURL(/step4$/);

    // Kiểm tra WizardStepBar hiển thị step 4 active
    await expect(page.locator('text=Cam kết')).toBeVisible();

    // Kiểm tra summary hiển thị tất cả 4 nhánh
    await expect(page.locator('text=Hỗ trợ lãi suất')).toBeVisible();
    await expect(page.locator('text=Voucher')).toBeVisible();
    await expect(page.locator('text=Nhiệm vụ')).toBeVisible();
    await expect(page.locator('text=Hoạt động')).toBeVisible();

    // Kiểm tra commitment checkbox
    const commitCheckbox = page.locator('input[type="checkbox"]').nth(-1);
    expect(await commitCheckbox.isChecked()).toBe(false);
    await commitCheckbox.check();

    // Submit
    const submitBtn = page.locator('button:has-text("Nộp hồ sơ")');
    await expect(submitBtn).toBeEnabled();
    await submitBtn.click();

    // ─── SUCCESS SCREEN ───
    await expect(page.locator('text=Nộp hồ sơ thành công')).toBeVisible();
    const trackingCode = page.locator('text=KS').first();
    await expect(trackingCode).toBeVisible();

    // Kiểm tra mã tracking format
    const codeText = await trackingCode.textContent();
    expect(codeText).toMatch(/^KS\d+-\d+-\d+$/);
  });

  test('Khi chưa tích chọn Cam kết → Submit button bị disable', async ({ page }) => {
    // (Setup: đăng ký, qua các bước đến step 4)
    // ...
    // Giả sử đã ở step 4

    const submitBtn = page.locator('button:has-text("Nộp hồ sơ")');
    await expect(submitBtn).toBeDisabled();
  });

  test('WizardStepBar: Có thể quay lại từ step 4 → step 3 → step 2', async ({ page }) => {
    // (Setup: ở step 4)
    // ...

    // Click "← Quay lại"
    await page.click('button:has-text("← Quay lại")');
    await expect(page).toHaveURL(/step3$/);

    // Kiểm tra data được restore từ API (draft)
    await expect(page.locator('text=Hỗ trợ lãi suất')).toBeVisible();

    // Step 3 → Step 2
    await page.click('button:has-text("← Quay lại")');
    await expect(page).toHaveURL(/step2$/);

    // Step 2 → Step 1
    await page.click('button:has-text("← Quay lại")');
    await expect(page).toHaveURL(/survey$/);
  });
});
