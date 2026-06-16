'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { OrganizationSchema } from '@khaosat/shared';
import type { z } from 'zod';
import { api, saveSurveyToken } from '@/lib/api';
import { OrgTypeLabel, FieldRefType } from '@khaosat/shared';
import { WizardStepBar } from '@/components/survey/WizardStepBar';

type OrgFormData = z.infer<typeof OrganizationSchema>;

const PROVINCES_STATIC = [
  { code: 'HANOI', label: 'Thành phố Hà Nội' },
  { code: 'HAIPHONG', label: 'Thành phố Hải Phòng' },
  { code: 'HUE', label: 'Thành phố Huế' },
  { code: 'DANANG', label: 'Thành phố Đà Nẵng' },
  { code: 'HCMC', label: 'Thành phố Hồ Chí Minh' },
  { code: 'CANTHO', label: 'Thành phố Cần Thơ' },
  { code: 'CAOBANG', label: 'Tỉnh Cao Bằng' },
  { code: 'TUYENQUANG', label: 'Tỉnh Tuyên Quang' },
  { code: 'LAOCAI', label: 'Tỉnh Lào Cai' },
  { code: 'THAINGUYEN', label: 'Tỉnh Thái Nguyên' },
  { code: 'DIENBIEN', label: 'Tỉnh Điện Biên' },
  { code: 'LAICHAU', label: 'Tỉnh Lai Châu' },
  { code: 'SONLA', label: 'Tỉnh Sơn La' },
  { code: 'LANGSON', label: 'Tỉnh Lạng Sơn' },
  { code: 'QUANGNINH', label: 'Tỉnh Quảng Ninh' },
  { code: 'PHUTHO', label: 'Tỉnh Phú Thọ' },
  { code: 'BACNINH', label: 'Tỉnh Bắc Ninh' },
  { code: 'HUNGYEN', label: 'Tỉnh Hưng Yên' },
  { code: 'NINHBINH', label: 'Tỉnh Ninh Bình' },
  { code: 'THANHHOA', label: 'Tỉnh Thanh Hóa' },
  { code: 'NGHEAN', label: 'Tỉnh Nghệ An' },
  { code: 'HATINH', label: 'Tỉnh Hà Tĩnh' },
  { code: 'QUANGTRI', label: 'Tỉnh Quảng Trị' },
  { code: 'QUANGNGAI', label: 'Tỉnh Quảng Ngãi' },
  { code: 'GIALAI', label: 'Tỉnh Gia Lai' },
  { code: 'DAKLAK', label: 'Tỉnh Đắk Lắk' },
  { code: 'KHANHHOA', label: 'Tỉnh Khánh Hòa' },
  { code: 'LAMDONG', label: 'Tỉnh Lâm Đồng' },
  { code: 'DONGNAI', label: 'Tỉnh Đồng Nai' },
  { code: 'TAYNINH', label: 'Tỉnh Tây Ninh' },
  { code: 'VINHLONG', label: 'Tỉnh Vĩnh Long' },
  { code: 'DONGTHAP', label: 'Tỉnh Đồng Tháp' },
  { code: 'ANGIANG', label: 'Tỉnh An Giang' },
  { code: 'CAMAU', label: 'Tỉnh Cà Mau' },
];

