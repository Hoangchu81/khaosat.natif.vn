'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { RateSupportSchema } from '@khaosat/shared';
import {
  calcLoanSupportEstimate, isLoanTermWarning,
  RATE_SUPPORT_PCT, RATE_SUPPORT_CAP, RATE_TERM_MAX_MONTHS,
} from '@khaosat/shared';
import type { z } from 'zod';
import { api, formatVnd, type Submission } from '@/lib/api';
import { VoucherSection } from '@/components/survey/VoucherSection';
import { InnovationTaskSection } from '@/components/survey/InnovationTaskSection';
import { InnovationActivitySection } from '@/components/survey/InnovationActivitySection';
import { WizardStepBar } from '@/components/survey/WizardStepBar';

type RateSupportForm = z.infer<typeof RateSupportSchema>;

// Danh sách ngân hàng mặc định (dùng tạm đến khi có API catalog)
const BANKS_DEFAULT = [
  { code: 'AGRIBANK', label: 'Ngân hàng NN & PTNT Việt Nam (Agribank)' },
  { code: 'VIETCOMBANK', label: 'Ngân hàng TMCP Ngoại Thương (Vietcombank)' },
  { code: 'BIDV', label: 'Ngân hàng TMCP Đầu tư & Phát triển (BIDV)' },
  { code: 'MB', label: 'Ngân hàng TMCP Quân đội (MB)' },
  { code: 'VPBANK', label: 'Ngân hàng TMCP Việt Nam Thịnh Vượng (VPBank)' },
  { code: 'TPBANK', label: 'Ngân hàng TMCP Tiên Phong (TPBank)' },
  { code: 'OTHER', label: 'Tổ chức tín dụng khác (ghi rõ)' },
];

// Mục đích sử dụng vốn vay (NĐ265 Đ6 k5)
const LOAN_PURPOSES = [
  { code: 'APPLY_TECH', label: 'Ứng dụng công nghệ mới' },
  { code: 'TRANSFER_TECH', label: 'Chuyển giao công nghệ' },
  { code: 'RENEW_TECH', label: 'Đổi mới công nghệ' },
  { code: 'INNOVATION', label: 'Đổi mới sáng tạo' },
];

function formatVndInput(val: string): string {
  const num = val.replace(/\D/g, '');
  if (!num) return '';
  return Number(num).toLocaleString('vi-VN');
}

function parseVndInput(val: string): number {
  return parseInt(val.replace(/\D/g, '') || '0', 10);
}

// ─── Component form thêm/sửa 1 khoản vay ───────────────────────────────

interface RateSupportFormPanelProps {
  onSave: (data: RateSupportForm) => Promise<void>;
  onCancel: () => void;
  defaultValues?: Partial<RateSupportForm>;
  saving: boolean;
}

