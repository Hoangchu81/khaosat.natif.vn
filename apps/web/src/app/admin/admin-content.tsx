'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

interface Organization {
  orgName?: string; taxCode?: string; provinceCode?: string; addressDetail?: string;
  orgType?: string; mainFieldCode?: string; mainFieldLabel?: string;
  contactName?: string; contactPosition?: string; contactPhone?: string; contactEmail?: string;
}
interface Submission {
  id: string; status: string; trackingCode?: string; needs?: string[];
  createdAt?: string; updatedAt?: string; submittedAt?: string;
  organization?: Organization;
  rateSupports?: any[]; voucherProducts?: any[]; innovationTasks?: any[]; innovationActivities?: any[];
}

const STATUS_LABEL: Record<string, string> = {
  SUBMITTED: 'Chờ duyệt', UNDER_REVIEW: 'Đang duyệt', NEED_MORE_INFO: 'Cần bổ sung',
  ACCEPTED: 'Chấp thuận', REJECTED: 'Từ chối', DRAFT: 'Nháp',
};
const STATUS_STYLE: Record<string, string> = {
  SUBMITTED: 'bg-yellow-100 text-yellow-800', UNDER_REVIEW: 'bg-blue-100 text-blue-800',
  NEED_MORE_INFO: 'bg-orange-100 text-orange-800', ACCEPTED: 'bg-green-100 text-green-800',
  REJECTED: 'bg-red-100 text-red-800', DRAFT: 'bg-gray-100 text-gray-600',
};
const NEED_LABEL: Record<string, string> = {
  RATE: 'Hỗ trợ lãi suất', VOUCHER: 'Voucher', TASK: 'Nhiệm vụ ĐMST', ACTIVITY: 'Hoạt động ĐMST',
};
const ORGTYPE_LABEL: Record<string, string> = {
  STARTUP: 'DN khởi nghiệp sáng tạo', SCIENCE_TECH: 'DN khoa học & công nghệ',
  HIGH_TECH: 'DN công nghệ cao', RESEARCH_ORG: 'Tổ chức KH&CN', OTHER: 'Khác',
};
const TABS = ['SUBMITTED', 'UNDER_REVIEW', 'ACCEPTED', 'REJECTED'];

const vnd = (v: any) => {
  const n = Number(v); return isNaN(n) ? '—' : n.toLocaleString('vi-VN') + ' đ';
};

function Field({ label, value }: { label: string; value: any }) {
  return (
    <div className="py-1">
      <span className="text-xs text-gray-500">{label}: </span>
      <span className="text-sm text-gray-900 font-medium">{value ?? '—'}</span>
    </div>
  );
}

