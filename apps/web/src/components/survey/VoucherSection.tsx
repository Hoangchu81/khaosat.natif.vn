'use client';

import { useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { VoucherProductSchema } from '@khaosat/shared';
import type { z } from 'zod';
import { api, type Submission, type VoucherProductRecord } from '@/lib/api';
import { FileUploadField } from './FileUploadField';

type VoucherForm = z.infer<typeof VoucherProductSchema>;

// Từ seed: TECH_GROUP
const TECH_GROUPS = [
  { code: 'STRATEGIC',  label: 'Công nghệ chiến lược (vi mạch bán dẫn, AI, công nghệ sinh học tiên tiến…)', priority: true },
  { code: 'HIGH_TECH',  label: 'Công nghệ cao', priority: true },
  { code: 'ENCOURAGED', label: 'Công nghệ khuyến khích chuyển giao (công nghệ sạch, môi trường…)', priority: true },
  { code: 'NONE',       label: 'Không thuộc các nhóm trên', priority: false },
];

const PRIORITY_CODES = new Set(['STRATEGIC', 'HIGH_TECH', 'ENCOURAGED']);

// ─── Form thêm/sửa 1 sản phẩm voucher ──────────────────────────────────

interface VoucherFormPanelProps {
  onSave: (data: VoucherForm) => Promise<void>;
  onCancel: () => void;
  defaultValues?: Partial<VoucherForm>;
  saving: boolean;
  nextProductIndex: number;
}

function VoucherFormPanel({ onSave, onCancel, defaultValues, saving, nextProductIndex }: VoucherFormPanelProps) {
  const {
    register, handleSubmit, watch, control,
    formState: { errors },
  } = useForm<VoucherForm>({
    resolver: zodResolver(VoucherProductSchema),
    defaultValues: {
      voucherRole: 'SUPPLIER',
      productIndex: nextProductIndex,
      techPriorityGroup: [],
      productHasLegal: undefined,
      ...defaultValues,
    },
  });

  const voucherRole = watch('voucherRole');
  const productHasLegal = watch('productHasLegal');
  const productHasCommercialPlan = watch('productHasCommercialPlan');
  const techPriorityGroup = watch('techPriorityGroup') ?? [];

  const hasPriority = techPriorityGroup.some((g) => PRIORITY_CODES.has(g));

  // Fail-fast V2: hasLegal = NO
  const failFastV2 = productHasLegal === 'NO';
  // Fail-fast V3: hasCommercialPlan = NO
  const failFastV3 = productHasLegal === 'YES' && productHasCommercialPlan === 'NO';
  const eligible = productHasLegal === 'YES' && productHasCommercialPlan === 'YES';

  const COMMITMENTS = [
    'Tính hợp pháp của hoạt động kinh doanh.',
    'Quyền sở hữu trí tuệ của sản phẩm/công nghệ.',
    'Tuân thủ tiêu chuẩn, quy chuẩn kỹ thuật, an toàn và môi trường.',
    'Bảo đảm quyền lợi của người tiêu dùng theo quy định.',
  ];
  const [commits, setCommits] = useState<boolean[]>(
    (defaultValues as any)?.supplierCommitment ? [true, true, true, true] : [false, false, false, false],
  );
  const allCommitted = commits.every(Boolean);

  return (
    <form onSubmit={handleSubmit((d) => onSave({ ...d, supplierCommitment: allCommitted }))} className="space-y-4">
      {/* Vai trò */}
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">
          Vai trò của đơn vị trong chương trình Voucher <span className="text-red-500">*</span>
        </label>
        <div className="flex gap-4">
          {[
            { value: 'SUPPLIER', label: 'Đơn vị cung cấp sản phẩm/dịch vụ mới (Supplier)' },
          ].map(({ value, label }) => (
            <label key={value} className="flex items-center gap-2 cursor-pointer">
              <input type="radio" value={value} {...register('voucherRole')} className="accent-blue-700" />
              <span className="text-sm">{label}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Tên sản phẩm/dịch vụ */}
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1">
          Tên sản phẩm/dịch vụ <span className="text-red-500">*</span>
          {voucherRole === 'SUPPLIER' && (
            <span className="font-normal text-gray-400 ml-1">(SP #{nextProductIndex}/3)</span>
          )}
        </label>
        <input
          {...register('productName')}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
          placeholder="Tên đầy đủ của sản phẩm/dịch vụ"
        />
        {errors.productName && <p className="text-red-500 text-xs mt-1">{errors.productName.message}</p>}
      </div>

      {/* Nhóm công nghệ ưu tiên */}
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">
          Nhóm công nghệ <span className="text-red-500">*</span>
          <span className="font-normal text-xs text-blue-600 ml-1">(NĐ268 Đ23.3d — ưu tiên nhóm có dấu ★)</span>
        </label>
        <Controller
          name="techPriorityGroup"
          control={control}
          render={({ field }) => (
            <div className="space-y-2">
              {TECH_GROUPS.map(({ code, label, priority }) => {
                const checked = field.value?.includes(code) ?? false;
                return (
                  <label key={code} className={`flex items-start gap-2 cursor-pointer p-2 border rounded-lg text-sm ${priority ? 'hover:bg-amber-50 border-amber-200' : 'hover:bg-gray-50'}`}>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) => {
                        const next = e.target.checked
                          ? [...(field.value ?? []), code]
                          : (field.value ?? []).filter((v) => v !== code);
                        field.onChange(next);
                      }}
                      className="mt-0.5 accent-blue-700"
                    />
                    <span>
                      {priority && <span className="text-amber-500 mr-1">★</span>}
                      {label}
                    </span>
                  </label>
                );
              })}
            </div>
          )}
        />
        {hasPriority && (
          <p className="text-xs text-amber-600 mt-1 font-medium">
            Sản phẩm thuộc nhóm ưu tiên — được xem xét ưu tiên trong chương trình Voucher.
          </p>
        )}
        {errors.techPriorityGroup && <p className="text-red-500 text-xs mt-1">{errors.techPriorityGroup.message}</p>}
      </div>

      {/* FAIL-FAST: Điều kiện pháp lý (V2) */}
      <div className="p-3 border rounded-lg bg-gray-50">
        <label className="block text-sm font-semibold text-gray-700 mb-2">
          Sản phẩm/dịch vụ đã có tiêu chuẩn, quy chuẩn kỹ thuật và giấy phép lưu hành? <span className="text-red-500">*</span>
          <span className="font-normal text-xs text-gray-500 ml-1">(NĐ268 Đ23.3a)</span>
        </label>
        <div className="flex gap-4">
          {[{ value: 'YES', label: 'Có' }, { value: 'NO', label: 'Chưa có' }].map(({ value, label }) => (
            <label key={value} className="flex items-center gap-2 cursor-pointer">
              <input type="radio" value={value} {...register('productHasLegal')} className="accent-blue-700" />
              <span className="text-sm">{label}</span>
            </label>
          ))}
        </div>
        {errors.productHasLegal && <p className="text-red-500 text-xs mt-1">{errors.productHasLegal.message}</p>}

        {/* V2 message */}
        {failFastV2 && (
          <div className="mt-3 p-3 bg-amber-50 border border-amber-300 rounded-lg text-xs text-amber-800 leading-relaxed">
            <strong>Thông báo (NĐ268 Đ23.3a):</strong> Cảm ơn Quý đơn vị. Theo khoản 3 Điều 23 Nghị định 268/2025/NĐ-CP, sản phẩm cần hoàn thiện thủ tục pháp lý và tiêu chuẩn lưu hành trước khi đủ điều kiện tham gia chương trình Voucher. Quý đơn vị có thể nộp hồ sơ lại sau khi hoàn thiện điều kiện này.
          </div>
        )}

        {/* Điều kiện thương mại (V3) — chỉ hiển thị khi hasLegal = YES */}
        {productHasLegal === 'YES' && (
          <div className="mt-3 border-t pt-3">
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Sản phẩm/dịch vụ đã có phương án thương mại hoặc kế hoạch kinh doanh khả thi? <span className="text-red-500">*</span>
              <span className="font-normal text-xs text-gray-500 ml-1">(NĐ268 Đ23.3c)</span>
            </label>
            <div className="flex gap-4">
              {[{ value: 'YES', label: 'Có' }, { value: 'NO', label: 'Chưa có' }].map(({ value, label }) => (
                <label key={value} className="flex items-center gap-2 cursor-pointer">
                  <input type="radio" value={value} {...register('productHasCommercialPlan')} className="accent-blue-700" />
                  <span className="text-sm">{label}</span>
                </label>
              ))}
            </div>

            {/* V3 message */}
            {failFastV3 && (
              <div className="mt-2 p-3 bg-amber-50 border border-amber-300 rounded-lg text-xs text-amber-800">
                <strong>Thông báo (NĐ268 Đ23.3c):</strong> Sản phẩm/dịch vụ cần có phương án thương mại hoặc kế hoạch kinh doanh chứng minh nhu cầu thị trường để đủ điều kiện tham gia chương trình Voucher.
              </div>
            )}

            {/* V6: Khuyến nghị upload khi hasLegal = YES */}
            {productHasLegal === 'YES' && !failFastV3 && (
              <p className="text-xs text-blue-600 mt-1">
                Khuyến nghị: tải lên tài liệu pháp lý sản phẩm (tiêu chuẩn/quy chuẩn/giấy phép lưu hành) để tăng tính thuyết phục của hồ sơ.
              </p>
            )}
          </div>
        )}
      </div>

      {/* Phần mô tả chi tiết — chỉ hiển thị khi eligible */}
      {eligible && (
        <>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">
              Mô tả tính ĐMST của sản phẩm/dịch vụ
            </label>
            <textarea
              {...register('productInnovationDesc')}
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm resize-none"
              placeholder="Mô tả điểm mới, tính sáng tạo, lợi thế cạnh tranh của sản phẩm/dịch vụ"
            />
          </div>

          <div className="border-t pt-3">
            <p className="text-sm font-bold text-blue-800 mb-2">Phần 3 — Kế hoạch thương mại &amp; dự toán ngân sách</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Giá bán dự kiến (VNĐ)</label>
                <input type="number" min="0" {...register('listedPrice', { setValueAs: (v) => v === '' || v == null ? undefined : Number(v) })} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" placeholder="VD: 5000000" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Mức hỗ trợ voucher dự kiến (VNĐ)</label>
                <input type="number" min="0" {...register('voucherDiscount', { setValueAs: (v) => v === '' || v == null ? undefined : Number(v) })} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" placeholder="VD: 1000000" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Số lượng voucher đề xuất hỗ trợ</label>
                <input type="number" min="0" {...register('voucherQuantity', { setValueAs: (v) => v === '' || v == null ? undefined : Number(v) })} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" placeholder="VD: 500" />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Thời điểm bắt đầu bán/cung cấp trên thị trường</label>
                <input type="date" {...register('marketStartDate')} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Thời gian áp dụng voucher dự kiến</label>
                <input {...register('voucherDuration')} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" placeholder="VD: 12 tháng" />
              </div>
            </div>
          </div>

          <div className="border-t pt-3">
            <p className="text-sm font-bold text-blue-800 mb-2">Phần 4 — Cam kết của nhà cung cấp</p>
            <p className="text-xs text-gray-500 mb-2">Đơn vị cam kết chịu trách nhiệm trước pháp luật (bắt buộc tích đủ 4 mục):</p>
            <div className="space-y-1.5">
              {COMMITMENTS.map((c, i) => (
                <label key={i} className="flex items-start gap-2 text-sm text-gray-700">
                  <input type="checkbox" checked={commits[i]} onChange={(e) => setCommits((p) => p.map((x, j) => (j === i ? e.target.checked : x)))} className="accent-blue-700 mt-0.5" />
                  <span>{c}</span>
                </label>
              ))}
            </div>
            {!allCommitted && <p className="text-amber-600 text-xs mt-2">Cần tích đủ 4 cam kết để lưu sản phẩm.</p>}
          </div>

          <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
            <p className="text-xs font-medium text-green-700">
              Sản phẩm đủ điều kiện (V4): đáp ứng điểm a và c khoản 3 Điều 23 NĐ268.
              Dòng này sẽ được đưa vào tổng hợp dự toán Voucher của Quỹ NATIF.
            </p>
          </div>
        </>
      )}

      <div className="flex justify-end gap-3 pt-2">
        <button type="button" onClick={onCancel}
          className="px-5 py-2 border border-gray-300 text-gray-600 rounded-lg text-sm hover:bg-gray-50">
          Hủy
        </button>
        <button
          type="submit"
          disabled={saving || failFastV2 || failFastV3 || !productHasLegal || (eligible && !allCommitted)}
          className="px-6 py-2 bg-blue-700 text-white rounded-lg text-sm font-semibold hover:bg-blue-800 disabled:opacity-50"
        >
          {saving ? 'Đang lưu…' : 'Lưu sản phẩm'}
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

export function VoucherSection({ submission, onReload, onError }: Props) {
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploadingId, setUploadingId] = useState<string | null>(null);

  const products = submission.voucherProducts;
  const supplierCount = products.filter((p) => p.voucherRole === 'SUPPLIER').length;
  const nextIndex = supplierCount + 1;
  const canAdd = supplierCount < 3;

  const handleSave = async (data: VoucherForm) => {
    setSaving(true);
    onError('');
    try {
      if (editingId) {
        await api.submissions.updateVoucher(submission.id, editingId, data);
      } else {
        await api.submissions.addVoucher(submission.id, data);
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

  const handleUpload = async (vpId: string, fileType: 'legal' | 'catalogue', files: File[]) => {
    setUploadingId(vpId);
    onError('');
    try {
      await api.submissions.uploadVoucherFiles(submission.id, vpId, fileType, files);
      await onReload();
    } catch (e: unknown) {
      onError((e as Error).message);
    } finally {
      setUploadingId(null);
    }
  };

  const handleDelete = async (vpId: string) => {
    if (!confirm('Xóa sản phẩm này?')) return;
    try {
      await api.submissions.deleteVoucher(submission.id, vpId);
      await onReload();
    } catch (e: unknown) {
      onError((e as Error).message);
    }
  };

  return (
    <section className="mb-8">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-base font-bold text-gray-800">2.2 Hỗ trợ thông qua phiếu hỗ trợ tài chính (voucher)</h3>
          <p className="text-xs text-gray-500">
            Tối đa 3 sản phẩm/dịch vụ mới cho đơn vị Supplier. (NĐ268 Đ23.2b)
          </p>
        </div>
        {!showForm && (
          <button
            type="button"
            onClick={() => { setShowForm(true); setEditingId(null); }}
            disabled={!canAdd}
            title={!canAdd ? 'Đã đạt tối đa 3 sản phẩm' : undefined}
            className="flex items-center gap-1.5 px-4 py-2 bg-blue-700 text-white rounded-lg text-sm font-medium hover:bg-blue-800 disabled:opacity-40"
          >
            + Thêm sản phẩm
          </button>
        )}
      </div>

      {!canAdd && (
        <div className="mb-3 p-2 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-700">
          Đã đạt tối đa 3 sản phẩm/dịch vụ cho đơn vị Supplier trong 1 năm tài chính. (NĐ268 Đ23.2b)
        </div>
      )}

      {products.length > 0 && (
        <div className="space-y-3 mb-4">
          {products.map((p) => (
            <div key={p.id} className="bg-white border border-gray-200 rounded-xl p-4">
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-gray-800 text-sm">{p.productName ?? '(chưa đặt tên)'}</p>
                    {p.productEligible ? (
                      <span className="px-2 py-0.5 bg-green-100 text-green-700 rounded-full text-xs font-medium">Đủ điều kiện</span>
                    ) : (
                      <span className="px-2 py-0.5 bg-red-100 text-red-600 rounded-full text-xs font-medium">Chưa đủ điều kiện</span>
                    )}
                  </div>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {p.voucherRole === 'SUPPLIER' ? `Supplier — SP #${p.productIndex}` : 'User'}
                    {p.techPriorityGroup.some((g) => ['STRATEGIC', 'HIGH_TECH', 'ENCOURAGED'].includes(g)) && (
                      <span className="ml-2 text-amber-600">★ Ưu tiên</span>
                    )}
                  </p>
                </div>
                <div className="flex gap-2 ml-4">
                  <button type="button" onClick={() => { setEditingId(p.id); setShowForm(true); }}
                    className="text-xs px-3 py-1 border border-gray-300 rounded-lg hover:bg-gray-50">Sửa</button>
                  <button type="button" onClick={() => handleDelete(p.id)}
                    className="text-xs px-3 py-1 border border-red-200 text-red-600 rounded-lg hover:bg-red-50">Xóa</button>
                </div>
              </div>

              {/* File upload — khuyến nghị cho mọi sản phẩm đã lưu */}
              <div className="mt-3 pt-3 border-t border-gray-100 grid grid-cols-1 md:grid-cols-2 gap-3">
                <FileUploadField
                  label="Hồ sơ pháp lý (giấy phép, tiêu chuẩn…)"
                  hint="Khuyến nghị khi hasLegal = Có"
                  multiple
                  existingFiles={p.productLegalFiles}
                  uploading={uploadingId === p.id}
                  onUpload={(files) => handleUpload(p.id, 'legal', files)}
                />
                <FileUploadField
                  label="Catalogue / tài liệu giới thiệu sản phẩm"
                  existingFiles={p.productCatalogueFile ? [p.productCatalogueFile] : []}
                  uploading={uploadingId === p.id}
                  onUpload={(files) => handleUpload(p.id, 'catalogue', files)}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {products.length === 0 && !showForm && (
        <div className="p-8 border-2 border-dashed border-gray-200 rounded-xl text-center text-gray-400 text-sm">
          Chưa có sản phẩm/dịch vụ nào. Nhấn "+ Thêm sản phẩm" để bắt đầu.
        </div>
      )}

      {showForm && (
        <div className="bg-white border border-blue-200 rounded-xl p-5 shadow-sm">
          <h4 className="text-sm font-bold text-blue-800 mb-4">
            {editingId ? 'Chỉnh sửa sản phẩm' : 'Thêm sản phẩm/dịch vụ mới'}
          </h4>
          <VoucherFormPanel
            onSave={handleSave}
            onCancel={() => { setShowForm(false); setEditingId(null); }}
            saving={saving}
            nextProductIndex={nextIndex}
            defaultValues={
              editingId
                ? (products.find((p) => p.id === editingId) as unknown as Partial<VoucherForm>)
                : undefined
            }
          />
        </div>
      )}
    </section>
  );
}
