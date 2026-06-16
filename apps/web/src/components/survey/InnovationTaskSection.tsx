'use client';

import { useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { InnovationTaskSchema, TaskTypeLabel } from '@khaosat/shared';
import type { z } from 'zod';
import { api, formatVnd, type Submission, type InnovationTaskRecord } from '@/lib/api';

type TaskForm = z.infer<typeof InnovationTaskSchema>;

// Từ seed: TASK_OUTPUT
const TASK_OUTPUTS = [
  { code: 'PROTOTYPE',         label: 'Sản phẩm mẫu (prototype) được kiểm chứng thực tế' },
  { code: 'CERTIFIED_PRODUCT', label: 'Sản phẩm mới/cải tiến đạt chứng nhận tiêu chuẩn' },
  { code: 'PROCESS_LINE',      label: 'Quy trình công nghệ/dây chuyền sản xuất được hoàn thiện' },
  { code: 'IP_ASSET',          label: 'Bằng sáng chế/GPHI/Phần mềm/Bản quyền SHTT' },
  { code: 'NEW_BIZ_MODEL',     label: 'Mô hình kinh doanh/dịch vụ mới' },
];

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function parseVnd(val: string): number {
  return parseInt(val.replace(/\D/g, '') || '0', 10);
}

function fmtInput(val: string): string {
  const n = val.replace(/\D/g, '');
  return n ? Number(n).toLocaleString('vi-VN') : '';
}

// ─── Form thêm/sửa 1 nhiệm vụ ───────────────────────────────────────────

interface TaskFormPanelProps {
  onSave: (data: TaskForm) => Promise<void>;
  onCancel: () => void;
  defaultValues?: Partial<TaskForm>;
  saving: boolean;
}

function TaskFormPanel({ onSave, onCancel, defaultValues, saving }: TaskFormPanelProps) {
  const {
    register, handleSubmit, watch, control, setValue,
    formState: { errors },
  } = useForm<TaskForm>({
    resolver: zodResolver(InnovationTaskSchema),
    defaultValues: {
      taskType: undefined,
      taskOutputs: [],
      taskTotalCost: 0,
      taskSelfFund: 0,
      taskFundRequest: 0,
      ...defaultValues,
    },
  });

  const [totalStr, setTotalStr] = useState(
    defaultValues?.taskTotalCost ? Number(defaultValues.taskTotalCost).toLocaleString('vi-VN') : '',
  );
  const [selfStr, setSelfStr] = useState(
    defaultValues?.taskSelfFund ? Number(defaultValues.taskSelfFund).toLocaleString('vi-VN') : '',
  );

  const taskSummary = watch('taskSummary') ?? '';
  const taskTotalCost = watch('taskTotalCost') ?? 0;
  const taskSelfFund = watch('taskSelfFund') ?? 0;
  const taskFundRequest = watch('taskFundRequest') ?? 0;
  const taskOutputs = watch('taskOutputs') ?? [];

  const wordCount = countWords(taskSummary);
  const cExpected = taskTotalCost - taskSelfFund;
  const cMismatch = taskFundRequest !== cExpected && (taskTotalCost > 0 || taskSelfFund > 0);
  const cExceedsA = taskFundRequest > taskTotalCost;

  // Auto-compute C when A or B changes
  const autoFillC = () => {
    const c = Math.max(0, taskTotalCost - taskSelfFund);
    setValue('taskFundRequest', c, { shouldValidate: true });
  };

  return (
    <form onSubmit={handleSubmit(onSave)} className="space-y-5">
      {/* Loại nhiệm vụ */}
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">
          Loại nhiệm vụ ĐMST <span className="text-red-500">*</span>
        </label>
        <div className="space-y-2">
          {Object.entries(TaskTypeLabel).map(([value, label]) => (
            <label key={value} className="flex items-center gap-2 cursor-pointer p-2 border rounded-lg hover:bg-blue-50 text-sm">
              <input type="radio" value={value} {...register('taskType')} className="accent-blue-700 flex-shrink-0" />
              {label}
            </label>
          ))}
        </div>
        {errors.taskType && <p className="text-red-500 text-xs mt-1">{errors.taskType.message}</p>}
      </div>

      {/* Tên nhiệm vụ */}
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1">
          Tên nhiệm vụ <span className="text-red-500">*</span>
        </label>
        <input
          {...register('taskName')}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
          placeholder="Tên đầy đủ của nhiệm vụ/đề án"
        />
        {errors.taskName && <p className="text-red-500 text-xs mt-1">{errors.taskName.message}</p>}
      </div>

      {/* Tóm tắt (T2: ≤ 500 từ) */}
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1">
          Mục tiêu và tóm tắt nội dung <span className="text-red-500">*</span>
          <span className="font-normal text-xs text-gray-400 ml-1">(tối đa 500 từ)</span>
        </label>
        <textarea
          {...register('taskSummary')}
          rows={5}
          className={`w-full px-3 py-2 border rounded-lg text-sm resize-none ${wordCount > 500 ? 'border-red-400' : 'border-gray-300'}`}
          placeholder="Mô tả mục tiêu, nội dung chính, phương pháp thực hiện nhiệm vụ…"
        />
        <div className={`flex justify-between text-xs mt-1 ${wordCount > 500 ? 'text-red-600' : 'text-gray-400'}`}>
          <span>{errors.taskSummary?.message}</span>
          <span>{wordCount}/500 từ</span>
        </div>
      </div>

      {/* Kết quả đầu ra */}
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">Kết quả đầu ra dự kiến</label>
        <Controller
          name="taskOutputs"
          control={control}
          render={({ field }) => (
            <div className="space-y-2">
              {TASK_OUTPUTS.map(({ code, label }) => {
                const checked = field.value?.includes(code) ?? false;
                return (
                  <label key={code} className="flex items-center gap-2 cursor-pointer text-sm p-2 border rounded-lg hover:bg-gray-50">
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
        <input
          {...register('taskOutputsDetail')}
          className="w-full mt-2 px-3 py-2 border border-gray-200 rounded-lg text-sm"
          placeholder="Ghi chú thêm về sản phẩm đầu ra (số lượng, thông số…)"
        />
      </div>

      {/* Tác động KT-XH */}
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1">
          Tác động kinh tế - xã hội dự kiến <span className="text-red-500">*</span>
        </label>
        <textarea
          {...register('taskImpact')}
          rows={3}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm resize-none"
          placeholder="Mô tả tác động dự kiến: tăng năng suất, doanh thu, việc làm tạo ra, giá trị xuất khẩu…"
        />
        {errors.taskImpact && <p className="text-red-500 text-xs mt-1">{errors.taskImpact.message}</p>}
      </div>

      {/* Kinh phí A/B/C */}
      <fieldset className="border border-gray-200 rounded-xl p-4 space-y-4">
        <legend className="text-sm font-bold text-gray-700 px-2">Dự toán kinh phí (C = A − B)</legend>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">
              (A) Tổng kinh phí <span className="text-red-500">*</span>
              <span className="font-normal text-gray-400 ml-1">(VNĐ)</span>
            </label>
            <input
              type="text" inputMode="numeric" value={totalStr}
              onChange={(e) => {
                setTotalStr(fmtInput(e.target.value));
                setValue('taskTotalCost', parseVnd(e.target.value), { shouldValidate: true });
              }}
              onBlur={autoFillC}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm font-mono text-right"
              placeholder="0"
            />
            {errors.taskTotalCost && <p className="text-red-500 text-xs mt-1">{errors.taskTotalCost.message}</p>}
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">
              (B) Vốn đối ứng DN <span className="text-red-500">*</span>
              <span className="font-normal text-gray-400 ml-1">(VNĐ)</span>
            </label>
            <input
              type="text" inputMode="numeric" value={selfStr}
              onChange={(e) => {
                setSelfStr(fmtInput(e.target.value));
                setValue('taskSelfFund', parseVnd(e.target.value), { shouldValidate: true });
              }}
              onBlur={autoFillC}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm font-mono text-right"
              placeholder="0"
            />
            {errors.taskSelfFund && <p className="text-red-500 text-xs mt-1">{errors.taskSelfFund.message}</p>}
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">
              (C) Đề nghị Quỹ hỗ trợ <span className="text-red-500">*</span>
              <span className="font-normal text-gray-400 ml-1">(VNĐ)</span>
            </label>
            <input
              type="text" inputMode="numeric"
              value={taskFundRequest > 0 ? Number(taskFundRequest).toLocaleString('vi-VN') : ''}
              onChange={(e) => {
                setValue('taskFundRequest', parseVnd(e.target.value), { shouldValidate: true });
              }}
              className={`w-full px-3 py-2 border rounded-lg text-sm font-mono text-right ${cMismatch || cExceedsA ? 'border-red-400 bg-red-50' : 'border-gray-300'}`}
              placeholder="0"
            />
            {cExceedsA && (
              <p className="text-red-600 text-xs mt-1">T3: Kinh phí đề nghị không được vượt quá Tổng kinh phí (A).</p>
            )}
            {cMismatch && !cExceedsA && (
              <p className="text-amber-600 text-xs mt-1">
                T4: C phải bằng A − B = {formatVnd(Math.max(0, cExpected))} đ
              </p>
            )}
            {errors.taskFundRequest && !cMismatch && <p className="text-red-500 text-xs mt-1">{errors.taskFundRequest.message}</p>}
          </div>
        </div>

        {taskSelfFund === 0 && taskTotalCost > 0 && (
          <p className="text-xs text-blue-600">
            T5: Khuyến khích có vốn đối ứng (B &gt; 0) để tăng tính cam kết và ưu tiên xét duyệt.
          </p>
        )}
      </fieldset>

      <div className="flex justify-end gap-3 pt-2">
        <button type="button" onClick={onCancel}
          className="px-5 py-2 border border-gray-300 text-gray-600 rounded-lg text-sm hover:bg-gray-50">Hủy</button>
        <button
          type="submit"
          disabled={saving || wordCount > 500 || cExceedsA}
          className="px-6 py-2 bg-blue-700 text-white rounded-lg text-sm font-semibold hover:bg-blue-800 disabled:opacity-50"
        >
          {saving ? 'Đang lưu…' : 'Lưu nhiệm vụ'}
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

export function InnovationTaskSection({ submission, onReload, onError }: Props) {
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const tasks = submission.innovationTasks;

  const handleSave = async (data: TaskForm) => {
    setSaving(true);
    onError('');
    try {
      if (editingId) {
        await api.submissions.updateTask(submission.id, editingId, data);
      } else {
        await api.submissions.addTask(submission.id, data);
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

  const handleDelete = async (taskId: string) => {
    if (!confirm('Xóa nhiệm vụ này?')) return;
    try {
      await api.submissions.deleteTask(submission.id, taskId);
      await onReload();
    } catch (e: unknown) {
      onError((e as Error).message);
    }
  };

  return (
    <section className="mb-8">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-base font-bold text-gray-800">2.3 Nhiệm vụ ĐMST</h3>
          <p className="text-xs text-gray-500">Mỗi nhiệm vụ là 1 dòng độc lập. Kinh phí: C = A − B.</p>
        </div>
        {!showForm && (
          <button type="button" onClick={() => { setShowForm(true); setEditingId(null); }}
            className="flex items-center gap-1.5 px-4 py-2 bg-blue-700 text-white rounded-lg text-sm font-medium hover:bg-blue-800">
            + Thêm nhiệm vụ
          </button>
        )}
      </div>

      {tasks.length > 0 && (
        <div className="space-y-3 mb-4">
          {tasks.map((t) => (
            <div key={t.id} className="bg-white border border-gray-200 rounded-xl p-4">
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <p className="font-semibold text-gray-800 text-sm">{t.taskName}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{t.taskType}</p>
                  <div className="flex gap-4 mt-2 text-xs text-gray-600">
                    <span>A: <strong className="font-mono">{formatVnd(t.taskTotalCost)} đ</strong></span>
                    <span>B: <strong className="font-mono">{formatVnd(t.taskSelfFund)} đ</strong></span>
                    <span>C: <strong className="font-mono text-blue-700">{formatVnd(t.taskFundRequest)} đ</strong></span>
                  </div>
                </div>
                <div className="flex gap-2 ml-4">
                  <button type="button" onClick={() => { setEditingId(t.id); setShowForm(true); }}
                    className="text-xs px-3 py-1 border border-gray-300 rounded-lg hover:bg-gray-50">Sửa</button>
                  <button type="button" onClick={() => handleDelete(t.id)}
                    className="text-xs px-3 py-1 border border-red-200 text-red-600 rounded-lg hover:bg-red-50">Xóa</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {tasks.length === 0 && !showForm && (
        <div className="p-8 border-2 border-dashed border-gray-200 rounded-xl text-center text-gray-400 text-sm">
          Chưa có nhiệm vụ nào. Nhấn "+ Thêm nhiệm vụ" để bắt đầu.
        </div>
      )}

      {showForm && (
        <div className="bg-white border border-blue-200 rounded-xl p-5 shadow-sm">
          <h4 className="text-sm font-bold text-blue-800 mb-4">
            {editingId ? 'Chỉnh sửa nhiệm vụ' : 'Thêm nhiệm vụ ĐMST mới'}
          </h4>
          <TaskFormPanel
            onSave={handleSave}
            onCancel={() => { setShowForm(false); setEditingId(null); }}
            saving={saving}
            defaultValues={
              editingId
                ? (tasks.find((t) => t.id === editingId) as unknown as Partial<TaskForm>)
                : undefined
            }
          />
        </div>
      )}
    </section>
  );
}