export default function AdminContent() {
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [filter, setFilter] = useState('SUBMITTED');
  const [exportType, setExportType] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [detail, setDetail] = useState<Submission | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [acting, setActing] = useState(false);

  const token = () => (typeof window !== 'undefined' ? localStorage.getItem('accessToken') || '' : '');

  const load = async () => {
    setLoading(true); setError('');
    try {
      const res = await fetch(`/api/admin/submissions?status=${filter}`, { headers: { Authorization: `Bearer ${token()}` } });
      if (res.status === 401 || res.status === 403) { setError('Bạn cần đăng nhập bằng tài khoản cán bộ Quỹ.'); setSubmissions([]); return; }
      const data = await res.json();
      setSubmissions(data.submissions || []);
    } catch { setError('Không tải được dữ liệu.'); } finally { setLoading(false); }
  };
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [filter]);

  const viewDetail = async (id: string) => {
    setDetailLoading(true); setDetail({ id } as Submission);
    try {
      const res = await fetch(`/api/admin/submissions/${id}`, { headers: { Authorization: `Bearer ${token()}` } });
      if (res.ok) setDetail(await res.json());
    } catch { /* ignore */ } finally { setDetailLoading(false); }
  };

  const changeStatus = async (id: string, newStatus: string) => {
    setActing(true);
    try {
      const res = await fetch(`/api/admin/submissions/${id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token()}` },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) { setDetail(null); setSubmissions(prev => prev.filter(s => s.id !== id)); }
      else alert('Cập nhật trạng thái thất bại.');
    } catch { alert('Lỗi kết nối.'); } finally { setActing(false); }
  };

  const exportExcel = async () => {
    const res = await fetch(`/api/admin/export?type=${exportType}`, { headers: { Authorization: `Bearer ${token()}` } });
    if (res.ok) {
      const blob = await res.blob(); const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = `khaosat-natif-2027-${exportType}.xlsx`; a.click();
      window.URL.revokeObjectURL(url);
    } else alert('Xuất Excel thất bại. Đăng nhập lại bằng tài khoản cán bộ Quỹ.');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-blue-900 text-white">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/natif-logo.svg" alt="NATIF" className="h-10 w-auto bg-white rounded px-2 py-1" />
            <div>
              <h1 className="text-lg font-bold leading-tight">Quản trị khảo sát NATIF 2027</h1>
              <p className="text-blue-200 text-xs">Quỹ Đổi mới công nghệ quốc gia</p>
            </div>
          </div>
          <div className="flex gap-3 items-center">
            <select value={exportType} onChange={(e) => setExportType(e.target.value)} className="px-3 py-2 rounded-lg text-sm text-gray-800 border-0">
              <option value="ALL">Tất cả nhu cầu</option>
              <option value="RATE">2.1 Hỗ trợ lãi suất</option>
              <option value="VOUCHER">2.2 Voucher</option>
              <option value="TASK">2.3 Nhiệm vụ ĐMST</option>
              <option value="ACTIVITY">2.4 Hoạt động ĐMST</option>
            </select>
            <button onClick={exportExcel} className="px-4 py-2 bg-amber-500 text-blue-900 rounded-lg text-sm font-semibold hover:bg-amber-400">⬇ Xuất Excel</button>
            <Link href="/" className="px-4 py-2 border border-blue-300 rounded-lg text-sm hover:bg-blue-800">Trang chủ</Link>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 py-8">
        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
            {error} <Link href="/auth/login" className="underline font-medium">Đăng nhập</Link>
          </div>
        )}

        <div className="mb-6 flex flex-wrap gap-2">
          {TABS.map(s => (
            <button key={s} onClick={() => setFilter(s)}
              className={`px-4 py-2 rounded-lg text-sm transition ${filter === s ? 'bg-blue-700 text-white' : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'}`}>
              {STATUS_LABEL[s]}
            </button>
          ))}
        </div>

        {loading ? <p className="text-center py-12 text-gray-500">Đang tải…</p>
        : submissions.length === 0 ? (
          <div className="p-12 bg-white rounded-xl border text-center text-gray-400">Không có hồ sơ ở trạng thái "{STATUS_LABEL[filter]}".</div>
        ) : (
          <div className="bg-white shadow-sm rounded-xl overflow-hidden border">
            <table className="w-full text-sm">
              <thead className="bg-gray-100 border-b text-gray-700">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold">Mã hồ sơ</th>
                  <th className="px-4 py-3 text-left font-semibold">Doanh nghiệp</th>
                  <th className="px-4 py-3 text-left font-semibold">Nhu cầu</th>
                  <th className="px-4 py-3 text-left font-semibold">Trạng thái</th>
                  <th className="px-4 py-3 text-center font-semibold">Hành động</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {submissions.map(sub => (
                  <tr key={sub.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-mono text-xs text-gray-600">{sub.trackingCode || `#${sub.id}`}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-gray-900">{sub.organization?.orgName || '—'}</p>
                      <p className="text-xs text-gray-500">{sub.organization?.taxCode} · {sub.organization?.contactName}</p>
                    </td>
                    <td className="px-4 py-3"><div className="flex flex-wrap gap-1">{(sub.needs || []).map(n => <span key={n} className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded text-xs">{NEED_LABEL[n] || n}</span>)}</div></td>
                    <td className="px-4 py-3"><span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${STATUS_STYLE[sub.status] || 'bg-gray-100'}`}>{STATUS_LABEL[sub.status] || sub.status}</span></td>
                    <td className="px-4 py-3 text-center">
                      <button onClick={() => viewDetail(sub.id)} className="px-3 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-medium hover:bg-blue-700">Xem chi tiết</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* DETAIL MODAL */}
      {detail && (
        <div className="fixed inset-0 bg-black/50 flex items-start justify-center z-50 p-4 overflow-y-auto" onClick={() => setDetail(null)}>
          <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full my-8" onClick={(e) => e.stopPropagation()}>
            <div className="sticky top-0 bg-blue-900 text-white px-6 py-4 rounded-t-xl flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold">Chi tiết hồ sơ khảo sát</h2>
                <p className="text-blue-200 text-xs font-mono">{detail.trackingCode || `#${detail.id}`}</p>
              </div>
              <button onClick={() => setDetail(null)} className="text-2xl leading-none hover:text-amber-300">×</button>
            </div>

            <div className="p-6 space-y-6 max-h-[70vh] overflow-y-auto">
              {detailLoading ? <p className="text-center py-8 text-gray-500">Đang tải chi tiết…</p> : (
                <>
                  {/* Tổ chức */}
                  <section>
                    <h3 className="font-bold text-blue-900 border-b pb-1 mb-2">🏢 Thông tin đơn vị</h3>
                    <div className="grid sm:grid-cols-2 gap-x-6">
                      <Field label="Tên doanh nghiệp" value={detail.organization?.orgName} />
                      <Field label="Mã số thuế" value={detail.organization?.taxCode} />
                      <Field label="Loại hình" value={ORGTYPE_LABEL[detail.organization?.orgType || ''] || detail.organization?.orgType} />
                      <Field label="Tỉnh/TP" value={detail.organization?.provinceCode} />
                      <Field label="Địa chỉ" value={detail.organization?.addressDetail} />
                      <Field label="Lĩnh vực" value={detail.organization?.mainFieldLabel || detail.organization?.mainFieldCode} />
                      <Field label="Người liên hệ" value={detail.organization?.contactName} />
                      <Field label="Chức vụ" value={detail.organization?.contactPosition} />
                      <Field label="Điện thoại" value={detail.organization?.contactPhone} />
                      <Field label="Email" value={detail.organization?.contactEmail} />
                    </div>
                  </section>

                  {/* 2.1 Lãi suất */}
                  {(detail.rateSupports || []).length > 0 && (
                    <section>
                      <h3 className="font-bold text-blue-900 border-b pb-1 mb-2">💰 2.1 Hỗ trợ lãi suất vay</h3>
                      {detail.rateSupports!.map((rs, i) => (
                        <div key={i} className="bg-blue-50 rounded-lg p-3 mb-2">
                          <p className="font-semibold text-sm text-gray-900 mb-1">{rs.projectName}</p>
                          <div className="grid sm:grid-cols-2 gap-x-6">
                            <Field label="Ngân hàng" value={rs.bankName === 'OTHER' ? rs.bankNameOther : rs.bankName} />
                            <Field label="Chi nhánh" value={rs.bankBranch} />
                            <Field label="Tổng vay" value={vnd(rs.loanTotal)} />
                            <Field label="Phần ĐMST" value={vnd(rs.loanInnovationPart)} />
                            <Field label="Lãi suất HĐ" value={`${rs.loanInterestRate}%/năm`} />
                            <Field label="Thời hạn" value={`${rs.loanTermMonths} tháng`} />
                            <Field label="Hỗ trợ ước tính" value={vnd(rs.loanSupportEstimate)} />
                            <Field label="Nhãn pháp lý" value={rs.tag} />
                          </div>
                        </div>
                      ))}
                    </section>
                  )}

                  {/* 2.2 Voucher */}
                  {(detail.voucherProducts || []).length > 0 && (
                    <section>
                      <h3 className="font-bold text-blue-900 border-b pb-1 mb-2">🎟 2.2 Voucher hỗ trợ tài chính</h3>
                      {detail.voucherProducts!.map((vp, i) => (
                        <div key={i} className="bg-amber-50 rounded-lg p-3 mb-2">
                          <p className="font-semibold text-sm text-gray-900 mb-1">{vp.productName}</p>
                          <div className="grid sm:grid-cols-2 gap-x-6">
                            <Field label="Vai trò" value={vp.voucherRole} />
                            <Field label="Nhóm công nghệ" value={Array.isArray(vp.techPriorityGroup) ? vp.techPriorityGroup.join(', ') : vp.techPriorityGroup} />
                            <Field label="Giá niêm yết" value={vnd(vp.listedPrice)} />
                            <Field label="Giảm giá/voucher" value={vnd(vp.voucherDiscount)} />
                            <Field label="Số lượng voucher" value={vp.voucherQuantity} />
                            <Field label="Dự toán hỗ trợ" value={vnd(Number(vp.voucherDiscount || 0) * Number(vp.voucherQuantity || 0))} />
                            <Field label="Đủ điều kiện" value={vp.productEligible ? 'Có' : 'Không'} />
                            <Field label="Đã cam kết (Phần 4)" value={vp.supplierCommitment ? '✓ Đã cam kết' : 'Chưa'} />
                            <Field label="Nhãn pháp lý" value={vp.tag} />
                          </div>
                        </div>
                      ))}
                    </section>
                  )}

                  {/* 2.3 Nhiệm vụ */}
                  {(detail.innovationTasks || []).length > 0 && (
                    <section>
                      <h3 className="font-bold text-blue-900 border-b pb-1 mb-2">🔬 2.3 Nhiệm vụ ĐMST</h3>
                      {detail.innovationTasks!.map((t, i) => (
                        <div key={i} className="bg-purple-50 rounded-lg p-3 mb-2">
                          <p className="font-semibold text-sm text-gray-900 mb-1">{t.taskName}</p>
                          <div className="grid sm:grid-cols-2 gap-x-6">
                            <Field label="Loại nhiệm vụ" value={t.taskType} />
                            <Field label="Tổng chi phí" value={vnd(t.taskTotalCost)} />
                            <Field label="Vốn đối ứng" value={vnd(t.taskSelfFund)} />
                            <Field label="Đề nghị Quỹ" value={vnd(t.taskFundRequest)} />
                            <Field label="Nhãn pháp lý" value={t.tag} />
                          </div>
                        </div>
                      ))}
                    </section>
                  )}

                  {/* 2.4 Hoạt động */}
                  {(detail.innovationActivities || []).length > 0 && (
                    <section>
                      <h3 className="font-bold text-blue-900 border-b pb-1 mb-2">🚀 2.4 Hoạt động ĐMST</h3>
                      {detail.innovationActivities!.map((a, i) => (
                        <div key={i} className="bg-emerald-50 rounded-lg p-3 mb-2">
                          <p className="font-semibold text-sm text-gray-900 mb-1">{a.activityName}</p>
                          <div className="grid sm:grid-cols-2 gap-x-6">
                            <Field label="Phạm vi" value={a.activityScope} />
                            <Field label="Tổng chi phí" value={vnd(a.activityTotalCost)} />
                            <Field label="Vốn đối ứng" value={vnd(a.activitySelfFund)} />
                            <Field label="Đề nghị Quỹ" value={vnd(a.activityFundRequest)} />
                            <Field label="KPI tổ chức" value={a.kpiOrgsSupported} />
                            <Field label="KPI người tham gia" value={a.kpiParticipants} />
                            <Field label="Nhãn pháp lý" value={a.tag} />
                          </div>
                        </div>
                      ))}
                    </section>
                  )}
                </>
              )}
            </div>

            {/* Action footer */}
            {!detailLoading && (
              <div className="sticky bottom-0 bg-gray-50 border-t px-6 py-4 rounded-b-xl flex items-center justify-between">
                <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${STATUS_STYLE[detail.status || ''] || 'bg-gray-100'}`}>
                  {STATUS_LABEL[detail.status || ''] || detail.status}
                </span>
                <div className="flex gap-2">
                  <button disabled={acting} onClick={() => changeStatus(detail.id, 'UNDER_REVIEW')} className="px-4 py-2 border border-blue-300 text-blue-700 rounded-lg text-sm font-medium hover:bg-blue-50 disabled:opacity-50">Đánh dấu đang duyệt</button>
                  <button disabled={acting} onClick={() => changeStatus(detail.id, 'REJECTED')} className="px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 disabled:opacity-50">✕ Từ chối</button>
                  <button disabled={acting} onClick={() => changeStatus(detail.id, 'ACCEPTED')} className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 disabled:opacity-50">✓ Duyệt</button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