function RateSupportFormPanel({ onSave, onCancel, defaultValues, saving }: RateSupportFormPanelProps) {
  const {
    register, handleSubmit, watch, control, setValue,
    formState: { errors },
  } = useForm<RateSupportForm>({
    resolver: zodResolver(RateSupportSchema),
    defaultValues: {
      loanStatus: 'HAS_CONTRACT',
      loanPurpose: [],
      loanTotal: 0,
      loanInnovationPart: 0,
      loanInterestRate: 0,
      loanTermMonths: 12,
      ...defaultValues,
    },
  });

  const [loanTotalStr, setLoanTotalStr] = useState(
    defaultValues?.loanTotal ? Number(defaultValues.loanTotal).toLocaleString('vi-VN') : '',
  );
  const [loanInnovStr, setLoanInnovStr] = useState(
    defaultValues?.loanInnovationPart ? Number(defaultValues.loanInnovationPart).toLocaleString('vi-VN') : '',
  );

  const loanStatus = watch('loanStatus');
  const bankName = watch('bankName');
  const loanTotal = watch('loanTotal');
  const loanInnovationPart = watch('loanInnovationPart');
  const loanInterestRate = watch('loanInterestRate');
  const loanTermMonths = watch('loanTermMonths');
  const loanPurpose = watch('loanPurpose');

  // Live preview
  const preview = (() => {
    if (!loanInnovationPart || !loanInterestRate || !loanTermMonths) return null;
    try {
      const est = calcLoanSupportEstimate(loanInnovationPart, loanInterestRate, loanTermMonths);
      const termCapped = loanTermMonths > RATE_TERM_MAX_MONTHS;
      const rateCapped = (loanInterestRate * RATE_SUPPORT_PCT) / 100 > RATE_SUPPORT_CAP;
      return { est, termCapped, rateCapped };
    } catch {
      return null;
    }
  })();

  const termWarning = isLoanTermWarning(loanTermMonths);
  const innovExceedsTotal = loanInnovationPart > loanTotal && loanTotal > 0;

  return (
    <form onSubmit={handleSubmit(onSave)} className="space-y-5">
      {/* Trạng thái khoản vay */}
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">
          B1. Trạng thái khoản vay <span className="text-red-500">*</span>
        </label>
        <div className="flex gap-4">
          {[
            { value: 'HAS_CONTRACT', label: 'Đã có hợp đồng cho vay' },
            { value: 'PLAN_2027', label: 'Dự kiến vay trong năm 2027' },
          ].map(({ value, label }) => (
            <label key={value} className="flex items-center gap-2 cursor-pointer">
              <input type="radio" value={value} {...register('loanStatus')} className="accent-blue-700" />
              <span className="text-sm">{label}</span>
            </label>
          ))}
        </div>
        {loanStatus === 'PLAN_2027' && (
          <div className="mt-2 p-2 bg-amber-50 border border-amber-300 rounded-lg text-xs text-amber-700">
            <strong>Lưu ý (R1 — NĐ268 Đ20.2b):</strong> Để được hỗ trợ lãi suất, doanh nghiệp phải có hợp đồng tín dụng hoặc văn bản chấp thuận cho vay đã ký với TCTD. Khoản vay dự kiến chưa đủ điều kiện giải ngân từ Quỹ.
          </div>
        )}
        {errors.loanStatus && <p className="text-red-500 text-xs mt-1">{errors.loanStatus.message}</p>}
      </div>

      {/* Thông tin hợp đồng (nếu HAS_CONTRACT) */}
      {loanStatus === 'HAS_CONTRACT' && (
        <div className="grid grid-cols-2 gap-4 p-3 bg-gray-50 rounded-lg border">
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">
              Số hợp đồng tín dụng <span className="text-red-500">*</span>
            </label>
            <input
              {...register('contractNumber')}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
              placeholder="VD: HD001/2025"
            />
            {errors.contractNumber && <p className="text-red-500 text-xs mt-1">{errors.contractNumber.message}</p>}
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Ngày ký</label>
            <input type="date" {...register('contractDate')} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Thời điểm giải ngân đầu tiên</label>
            <input type="date" {...register('loanFirstDisbursementDate')} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Dư nợ gốc đến thời điểm khảo sát (VNĐ)</label>
            <input type="number" min="0" {...register('loanOutstandingPrincipal', { setValueAs: (v) => v === '' || v == null ? undefined : Number(v) })} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" placeholder="VD: 1000000000" />
          </div>
        </div>
      )}

      {loanStatus === 'PLAN_2027' && (
        <div className="p-3 bg-gray-50 rounded-lg border">
          <label className="block text-xs font-semibold text-gray-600 mb-1">Dự kiến thời điểm ký hợp đồng</label>
          <input type="date" {...register('loanExpectedSignDate')} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
        </div>
      )}

      {/* Tổ chức tín dụng */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1">
            B2. Tổ chức tín dụng <span className="text-red-500">*</span>
          </label>
          <select
            {...register('bankName')}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white"
          >
            <option value="">— Chọn ngân hàng —</option>
            {BANKS_DEFAULT.map((b) => (
              <option key={b.code} value={b.code}>{b.label}</option>
            ))}
          </select>
          {errors.bankName && <p className="text-red-500 text-xs mt-1">{errors.bankName.message}</p>}
        </div>
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1">
            Chi nhánh <span className="text-red-500">*</span>
          </label>
          <input
            {...register('bankBranch')}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
            placeholder="VD: Chi nhánh Hà Nội"
          />
          {errors.bankBranch && <p className="text-red-500 text-xs mt-1">{errors.bankBranch.message}</p>}
        </div>
      </div>

      {bankName === 'OTHER' && (
        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1">
            Ghi rõ tên TCTD <span className="text-red-500">*</span>
          </label>
          <input
            {...register('bankNameOther')}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
            placeholder="Tên đầy đủ của tổ chức tín dụng"
          />
          {errors.bankNameOther && <p className="text-red-500 text-xs mt-1">{errors.bankNameOther.message}</p>}
        </div>
      )}

      {/* Tên dự án */}
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1">
          B3. Tên dự án / phương án đầu tư <span className="text-red-500">*</span>
        </label>
        <input
          {...register('projectName')}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
          placeholder="Tên dự án đầu tư ứng dụng/chuyển giao công nghệ"
        />
        {errors.projectName && <p className="text-red-500 text-xs mt-1">{errors.projectName.message}</p>}
      </div>

      {/* Mục đích sử dụng vốn */}
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">
          B4. Mục đích sử dụng vốn vay <span className="text-red-500">*</span>
          <span className="text-xs font-normal text-gray-500 ml-1">(NĐ265 Đ6 k5 — chọn tất cả phù hợp)</span>
        </label>
        <Controller
          name="loanPurpose"
          control={control}
          render={({ field }) => (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {LOAN_PURPOSES.map(({ code, label }) => {
                const checked = field.value?.includes(code) ?? false;
                return (
                  <label key={code} className="flex items-center gap-2 cursor-pointer p-2 border rounded-lg hover:bg-blue-50 text-sm">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) => {
                        const next = e.target.checked
                          ? [...(field.value ?? []), code]
                          : (field.value ?? []).filter((v) => v !== code);
                        field.onChange(next);
                      }}
                      className="accent-blue-700"
                    />
                    {label}
                  </label>
                );
              })}
            </div>
          )}
        />
        {(loanPurpose?.length ?? 0) === 0 && (
          <p className="text-xs text-gray-400 mt-1">Vui lòng chọn ít nhất 1 mục đích.</p>
        )}
        {errors.loanPurpose && <p className="text-red-500 text-xs mt-1">{errors.loanPurpose.message}</p>}
        <label className="block text-xs font-semibold text-gray-600 mt-3 mb-1">Mô tả tóm tắt mục đích sử dụng vốn</label>
        <textarea
          {...register('loanPurposeNote')}
          rows={2}
          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm resize-none"
          placeholder="Mô tả ngắn gọn vốn vay được dùng để làm gì"
        />
      </div>

      {/* Thông tin tài chính khoản vay */}
      <fieldset className="border border-gray-200 rounded-xl p-4 space-y-4">
        <legend className="text-sm font-bold text-gray-700 px-2">B5. Thông tin khoản vay</legend>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Tổng giá trị khoản vay */}
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">
              Tổng giá trị khoản vay (A) <span className="text-red-500">*</span>
              <span className="font-normal text-gray-400 ml-1">(VNĐ)</span>
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={loanTotalStr}
              onChange={(e) => {
                const raw = e.target.value.replace(/\D/g, '');
                setLoanTotalStr(raw ? Number(raw).toLocaleString('vi-VN') : '');
                setValue('loanTotal', parseVndInput(e.target.value), { shouldValidate: true });
              }}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm font-mono text-right"
              placeholder="0"
            />
            {errors.loanTotal && <p className="text-red-500 text-xs mt-1">{errors.loanTotal.message}</p>}
          </div>

          {/* Phần ĐMST */}
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">
              Phần vốn dành cho ĐMST (B) <span className="text-red-500">*</span>
              <span className="font-normal text-gray-400 ml-1">(VNĐ)</span>
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={loanInnovStr}
              onChange={(e) => {
                const raw = e.target.value.replace(/\D/g, '');
                setLoanInnovStr(raw ? Number(raw).toLocaleString('vi-VN') : '');
                setValue('loanInnovationPart', parseVndInput(e.target.value), { shouldValidate: true });
              }}
              className={`w-full px-3 py-2 border rounded-lg text-sm font-mono text-right ${
                innovExceedsTotal ? 'border-red-400 bg-red-50' : 'border-gray-300'
              }`}
              placeholder="0"
            />
            {innovExceedsTotal && (
              <p className="text-red-600 text-xs mt-1 font-medium">
                R3: Phần vốn ĐMST không được lớn hơn Tổng khoản vay. (NĐ265 Đ6 k5)
              </p>
            )}
            {errors.loanInnovationPart && (
              <p className="text-red-500 text-xs mt-1">{errors.loanInnovationPart.message}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Lãi suất */}
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">
              Lãi suất hợp đồng <span className="text-red-500">*</span>
              <span className="font-normal text-gray-400 ml-1">(%/năm)</span>
            </label>
            <input
              type="number"
              step="0.1"
              min={0}
              max={100}
              {...register('loanInterestRate', { valueAsNumber: true })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
              placeholder="VD: 8.5"
            />
            {errors.loanInterestRate && <p className="text-red-500 text-xs mt-1">{errors.loanInterestRate.message}</p>}
          </div>

          {/* Thời hạn */}
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">
              Thời hạn vay <span className="text-red-500">*</span>
              <span className="font-normal text-gray-400 ml-1">(tháng)</span>
            </label>
            <input
              type="number"
              min={1}
              {...register('loanTermMonths', { valueAsNumber: true })}
              className={`w-full px-3 py-2 border rounded-lg text-sm ${
                termWarning ? 'border-red-400 bg-red-50' : 'border-gray-300'
              }`}
              placeholder="VD: 36"
            />
            {termWarning && (
              <p className="text-red-600 text-xs mt-1 font-medium">
                R6: Thời hạn còn lại phải tối thiểu 12 tháng. (NĐ268 Đ21.1)
              </p>
            )}
            {errors.loanTermMonths && <p className="text-red-500 text-xs mt-1">{errors.loanTermMonths.message}</p>}
          </div>
        </div>
      </fieldset>

      {/* Preview tính toán */}
      {preview && !innovExceedsTotal && !termWarning && (
        <div className="p-4 bg-blue-50 border border-blue-200 rounded-xl">
          <p className="text-xs font-bold text-blue-800 mb-2 uppercase tracking-wide">
            Ước tính hỗ trợ lãi suất (xem trước)
          </p>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold text-blue-700">
              {formatVnd(preview.est)} đ
            </span>
          </div>
          <div className="text-xs text-blue-600 mt-1 space-y-0.5">
            <p>
              Lãi suất hỗ trợ = {RATE_SUPPORT_PCT}% × {loanInterestRate}%
              = {((loanInterestRate * RATE_SUPPORT_PCT) / 100).toFixed(2)}%/năm
              {preview.rateCapped && (
                <span className="text-amber-600 font-medium"> → áp trần {RATE_SUPPORT_CAP}%/năm</span>
              )}
            </p>
            <p>
              Thời gian hỗ trợ = {Math.min(loanTermMonths, RATE_TERM_MAX_MONTHS)} tháng
              {preview.termCapped && (
                <span className="text-amber-600 font-medium"> → áp trần {RATE_TERM_MAX_MONTHS} tháng</span>
              )}
            </p>
            <p className="text-gray-400 mt-1">
              * Đây là ước tính. Số tiền thực tế do Quỹ NATIF xác nhận sau khi xét duyệt hồ sơ.
            </p>
          </div>
        </div>
      )}

      <div className="flex justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="px-5 py-2 border border-gray-300 text-gray-600 rounded-lg text-sm hover:bg-gray-50"
        >
          Hủy
        </button>
        <button
          type="submit"
          disabled={saving || innovExceedsTotal || termWarning}
          className="px-6 py-2 bg-blue-700 text-white rounded-lg text-sm font-semibold hover:bg-blue-800 disabled:opacity-50"
        >
          {saving ? 'Đang lưu…' : 'Lưu khoản vay'}
        </button>
      </div>
    </form>
  );
}