export default function SurveyStep1Page() {
  const router = useRouter();
  const [taxCodeLooking, setTaxCodeLooking] = useState(false);
  const [autoFilled, setAutoFilled] = useState(false);
  const [alreadyRegistered, setAlreadyRegistered] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [loading, setLoading] = useState(false);

  const {
    register, handleSubmit, watch, setValue, formState: { errors },
  } = useForm<OrgFormData>({
    resolver: zodResolver(OrganizationSchema),
  });

  const orgType = watch('orgType');
  const taxCode = watch('taxCode');
  const requiresCert = orgType === 'SCI_TECH' || orgType === 'HIGH_TECH';

  // Auto-fill MST sau khi người dùng nhập đủ 10 hoặc 13 ký tự
  useEffect(() => {
    const val = (taxCode ?? '').trim();
    if (val.length !== 10 && val.length !== 14) return;
    const timeout = setTimeout(async () => {
      setTaxCodeLooking(true);
      setAutoFilled(false);
      try {
        const result = await api.organizations.lookup(val);
        if (result) {
          setValue('orgName', result.orgName, { shouldValidate: true });
          if (result.addressDetail) setValue('addressDetail', result.addressDetail);
          if (result.provinceCode) setValue('provinceCode', result.provinceCode, { shouldValidate: true });
          setAutoFilled(true);
          setAlreadyRegistered(result.alreadyRegistered);
        }
      } catch {
        // Lỗi API lookup không block UI
      } finally {
        setTaxCodeLooking(false);
      }
    }, 600);
    return () => clearTimeout(timeout);
  }, [taxCode, setValue]);

  const onSubmit = async (data: OrgFormData) => {
    setSubmitError('');
    setLoading(true);
    try {
      const res = await api.publicSurvey.start(data);
      saveSurveyToken(res.surveyToken);
      router.push('/survey/step2');
    } catch (e: unknown) {
      setSubmitError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header wizard */}
      <div className="bg-blue-800 text-white py-4 px-6">
        <div className="max-w-3xl mx-auto">
          <h1 className="text-lg font-bold">Khảo sát nhu cầu NATIF 2027</h1>
          <WizardStepBar currentStep={1} />
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 py-8">
        <h2 className="text-xl font-bold text-gray-800 mb-6">
          Bước 1 — Thông tin định danh đơn vị
        </h2>

        {submitError && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
            {submitError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 bg-white p-6 rounded-xl shadow-sm">
          {/* A1. Mã số thuế */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">
              A1. Mã số thuế (MST) <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                {...register('taxCode')}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="10 chữ số (hoặc 13 chữ số cho chi nhánh)"
                maxLength={14}
              />
              {taxCodeLooking && (
                <span className="absolute right-3 top-2.5 text-xs text-blue-500 animate-pulse">
                  Đang tra cứu…
                </span>
              )}
            </div>
            {errors.taxCode && <p className="text-red-500 text-xs mt-1">{errors.taxCode.message}</p>}
            {autoFilled && (
              <p className="text-green-600 text-xs mt-1">
                {alreadyRegistered
                  ? '⚠️ MST này đã có hồ sơ trên hệ thống.'
                  : '✓ Đã tự động điền thông tin từ Cổng đăng ký DN quốc gia.'}
              </p>
            )}
          </div>

          {/* A2. Tên đơn vị */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">
              A2. Tên đầy đủ DN/Tổ chức <span className="text-red-500">*</span>
            </label>
            <input
              {...register('orgName')}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Ghi đầy đủ theo CNĐKKD/Quyết định thành lập"
            />
            {errors.orgName && <p className="text-red-500 text-xs mt-1">{errors.orgName.message}</p>}
          </div>

          {/* A3. Địa chỉ */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">
                A3.1 Tỉnh/Thành phố <span className="text-red-500">*</span>
              </label>
              <select
                {...register('provinceCode')}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
              >
                <option value="">— Chọn tỉnh/thành phố —</option>
                {PROVINCES_STATIC.map((p) => (
                  <option key={p.code} value={p.code}>{p.label}</option>
                ))}
              </select>
              {errors.provinceCode && (
                <p className="text-red-500 text-xs mt-1">{errors.provinceCode.message}</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">
                A3.2 Địa chỉ chi tiết
              </label>
              <input
                {...register('addressDetail')}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Số nhà, đường, phường/xã"
              />
            </div>
          </div>

          {/* A4. Loại hình */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              A4.1 Loại hình đơn vị <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {Object.entries(OrgTypeLabel).map(([value, label]) => (
                <label key={value} className="flex items-center gap-2 cursor-pointer p-2 border rounded-lg hover:bg-blue-50">
                  <input type="radio" value={value} {...register('orgType')} className="accent-blue-700" />
                  <span className="text-sm">{label}</span>
                </label>
              ))}
            </div>
            {errors.orgType && <p className="text-red-500 text-xs mt-1">{errors.orgType.message}</p>}
            {orgType === 'OTHER' && (
              <input
                {...register('orgTypeOther')}
                className="w-full mt-2 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Vui lòng ghi rõ loại hình đơn vị của bạn"
              />
            )}
          </div>

          {/* A4.2 Chứng nhận KH&CN — conditional */}
          {requiresCert && (
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <label className="block text-sm font-semibold text-gray-700 mb-1">
                A4.2 Mã số giấy chứng nhận KH&CN <span className="text-red-500">*</span>
              </label>
              <input
                {...register('sciTechCertCode')}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                placeholder="Số giấy chứng nhận hoặc mã sản phẩm"
              />
              {errors.sciTechCertCode && (
                <p className="text-red-500 text-xs mt-1">{errors.sciTechCertCode.message}</p>
              )}
            </div>
          )}

          {/* A5. Lĩnh vực */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              A5. Lĩnh vực SX-KD / Nghiên cứu chính <span className="text-red-500">*</span>
            </label>
            <div className="flex gap-4 mb-2">
              {[FieldRefType.VSIC, FieldRefType.TT24].map((ref) => (
                <label key={ref} className="flex items-center gap-2 cursor-pointer">
                  <input type="radio" value={ref} {...register('mainFieldRef')} className="accent-blue-700" />
                  <span className="text-sm">{ref === 'VSIC' ? 'Mã VSIC 2018 (DN)' : 'TT24/2025 (Viện/Trường)'}</span>
                </label>
              ))}
            </div>
            <input
              {...register('mainFieldCode')}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Nhập mã hoặc tên lĩnh vực"
            />
          </div>

          {/* A6. Người liên hệ */}
          <fieldset className="border border-gray-200 rounded-lg p-4">
            <legend className="text-sm font-semibold text-gray-700 px-2">A6. Người liên hệ / Đại diện kê khai</legend>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
              <div>
                <label className="block text-xs text-gray-600 mb-1">Họ và tên <span className="text-red-500">*</span></label>
                <input {...register('contactName')} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
                {errors.contactName && <p className="text-red-500 text-xs mt-1">{errors.contactName.message}</p>}
              </div>
              <div>
                <label className="block text-xs text-gray-600 mb-1">Chức vụ</label>
                <input {...register('contactPosition')} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
              </div>
              <div>
                <label className="block text-xs text-gray-600 mb-1">Điện thoại <span className="text-red-500">*</span></label>
                <input
                  {...register('contactPhone')}
                  type="tel"
                  maxLength={10}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  placeholder="0912345678"
                />
                {errors.contactPhone && <p className="text-red-500 text-xs mt-1">{errors.contactPhone.message}</p>}
              </div>
              <div>
                <label className="block text-xs text-gray-600 mb-1">Email <span className="text-red-500">*</span></label>
                <input {...register('contactEmail')} type="email" className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" placeholder="contact@company.vn" />
                {errors.contactEmail && <p className="text-red-500 text-xs mt-1">{errors.contactEmail.message}</p>}
              </div>
            </div>
          </fieldset>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={loading}
              className="px-8 py-2.5 bg-blue-700 text-white rounded-lg font-semibold hover:bg-blue-800 disabled:opacity-50 transition-colors"
            >
              {loading ? 'Đang lưu…' : 'Lưu & Tiếp tục →'}
            </button>
          </div>
        </form>

        <p className="text-xs text-gray-400 text-center mt-4">
          Dữ liệu được lưu nháp tự động. Bạn có thể quay lại chỉnh sửa bất kỳ lúc nào trước khi nộp.
        </p>
      </div>
    </div>
  );
}
