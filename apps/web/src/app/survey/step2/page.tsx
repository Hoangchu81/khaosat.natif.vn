'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { api, type Submission } from '@/lib/api';
import { NeedTypeLabel } from '@khaosat/shared';
import { WizardStepBar } from '@/components/survey/WizardStepBar';

const NEED_DESCRIPTIONS: Record<string, string> = {
  RATE: 'Doanh nghiệp có khoản vay hoặc dự kiến vay vốn tại TCTD để đầu tư ứng dụng/chuyển giao/đổi mới công nghệ. Quỹ hỗ trợ tối đa 50% lãi suất, không quá 6%/năm, trong 5 năm. (NĐ268 Đ20–21)',
  VOUCHER: 'Doanh nghiệp sản xuất sản phẩm mới/dịch vụ mới ĐMST (đã có giấy phép lưu hành + phương án TM), hoặc doanh nghiệp muốn mua sản phẩm/dịch vụ ĐMST. Tối đa 3 SP/năm tài chính. (NĐ268 Đ23)',
  TASK: 'Doanh nghiệp đề xuất nhiệm vụ nghiên cứu ứng dụng CN, đổi mới CN, phát triển SHTT, nâng cao NSCL, hỗ trợ KNST. Quỹ đồng tài trợ (C = A − B). (NĐ268, NĐ265 Đ6)',
  ACTIVITY: 'Doanh nghiệp/tổ chức tham gia các hoạt động hỗ trợ hệ sinh thái ĐMST: đào tạo, kết nối, tư vấn, xúc tiến, v.v. (NĐ265 Đ6 k6 a–i)',
};

export default function Step2Page() {
  const router = useRouter();
  const [submission, setSubmission] = useState<Submission | null>(null);
  const [selectedNeeds, setSelectedNeeds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.submissions.me().then((s) => {
      setSubmission(s);
      setSelectedNeeds(s.needs ?? []);
    }).catch(() => {
      router.push('/survey');
    }).finally(() => setLoading(false));
  }, [router]);

  const toggle = (need: string) => {
    setSelectedNeeds((prev) =>
      prev.includes(need) ? prev.filter((n) => n !== need) : [...prev, need],
    );
  };

  const handleNext = async () => {
    if (selectedNeeds.length === 0) {
      setError('Vui lòng chọn ít nhất 1 nhóm nhu cầu.');
      return;
    }
    if (!submission) return;
    setSaving(true);
    setError('');
    try {
      await api.submissions.updateNeeds(submission.id, selectedNeeds);
      router.push('/survey/step3');
    } catch (e: unknown) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-500 animate-pulse">Đang tải…</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header wizard */}
      <div className="bg-blue-800 text-white py-4 px-6">
        <div className="max-w-3xl mx-auto">
          <h1 className="text-lg font-bold">Khảo sát nhu cầu NATIF 2027</h1>
          <WizardStepBar currentStep={2} />
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 py-8">
        <h2 className="text-xl font-bold text-gray-800 mb-2">
          Bước 2 — Chọn nhóm nhu cầu hỗ trợ
        </h2>
        <p className="text-sm text-gray-500 mb-6">
          Doanh nghiệp/tổ chức có thể chọn nhiều hình thức đồng thời nếu đủ điều kiện.
          <span className="text-blue-700 font-medium"> (NĐ77/2026 Đ3.3)</span>
        </p>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
            {error}
          </div>
        )}

        <div className="space-y-3 mb-8">
          {Object.entries(NeedTypeLabel).map(([value, label]) => {
            const checked = selectedNeeds.includes(value);
            return (
              <button
                key={value}
                type="button"
                onClick={() => toggle(value)}
                className={`w-full text-left p-4 rounded-xl border-2 transition-all ${
                  checked
                    ? 'border-blue-600 bg-blue-50 shadow-sm'
                    : 'border-gray-200 bg-white hover:border-blue-300 hover:bg-blue-50/30'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className={`mt-0.5 w-5 h-5 rounded border-2 flex-shrink-0 flex items-center justify-center transition-colors ${
                    checked ? 'bg-blue-600 border-blue-600' : 'border-gray-300'
                  }`}>
                    {checked && (
                      <svg className="w-3 h-3 text-white" viewBox="0 0 12 10" fill="none">
                        <path d="M1 5L4.5 8.5L11 1.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    )}
                  </div>
                  <div>
                    <div className="font-semibold text-gray-800 text-sm">{label}</div>
                    <div className="text-xs text-gray-500 mt-0.5 leading-relaxed">
                      {NEED_DESCRIPTIONS[value]}
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {selectedNeeds.length > 0 && (
          <div className="mb-6 p-3 bg-green-50 border border-green-200 rounded-lg text-sm text-green-700">
            Đã chọn {selectedNeeds.length} hình thức hỗ trợ:{' '}
            {selectedNeeds.map((n) => NeedTypeLabel[n as keyof typeof NeedTypeLabel]).join(', ')}.
          </div>
        )}

        <div className="flex justify-between">
          <button
            type="button"
            onClick={() => router.push('/survey')}
            className="px-5 py-2 border border-gray-300 text-gray-600 rounded-lg hover:bg-gray-50 text-sm"
          >
            ← Quay lại
          </button>
          <button
            type="button"
            onClick={handleNext}
            disabled={saving || selectedNeeds.length === 0}
            className="px-8 py-2.5 bg-blue-700 text-white rounded-lg font-semibold hover:bg-blue-800 disabled:opacity-50 transition-colors"
          >
            {saving ? 'Đang lưu…' : 'Lưu & Tiếp tục →'}
          </button>
        </div>
      </div>
    </div>
  );
}
