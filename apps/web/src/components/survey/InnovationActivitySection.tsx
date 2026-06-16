'use client';

import { useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { InnovationActivitySchema, ActivityScopeLabel } from '@khaosat/shared';
import type { z } from 'zod';
import { api, formatVnd, type Submission, type InnovationActivityRecord } from '@/lib/api';

type ActivityForm = z.infer<typeof InnovationActivitySchema>;

// Từ seed: ACTIVITY_GROUP — NĐ265 Đ6 k6
const ACTIVITY_GROUPS = [
  { code: 'ND265_K6_A',  label: 'Nhóm 1: Đào tạo & Nâng cao năng lực (điểm a)' },
  { code: 'ND265_K6_BC', label: 'Nhóm 2: Kết nối mạng lưới & Xúc tiến thương mại (điểm b, c)' },
  { code: 'ND265_K6_D',  label: 'Nhóm 3: Ươm tạo & Cơ sở kỹ thuật cho Startup (điểm d)' },
  { code: 'ND265_K6_DE', label: 'Nhóm 4: Sự kiện, Ngày hội ĐMST & Cuộc thi (điểm đ, e)' },
  { code: 'ND265_K6_G',  label: 'Nhóm 5: Truyền thông & Phát triển văn hóa ĐMST (điểm g)' },
  { code: 'ND265_K6_I',  label: 'Nhóm 6: Phát triển thị trường KH&CN (điểm i)' },
];

// Từ seed: BENEFICIARY
const BENEFICIARIES = [
  { code: 'SME',          label: 'Doanh nghiệp nhỏ và vừa' },
  { code: 'STARTUP',      label: 'Doanh nghiệp khởi nghiệp sáng tạo' },
  { code: 'STUDENT',      label: 'Sinh viên' },
  { code: 'RESEARCHER',   label: 'Nhà nghiên cứu' },
  { code: 'SCI_TECH_ENT', label: 'Doanh nghiệp KH&CN' },
  { code: 'COOP',         label: 'Hợp tác xã / hộ kinh doanh' },
  { code: 'OTHER',        label: 'Khác' },
];

function parseVnd(val: string): number {
  return parseInt(val.replace(/\D/g, '') || '0', 10);
}

function fmtInput(val: string): string {
  const n = val.replace(/\D/g, '');
  return n ? Number(n).toLocaleString('vi-VN') : '';
}

// ─── Form thêm/sửa 1 hoạt động ──────────────────────────────────────────

interface ActivityFormPanelProps {
  onSave: (data: ActivityForm) => Promise<void>;
  onCancel: () => void;
  defaultValues?: Partial<ActivityForm>;
  saving: boolean;
}

function ActivityFormPanel({ onSave, onCancel, defaultValues, saving }: ActivityFormPanelProps) {
  const {
    register, handleSubmit, watch, control, setValue,
    formState: { errors },
  } = useForm<ActivityForm>({
    resolver: zodResolver(InnovationActivitySchema),
    defaultValues: {
      tag: '',
      activityBeneficiaries: [],
      activityTotalCost: 0,
      activitySelfFund: 0,
      activityFundRequest: 0,
      kpiOrgsSupported: 0,
      kpiParticipants: 0,
      kpiTechConnected: 0,
      ...defaultValues,
    },
  });

  const [totalStr, setTotalStr] = useState(
    defaultValues?.activityTotalCost ? Number(defaultValues.activityTotalCost).toLocaleString('vi-VN') : '',
  );
  const [selfStr, setSelfStr] = useState(
    defaultValues?.activitySelfFund ? Number(defaultValues.activitySelfFund).toLocaleString('vi-VN') : '',
  );

  const activityTotalCost = watch('activityTotalCost') ?? 0;
  const activitySelfFund = watch('activitySelfFund') ?? 0;
  const activityFundRequest = watch('activityFundRequest') ?? 0;

  const cExpected = activityTotalCost - activitySelfFund;
  const cMismatch = activityFundRequest !== cExpected && (activityTotalCost > 0 || activitySelfFund > 0);
  const cExceedsA = activityFundRequest > activityTotalCost;

  const autoFillC = () => {
    setValue('activityFundRequest', Math.max(0, activityTotalCost - activitySelfFund), { shouldValidate: true });
  };

  return (
    <form onSubmit={handleSubmit(onSave)} className="space-y-5">
      {/* Nhóm hoạt động */}
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">
          Nhóm hoạt động ĐMST <span className="text-red-500">*</span>
          <span className="font-normal text-xs text-blue-600 ml-1">(NĐ265 Đ6 k6)</span>
        </label>
        <div className="space-y-2">
          {ACTIVITY_GROUPS.map(({ code, label }) => (
            <label key={code} className="flex items-center gap-2 cursor-pointer p-2 border rounded-lg hover:bg-blue-50 text-sm">
              <input type="radio" value={code} {...register('tag')} className="accent-blue-700 flex-shrink-0" />
              <span>{label}</span>
            </label>
          ))}
        </div>
        {errors.tag && <p className="text-red-500 text-xs mt-1">{errors.tag.message}</p>}
      </div>

      {/* Tên hoạt động */}
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1">
          Tên chương trình/hoạt động <span className="text-red-500">*</span>
        </label>
        <input
          {...register('activityName')}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
          placeholder="Tên cụ thể của chương trình hoặc hoạt động"
        />
        {errors.activityName && <p className="text-red-500 text-xs mt-1">{errors.activityName.message}</p>}
      </div>

      {/* Phạm vi & Đối tượng hưởng lợi */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">Quy mô hoạt động</label>
          <div className="space-y-1">
            {Object.entries(ActivityScopeLabel).map(([value, label]) => (
              <label key={value} className="flex items-center gap-2 cursor-pointer text-sm">
                <input type="radio" value={value} {...register('activityScope')} className="accent-blue-700" />
                {label}
              </label>
            ))}
          </div>
        </div>
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">Đối tượng hưởng lợi</label>
          <Controller
            name="activityBeneficiaries"
            control={control}
            render={({ field }) => (
              <div className="space-y-1">
                {BENEFICIARIES.map(({ code, label }) => {
                  const checked = field.value?.includes(code) ?? false;
                  return (
                    <label key={code} className="flex items-center gap-2 cursor-pointer text-sm">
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
        </div>
      </div>

      {/* Mô tả ngắn */}
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1">Mô tả ngắn về hoạt động</label>
        <textarea
          {...register('activityDesc')}
          rows={3}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm resize-none"
          placeholder="Mục tiêu, nội dung chính, thời gian thực hiện dự kiến…"
        />
      </div>

      {/* KPI */}
      <fieldset className="border border-gray-100 rounded-xl p-4 space-y-3">
        <legend className="text-xs font-bold text-gray-500 px-2 uppercase tracking-wide">Chỉ số KPI dự kiến</legend>
        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Số tổ chức được hỗ trợ</label>
            <input type="number" min={0} {...register('kpiOrgsSupported', { valueAsNumber: true })}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm text-right" placeholder="0" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Số người tham gia</label>
            <input type="number" min={0} {...register('kpiParticipants', { valueAsNumber: true })}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm text-right" placeholder="0" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Kết nối CN dự kiến</label>
            <input type="number" min={0} {...register('kpiTechConnected', { valueAsNumber: true })}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm text-right" placeholder="0" />
          </div>
        </div>
        <input
          {...register('kpiEcosystemImpact')}
          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
          placeholder="Tác động hệ sinh thái dự kiến (nếu có)"
        />
      </fieldset>

      {/* Kinh phí A/B/C */}
      <fieldset className="border border-gray-200 rounded-xl p-4 space-y-4">
        <legend className="text-sm font-bold text-gray-700 px-2">Dự toán kinh phí (C = A − B)</legend>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">
              (A) Tổng kinh phí <span className="text-red-500">*</span>
            </label>
            <input
              type="text" inputMode="numeric" value={totalStr}
              onChange={(e) => { setTotalStr(fmtInput(e.target.value)); setValue('activityTotalCost', parseVnd(e.target.value), { shouldValidate: true }); }}
              onBlur={autoFillC}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm font-mono text-right" placeholder="0"
            />
            {errors.activityTotalCost && <p className="text-red-500 text-xs mt-1">{errors.activityTotalCost.message}</p>}
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">
              (B) Vốn đối ứng <span className="text-red-500">*</span>
            </label>
            <input
              type="text" inputMode="numeric" value={selfStr}
              onChange={(e) => { setSelfStr(fmtInput(e.target.value)); setValue('activitySelfFund', parseVnd(e.target.value), { shouldValidate: true }); }}
              onBlur={autoFillC}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm font-mono text-right" placeholder="0"
            />
            {errors.activitySelfFund && <p className="text-red-500 text-xs mt-1">{errors.activitySelfFund.message}</p>}
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">
              (C) Đề nghị Quỹ hỗ trợ <span className="text-red-500">*</span>
            </label>
            <input
              type="text" inputMode="numeric"
              value={activityFundRequest > 0 ? Number(activityFundRequest).toLocaleString('vi-VN') : ''}
              onChange={(e) => setValue('activityFundRequest', parseVnd(e.target.value), { shouldValidate: true })}
              className={`w-full px-3 py-2 border rounded-lg text-sm font-mono text-right ${cMismatch || cExceedsA ? 'border-red-400 bg-red-50' : 'border-gray-300'}`}
              placeholder="0"
            />
            {cExceedsA && <p className="text-red-600 text-xs mt-1">A2: C không được vượt quá A.</p>}
            {cMismatch && !cExceedsA && (
              <p className="text-amber-600 text-xs mt-1">A2: C = A − B = {formatVnd(Math.max(0, cExpected))} đ</p>
            )}
          </div>
        </div>
        {activitySelfFund === 0 && activityTotalCost > 0 && (
          <p className="text-xs text-blue-600">A3: Khuyến khích có vốn đối ứng (B &gt; 0) — thể hiện xã hội hóa.</p>
        )}
      </fieldset>

      <div className="flex justify-end gap-3 pt-2">
        <button type="button" onClick={onCancel}
          className="px-5 py-2 border border-gray-300 text-gray-600 rounded-lg text-sm hover:bg-gray-50">Hủy</button>
        <button
          type="submit"
          disabled={saving || cExceedsA}
          className="px-6 py-2 bg-blue-700 text-white rounded-lg text-sm font-semibold hover:bg-blue-800 disabled:opacity-50"
        >
          {saving ? 'Đang lưu…' : 'Lưu hoạt động'}
        </button>
      </div>
    </form>
  );
}

// ─── Section chính ───────────────────────────────────────────────────────

interface Props {
  submission: Submission;
  onReload: () => Promise<void>;
  onError: (msg: string) => void;
}

export function InnovationActivitySection({ submission, onReload, onError }: Props) {
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const activities = submission.innovationActivities;
  const tagLabel = Object.fromEntries(ACTIVITY_GROUPS.map(({ code, label }) => [code, label]));

  const handleSave = async (data: ActivityForm) => {
    setSaving(true);
    onError('');
    try {
      if (editingId) {
        await api.submissions.updateActivity(submission.id, editingId, data);
      } else {
        await api.submissions.addActivity(submission.id, data);
      }
      await onReload();
      setShowForm(false);
      setEditingId(null);
    } catch (e: unknown) {
      onError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (actId: string) => {
    if (!confirm('Xóa hoạt động này?')) return;
    try {
      await api.submissions.deleteActivity(submission.id, actId);
      await onReload();
    } catch (e: unknown) {
      onError((e as Error).message);
    }
  };

  return (
    <section className="mb-8">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-base font-bold text-gray-800">2.4 Hoạt động ĐMST & KNST</h3>
          <p className="text-xs text-gray-500">Mỗi hoạt động là 1 dòng. Kinh phí: C = A − B. (NĐ265 Đ6 k6)</p>
        </div>
        {!showForm && (
          <button type="button" onClick={() => { setShowForm(true); setEditingId(null); }}
            className="flex items-center gap-1.5 px-4 py-2 bg-blue-700 text-white rounded-lg text-sm font-medium hover:bg-blue-800">
            + Thêm hoạt động
          </button>
        )}
      </div>

      {activities.length > 0 && (
        <div className="space-y-3 mb-4">
          {activities.map((a) => (
            <div key={a.id} className="bg-white border border-gray-200 rounded-xl p-4">
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <p className="font-semibold text-gray-800 text-sm">{a.activityName}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{tagLabel[a.tag] ?? a.tag}</p>
                  <div className="flex gap-4 mt-2 text-xs text-gray-600">
                    <span>A: <strong className="font-mono">{formatVnd(a.activityTotalCost)} đ</strong></span>
                    <span>B: <strong className="font-mono">{formatVnd(a.activitySelfFund)} đ</strong></span>
                    <span>C: <strong className="font-mono text-blue-700">{formatVnd(a.activityFundRequest)} đ</strong></span>
                  </div>
                </div>
                <div className="flex gap-2 ml-4">
                  <button type="button" onClick={() => { setEditingId(a.id); setShowForm(true); }}
                    className="text-xs px-3 py-1 border border-gray-300 rounded-lg hover:bg-gray-50">Sửa</button>
                  <button type="button" onClick={() => handleDelete(a.id)}
                    className="text-xs px-3 py-1 border border-red-200 text-red-600 rounded-lg hover:bg-red-50">Xóa</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {activities.length === 0 && !showForm && (
        <div className="p-8 border-2 border-dashed border-gray-200 rounded-xl text-center text-gray-400 text-sm">
          Chưa có hoạt động nào. Nhấn "+ Thêm hoạt động" để bắt đầu.
        </div>
      )}

      {showForm && (
        <div className="bg-white border border-blue-200 rounded-xl p-5 shadow-sm">
          <h4 className="text-sm font-bold text-blue-800 mb-4">
            {editingId ? 'Chỉnh sửa hoạt động' : 'Thêm hoạt động ĐMST mới'}
          </h4>
          <ActivityFormPanel
            onSave={handleSave}
            onCancel={() => { setShowForm(false); setEditingId(null); }}
            saving={saving}
            defaultValues={
              editingId
                ? (activities.find((a) => a.id === editingId) as unknown as Partial<ActivityForm>)
                : undefined
            }
          />
        </div>
      )}
    </section>
  );
}
