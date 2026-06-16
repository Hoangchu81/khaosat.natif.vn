'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { api, formatVnd, clearSurveyToken, type Submission } from '@/lib/api';
import { NeedTypeLabel } from '@khaosat/shared';
import { WizardStepBar } from '@/components/survey/WizardStepBar';


const COMMITMENT_TEXT = `Thông qua việc cung cấp thông tin tại Phiếu khảo sát này, đơn vị đồng ý để Quỹ Đổi mới công nghệ quốc gia (NATIF) sử dụng các thông tin thu thập được nhằm phục vụ công tác tổng hợp, xây dựng kế hoạch hoạt động và kế hoạch tài trợ, hỗ trợ của Quỹ. Đơn vị tham gia cung cấp thông tin sẽ được Quỹ cập nhật, thông báo về các chương trình tài trợ, hỗ trợ sau khi được cơ quan có thẩm quyền phê duyệt.`;

export default function Step4Page() {
  const router = useRouter();
  const [submission, setSubmission] = useState<Submission | null>(null);
  const [loading, setLoading] = useState(true);
  const [committed, setCommitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [trackingCode, setTrackingCode] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api.submissions.me().then((s) => {
      setSubmission(s);
      if (s.status === 'SUBMITTED') {
        setSubmitted(true);
        setTrackingCode(s.trackingCode ?? '');
      }
    }).catch(() => {
      router.push('/survey');
    }).finally(() => setLoading(false));
  }, [router]);

  const handleSubmit = async () => {
    if (!submission || !committed) return;
    setSubmitting(true);
    setError('');
    try {
      const result = await api.submissions.submit(submission.id, true);
      setTrackingCode(result.trackingCode ?? '');
      clearSurveyToken();
      setSubmitted(true);
    } catch (e: unknown) {
      setError((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-500 animate-pulse">Đang tải…</p>
      </div>
    );
  }

  // Màn hình xác nhận nộp thành công
  if (submitted) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="bg-blue-800 text-white py-4 px-6">
          <div className="max-w-3xl mx-auto">
            <h1 className="text-lg font-bold">Khảo sát nhu cầu NATIF 2027</h1>
            <WizardStepBar currentStep={4} />
          </div>
        </div>
        <div className="max-w-3xl mx-auto px-4 py-12 text-center">
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-10 h-10 text-green-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M20 6L9 17l-5-5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-gray-800 mb-2">Đã gửi thông tin khảo sát!</h2>
          <p className="text-gray-600 mb-6">
            Quỹ Đổi mới công nghệ quốc gia đã ghi nhận thông tin khảo sát của quý đơn vị.
          </p>
          <div className="inline-block bg-blue-50 border-2 border-blue-200 rounded-xl px-8 py-4 mb-6">
            <p className="text-xs text-blue-600 font-semibold uppercase tracking-wide mb-1">Mã theo dõi hồ sơ</p>
            <p className="text-2xl font-bold font-mono text-blue-800">{trackingCode}</p>
            <p className="text-xs text-blue-500 mt-1">Lưu mã này để tra cứu trạng thái hồ sơ</p>
          </div>
          <div className="text-sm text-gray-500 space-y-1">
            <p>Đây là phiếu khảo sát nhu cầu phục vụ xây dựng kế hoạch năm 2027.</p>
            <p>Khi cần trao đổi, vui lòng liên hệ: <strong>Chuyên viên Đặng Thị Xuân Yến — 0974.694.385</strong></p>
            <p>Email: <a href="mailto:contact@natif.vn" className="text-blue-600 underline">contact@natif.vn</a></p>
          </div>
        </div>
      </div>
    );
  }

  const totalRateEstimate = (submission?.rateSupports ?? []).reduce(
    (sum, rs) => sum + BigInt(rs.loanSupportEstimate),
    BigInt(0),
  );

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header wizard */}
      <div className="bg-blue-800 text-white py-4 px-6">
        <div className="max-w-3xl mx-auto">
          <h1 className="text-lg font-bold">Khảo sát nhu cầu NATIF 2027</h1>
          <WizardStepBar currentStep={4} />
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 py-8">
        <h2 className="text-xl font-bold text-gray-800 mb-6">Bước 4 — Xem lại & Cam kết nộp hồ sơ</h2>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
            {error}
          </div>
        )}

        {/* Tóm tắt phiếu */}
        <div className="bg-white border border-gray-200 rounded-xl p-5 mb-6 space-y-4">
          <h3 className="text-sm font-bold text-gray-700">Tóm tắt nhu cầu khai báo</h3>

          {/* Nhu cầu chọn */}
          <div className="flex flex-wrap gap-2">
            {(submission?.needs ?? []).map((n) => (
              <span key={n} className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-medium">
                {NeedTypeLabel[n as keyof typeof NeedTypeLabel]}
              </span>
            ))}
          </div>

          {/* Nhánh 2.1 */}
          {(submission?.rateSupports?.length ?? 0) > 0 && (
            <div className="pt-2 border-t border-gray-100">
              <p className="text-xs font-semibold text-gray-600 mb-1.5">
                📊 Hỗ trợ lãi suất — {submission!.rateSupports.length} khoản vay
              </p>
              <div className="space-y-1">
                {submission!.rateSupports.map((rs) => (
                  <div key={rs.id} className="flex justify-between text-xs text-gray-600">
                    <span className="truncate max-w-xs">{rs.projectName}</span>
                    <span className="font-mono font-medium text-blue-700 ml-2 flex-shrink-0">
                      {formatVnd(rs.loanSupportEstimate)} đ
                    </span>
                  </div>
                ))}
              </div>
              <div className="flex justify-between text-sm font-bold text-gray-800 mt-1.5 pt-1.5 border-t border-gray-100">
                <span>Tổng:</span>
                <span className="text-blue-700 font-mono">{formatVnd(totalRateEstimate)} đ</span>
              </div>
            </div>
          )}

          {/* Nhánh 2.2 */}
          {(submission?.voucherProducts?.length ?? 0) > 0 && (
            <div className="pt-2 border-t border-gray-100">
              <p className="text-xs font-semibold text-gray-600 mb-1.5">
                🏆 Voucher hỗ trợ — {submission!.voucherProducts.length} sản phẩm
              </p>
              <ul className="space-y-1">
                {submission!.voucherProducts.map((p) => (
                  <li key={p.id} className="text-xs text-gray-600">
                    • {p.productName}
                    {p.productEligible && <span className="ml-1 text-green-600 font-medium">(Đủ điều kiện)</span>}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Nhánh 2.3 */}
          {(submission?.innovationTasks?.length ?? 0) > 0 && (
            <div className="pt-2 border-t border-gray-100">
              <p className="text-xs font-semibold text-gray-600 mb-1.5">
                🔬 Nhiệm vụ ĐMST — {submission!.innovationTasks.length} nhiệm vụ
              </p>
              <ul className="space-y-1">
                {submission!.innovationTasks.map((t) => (
                  <li key={t.id} className="text-xs text-gray-600">
                    • {t.taskName} — yêu cầu <span className="font-mono font-medium">{formatVnd(t.taskFundRequest)} đ</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Nhánh 2.4 */}
          {(submission?.innovationActivities?.length ?? 0) > 0 && (
            <div className="pt-2 border-t border-gray-100">
              <p className="text-xs font-semibold text-gray-600 mb-1.5">
                🌍 Hoạt động ĐMST — {submission!.innovationActivities.length} hoạt động
              </p>
              <ul className="space-y-1">
                {submission!.innovationActivities.map((a) => (
                  <li key={a.id} className="text-xs text-gray-600">
                    • {a.activityName} — yêu cầu <span className="font-mono font-medium">{formatVnd(a.activityFundRequest)} đ</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Cam kết pháp lý */}
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-5 mb-6">
          <h3 className="text-sm font-bold text-amber-800 mb-3">
            Phần C — Đồng ý cung cấp thông tin
          </h3>
          <div className="bg-white border border-amber-200 rounded-lg p-4 mb-4">
            <pre className="text-xs text-gray-700 whitespace-pre-wrap font-sans leading-relaxed">
              {COMMITMENT_TEXT}
            </pre>
          </div>
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={committed}
              onChange={(e) => setCommitted(e.target.checked)}
              className="mt-0.5 w-5 h-5 accent-blue-700 flex-shrink-0"
            />
            <span className="text-sm text-amber-900 font-medium">
              Tôi/Chúng tôi đồng ý cung cấp các thông tin trên cho Quỹ Đổi mới công nghệ quốc gia
              phục vụ công tác tổng hợp, xây dựng kế hoạch tài trợ, hỗ trợ.
            </span>
          </label>
        </div>

        <div className="flex justify-between">
          <button
            type="button"
            onClick={() => router.push('/survey/step3')}
            className="px-5 py-2 border border-gray-300 text-gray-600 rounded-lg hover:bg-gray-50 text-sm"
          >
            ← Quay lại
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={!committed || submitting}
            className={`px-8 py-2.5 rounded-lg font-semibold text-sm transition-colors ${
              committed && !submitting
                ? 'bg-green-600 text-white hover:bg-green-700'
                : 'bg-gray-200 text-gray-400 cursor-not-allowed'
            }`}
          >
            {submitting ? 'Đang gửi…' : 'Gửi thông tin khảo sát'}
          </button>
        </div>

        <p className="text-xs text-gray-400 text-center mt-4">
          Sau khi nộp, phiếu sẽ chuyển sang trạng thái "Đã nộp" và bạn không thể chỉnh sửa.
          Kiểm tra kỹ trước khi nhấn Nộp.
        </p>
      </div>
    </div>
  );
}