// ─── Trang chính Step 3 ─────────────────────────────────────────────────

export default function Step3Page() {
  const router = useRouter();
  const [submission, setSubmission] = useState<Submission | null>(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [navigating, setNavigating] = useState(false);

  const reload = useCallback(async () => {
    const s = await api.submissions.me();
    setSubmission(s);
  }, []);

  useEffect(() => {
    api.submissions.me().then((s) => {
      setSubmission(s);
      // Nếu chưa chọn nhu cầu → quay step 2
      if (!s.needs || s.needs.length === 0) {
        router.push('/survey/step2');
      }
    }).catch(() => {
      router.push('/survey');
    }).finally(() => setLoading(false));
  }, [router]);

  const handleSaveRateSupport = async (data: z.infer<typeof RateSupportSchema>) => {
    if (!submission) return;
    setSaving(true);
    setError('');
    try {
        const result = editingId
        ? await api.submissions.updateRateSupport(submission.id, editingId, data)
        : await api.submissions.addRateSupport(submission.id, data);

      if (result.warnings?.length) {
        setError(result.warnings.join(' | '));
      }

      await reload();
      setShowForm(false);
      setEditingId(null);
    } catch (e: unknown) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (rsId: string) => {
    if (!submission) return;
    if (!confirm('Bạn có chắc muốn xóa dòng này?')) return;
    try {
      await api.submissions.deleteRateSupport(submission.id, rsId);
      await reload();
    } catch (e: unknown) {
      setError((e as Error).message);
    }
  };

  const handleNext = async () => {
    if (!submission) return;
    if (needsRate && (submission.rateSupports ?? []).length === 0) {
      setError('Nhánh Hỗ trợ lãi suất cần ít nhất 1 khoản vay trước khi tiếp tục.');
      return;
    }
    if (needsVoucher && (submission.voucherProducts ?? []).length === 0) {
      setError('Nhánh Voucher cần ít nhất 1 sản phẩm trước khi tiếp tục.');
      return;
    }
    if (needsTask && (submission.innovationTasks ?? []).length === 0) {
      setError('Nhánh Nhiệm vụ ĐMST cần ít nhất 1 nhiệm vụ trước khi tiếp tục.');
      return;
    }
    if (needsActivity && (submission.innovationActivities ?? []).length === 0) {
      setError('Nhánh Hoạt động ĐMST cần ít nhất 1 hoạt động trước khi tiếp tục.');
      return;
    }
    setNavigating(true);
    try {
      await api.submissions.saveDraft(submission.id);
      router.push('/survey/step4');
    } catch {
      router.push('/survey/step4');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-500 animate-pulse">Đang tải…</p>
      </div>
    );
  }

  const needsSet = new Set(submission?.needs ?? []);
  const needsRate = needsSet.has('RATE');
  const needsVoucher = needsSet.has('VOUCHER');
  const needsTask = needsSet.has('TASK');
  const needsActivity = needsSet.has('ACTIVITY');

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header wizard */}
      <div className="bg-blue-800 text-white py-4 px-6">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-lg font-bold">Khảo sát nhu cầu NATIF 2027</h1>
          <WizardStepBar currentStep={3} />
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-8">
        <h2 className="text-xl font-bold text-gray-800 mb-1">Bước 3 — Khai báo chi tiết</h2>
        <p className="text-sm text-gray-500 mb-6">
          Điền thông tin cho từng nhóm nhu cầu đã chọn. Dữ liệu được lưu nháp tự động.
        </p>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
            {error}
          </div>
        )}

        {/* ── Nhánh 2.1 Hỗ trợ lãi suất ── */}
        {needsRate && (
          <section className="mb-8">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-bold text-gray-800">
                  2.1 Hỗ trợ lãi suất vay
                </h3>
                <p className="text-xs text-gray-500">
                  Khai báo từng khoản vay. Mỗi khoản vay là 1 dòng độc lập.
                </p>
              </div>
              {!showForm && (
                <button
                  type="button"
                  onClick={() => { setShowForm(true); setEditingId(null); }}
                  className="flex items-center gap-1.5 px-4 py-2 bg-blue-700 text-white rounded-lg text-sm font-medium hover:bg-blue-800"
                >
                  + Thêm khoản vay
                </button>
              )}
            </div>

            {/* Danh sách khoản vay đã nhập */}
            {(submission?.rateSupports ?? []).length > 0 && (
              <div className="space-y-3 mb-4">
                {submission!.rateSupports.map((rs) => (
                  <div key={rs.id} className="bg-white border border-gray-200 rounded-xl p-4">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <p className="font-semibold text-gray-800 text-sm">{rs.projectName}</p>
                        <p className="text-xs text-gray-500 mt-0.5">
                          {rs.bankName === 'OTHER' ? rs.bankNameOther : rs.bankName} — {rs.bankBranch}
                        </p>
                        <div className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-xs text-gray-600">
                          <span>Tổng vay: <strong className="font-mono">{formatVnd(rs.loanTotal)} đ</strong></span>
                          <span>Phần ĐMST: <strong className="font-mono">{formatVnd(rs.loanInnovationPart)} đ</strong></span>
                          <span>Lãi suất: <strong>{rs.loanInterestRate}%/năm</strong></span>
                          <span>Thời hạn: <strong>{rs.loanTermMonths} tháng</strong></span>
                        </div>
                        <div className="mt-1 text-xs">
                          Hỗ trợ ước tính:{' '}
                          <span className="font-bold text-blue-700">{formatVnd(rs.loanSupportEstimate)} đ</span>
                        </div>
                      </div>
                      <div className="flex gap-2 ml-4">
                        <button
                          type="button"
                          onClick={() => { setEditingId(rs.id); setShowForm(true); }}
                          className="text-xs px-3 py-1 border border-gray-300 rounded-lg hover:bg-gray-50"
                        >
                          Sửa
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(rs.id)}
                          className="text-xs px-3 py-1 border border-red-200 text-red-600 rounded-lg hover:bg-red-50"
                        >
                          Xóa
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {(submission?.rateSupports ?? []).length === 0 && !showForm && (
              <div className="p-8 border-2 border-dashed border-gray-200 rounded-xl text-center text-gray-400 text-sm">
                Chưa có khoản vay nào. Nhấn "+ Thêm khoản vay" để bắt đầu.
              </div>
            )}

            {/* Form thêm/sửa */}
            {showForm && (
              <div className="bg-white border border-blue-200 rounded-xl p-5 shadow-sm">
                <h4 className="text-sm font-bold text-blue-800 mb-4">
                  {editingId ? 'Chỉnh sửa khoản vay' : 'Thêm khoản vay mới'}
                </h4>
                <RateSupportFormPanel
                  onSave={handleSaveRateSupport}
                  onCancel={() => { setShowForm(false); setEditingId(null); }}
                  saving={saving}
                  defaultValues={
                    editingId
                      ? (submission?.rateSupports ?? []).find((r) => r.id === editingId) as unknown as Partial<RateSupportForm>
                      : undefined
                  }
                />
              </div>
            )}
          </section>
        )}

        {/* ── Nhánh 2.2 Voucher ── */}
        {needsVoucher && submission && (
          <VoucherSection
            submission={submission}
            onReload={reload}
            onError={setError}
          />
        )}

        {/* ── Nhánh 2.3 Nhiệm vụ ĐMST ── */}
        {needsTask && submission && (
          <InnovationTaskSection
            submission={submission}
            onReload={reload}
            onError={setError}
          />
        )}

        {/* ── Nhánh 2.4 Hoạt động ĐMST ── */}
        {needsActivity && submission && (
          <InnovationActivitySection
            submission={submission}
            onReload={reload}
            onError={setError}
          />
        )}

        <div className="flex justify-between mt-8">
          <button
            type="button"
            onClick={() => router.push('/survey/step2')}
            className="px-5 py-2 border border-gray-300 text-gray-600 rounded-lg hover:bg-gray-50 text-sm"
          >
            ← Quay lại
          </button>
          <button
            type="button"
            onClick={handleNext}
            disabled={navigating}
            className="px-8 py-2.5 bg-blue-700 text-white rounded-lg font-semibold hover:bg-blue-800 disabled:opacity-50 transition-colors"
          >
            {navigating ? 'Đang lưu…' : 'Lưu & Tiếp tục →'}
          </button>
        </div>
      </div>
    </div>
  );
}
