import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding catalog data...');

  // Tỉnh/Thành phố (34 đơn vị sau sáp nhập 2025 — NQ 202/2025/QH15)
  const provinces = [
    { code: 'HANOI',      label: 'Thành phố Hà Nội' },
    { code: 'HAIPHONG',   label: 'Thành phố Hải Phòng' },
    { code: 'HUE',        label: 'Thành phố Huế' },
    { code: 'DANANG',     label: 'Thành phố Đà Nẵng' },
    { code: 'HCMC',       label: 'Thành phố Hồ Chí Minh' },
    { code: 'CANTHO',     label: 'Thành phố Cần Thơ' },
    { code: 'CAOBANG',    label: 'Tỉnh Cao Bằng' },
    { code: 'TUYENQUANG', label: 'Tỉnh Tuyên Quang' },
    { code: 'LAOCAI',     label: 'Tỉnh Lào Cai' },
    { code: 'THAINGUYEN', label: 'Tỉnh Thái Nguyên' },
    { code: 'DIENBIEN',   label: 'Tỉnh Điện Biên' },
    { code: 'LAICHAU',    label: 'Tỉnh Lai Châu' },
    { code: 'SONLA',      label: 'Tỉnh Sơn La' },
    { code: 'LANGSON',    label: 'Tỉnh Lạng Sơn' },
    { code: 'QUANGNINH',  label: 'Tỉnh Quảng Ninh' },
    { code: 'PHUTHO',     label: 'Tỉnh Phú Thọ' },
    { code: 'BACNINH',    label: 'Tỉnh Bắc Ninh' },
    { code: 'HUNGYEN',    label: 'Tỉnh Hưng Yên' },
    { code: 'NINHBINH',   label: 'Tỉnh Ninh Bình' },
    { code: 'THANHHOA',   label: 'Tỉnh Thanh Hóa' },
    { code: 'NGHEAN',     label: 'Tỉnh Nghệ An' },
    { code: 'HATINH',     label: 'Tỉnh Hà Tĩnh' },
    { code: 'QUANGTRI',   label: 'Tỉnh Quảng Trị' },
    { code: 'QUANGNGAI',  label: 'Tỉnh Quảng Ngãi' },
    { code: 'GIALAI',     label: 'Tỉnh Gia Lai' },
    { code: 'DAKLAK',     label: 'Tỉnh Đắk Lắk' },
    { code: 'KHANHHOA',   label: 'Tỉnh Khánh Hòa' },
    { code: 'LAMDONG',    label: 'Tỉnh Lâm Đồng' },
    { code: 'DONGNAI',    label: 'Tỉnh Đồng Nai' },
    { code: 'TAYNINH',    label: 'Tỉnh Tây Ninh' },
    { code: 'VINHLONG',   label: 'Tỉnh Vĩnh Long' },
    { code: 'DONGTHAP',   label: 'Tỉnh Đồng Tháp' },
    { code: 'ANGIANG',    label: 'Tỉnh An Giang' },
    { code: 'CAMAU',      label: 'Tỉnh Cà Mau' },
  ];

  // Ngân hàng / Tổ chức tín dụng
  const banks = [
    { code: 'VCB',      label: 'Vietcombank (VCB)' },
    { code: 'BIDV',     label: 'BIDV' },
    { code: 'VPB',      label: 'VPBank (VPB)' },
    { code: 'TPB',      label: 'TPBank (TPB)' },
    { code: 'MB',       label: 'MB Bank (MB)' },
    { code: 'AGRIBANK', label: 'Agribank' },
    { code: 'OTHER',    label: 'Khác (vui lòng ghi rõ)' },
  ];

  // Nhóm công nghệ ưu tiên (Voucher)
  const techGroups = [
    { code: 'STRATEGIC',  label: 'Sản phẩm thuộc Danh mục Công nghệ chiến lược (vi mạch bán dẫn, AI, công nghệ sinh học tiên tiến…)', meta: { priority: true } },
    { code: 'HIGH_TECH',  label: 'Sản phẩm thuộc Danh mục Công nghệ cao', meta: { priority: true } },
    { code: 'ENCOURAGED', label: 'Sản phẩm thuộc Danh mục Công nghệ khuyến khích chuyển giao (công nghệ sạch, môi trường…)', meta: { priority: true } },
    { code: 'NONE',       label: 'Sản phẩm không thuộc các nhóm trên', meta: { priority: false } },
  ];

  // Loại hình nhiệm vụ ĐMST (2.3.1)
  const taskTypes = [
    { code: 'APPLY_TRANSFER',   label: 'a) Nhiệm vụ ứng dụng, chuyển giao công nghệ',  meta: { tag: 'ND268_TASK_APPLY_TRANSFER' } },
    { code: 'RENEW_TECH',       label: 'b) Nhiệm vụ đổi mới công nghệ',                 meta: { tag: 'ND268_TASK_RENEW_TECH' } },
    { code: 'IP_DEV',           label: 'c) Nhiệm vụ phát triển quyền sở hữu trí tuệ',  meta: { tag: 'ND268_TASK_IP_DEV' } },
    { code: 'PRODUCTIVITY',     label: 'd) Nhiệm vụ nâng cao năng suất, chất lượng',    meta: { tag: 'ND268_TASK_PRODUCTIVITY' } },
    { code: 'STARTUP_SUPPORT',  label: 'đ) Nhiệm vụ hỗ trợ khởi nghiệp sáng tạo',     meta: { tag: 'ND268_TASK_STARTUP_SUPPORT' } },
  ];

  // Nhóm hoạt động ĐMST & KNST (2.4.1) — NĐ265 K6 điểm a–i
  const activityGroups = [
    { code: 'ND265_K6_A',  label: 'Nhóm 1: Đào tạo & Nâng cao năng lực (điểm a) — khóa đào tạo/huấn luyện KNST; thuê chuyên gia trong/ngoài nước' },
    { code: 'ND265_K6_BC', label: 'Nhóm 2: Kết nối mạng lưới & Xúc tiến thương mại (điểm b, c) — hội nghị/hội thảo kết nối ĐMST; khảo sát thị trường, đoàn giao dịch; tư vấn thâm nhập thị trường' },
    { code: 'ND265_K6_D',  label: 'Nhóm 3: Ươm tạo & Cơ sở kỹ thuật cho Startup (điểm d) — co-working, cơ sở ươm tạo, cơ sở kỹ thuật; tư vấn giải mã, chuyển giao công nghệ' },
    { code: 'ND265_K6_DE', label: 'Nhóm 4: Sự kiện, Ngày hội ĐMST & Cuộc thi (điểm đ, e) — mặt bằng, gian hàng, truyền thông Techfest/Innovation Day; cuộc thi & trao giải' },
    { code: 'ND265_K6_G',  label: 'Nhóm 5: Truyền thông & Phát triển văn hóa ĐMST (điểm g) — ấn phẩm, truyền hình, báo chí, mạng xã hội' },
    { code: 'ND265_K6_I',  label: 'Nhóm 6: Phát triển thị trường KH&CN (điểm i) — bản đồ công nghệ; xúc tiến chuyển giao; định giá, giám định công nghệ' },
  ];

  // Đối tượng hưởng lợi (2.4.2)
  const beneficiaries = [
    { code: 'SME',         label: 'Doanh nghiệp nhỏ và vừa' },
    { code: 'STARTUP',     label: 'Doanh nghiệp khởi nghiệp sáng tạo' },
    { code: 'STUDENT',     label: 'Sinh viên' },
    { code: 'RESEARCHER',  label: 'Nhà nghiên cứu' },
    { code: 'SCI_TECH_ENT',label: 'Doanh nghiệp KH&CN' },
    { code: 'COOP',        label: 'Hợp tác xã / hộ kinh doanh' },
    { code: 'OTHER',       label: 'Khác' },
  ];

  // Phạm vi hoạt động (2.4.2)
  const activityScopes = [
    { code: 'INTERNATIONAL', label: 'Cấp Quốc tế' },
    { code: 'NATIONAL',      label: 'Cấp Quốc gia' },
    { code: 'REGIONAL',      label: 'Cấp Vùng' },
    { code: 'PROVINCIAL',    label: 'Cấp Tỉnh, Thành phố' },
  ];

  // Mục đích sử dụng vốn vay (2.1.4)
  const loanPurposes = [
    { code: 'EQUIPMENT',  label: 'Mua sắm trang thiết bị, máy móc phục vụ ứng dụng công nghệ, ĐMST' },
    { code: 'PROD_LINE',  label: 'Mua sắm dây chuyền sản xuất phục vụ chuyển giao, đổi mới công nghệ' },
    { code: 'OTHER_TECH', label: 'Triển khai nội dung ứng dụng/chuyển giao/đổi mới công nghệ khác' },
  ];

  // Kết quả đầu ra nhiệm vụ (2.3.4)
  const taskOutputs = [
    { code: 'PROTOTYPE',          label: 'Sản phẩm mẫu (prototype) được kiểm chứng thực tế' },
    { code: 'CERTIFIED_PRODUCT',  label: 'Sản phẩm mới/cải tiến đạt chứng nhận tiêu chuẩn' },
    { code: 'PROCESS_LINE',       label: 'Quy trình công nghệ/dây chuyền sản xuất được hoàn thiện' },
    { code: 'IP_ASSET',           label: 'Bằng sáng chế/GPHI/Phần mềm/Bản quyền SHTT' },
    { code: 'NEW_BIZ_MODEL',      label: 'Mô hình kinh doanh/dịch vụ mới' },
  ];

  // Thẻ khó khăn (Phần C)
  const feedbackTags = [
    { code: 'ADMIN_COMPLEX', label: 'Thủ tục hành chính phức tạp' },
    { code: 'COLLATERAL',    label: 'Khó đáp ứng điều kiện vốn đối ứng/tài sản đảm bảo' },
    { code: 'SLOW_APPROVAL', label: 'Thời gian xét duyệt kéo dài' },
    { code: 'OTHER',         label: 'Khác' },
  ];

  // VSIC 2018 — Mã ngành kinh tế VN (cấp 1: A–U)
  const fieldVsic = [
    { code: 'A', label: 'A - Nông nghiệp, lâm nghiệp và thủy sản' },
    { code: 'B', label: 'B - Khai khoáng' },
    { code: 'C', label: 'C - Công nghiệp chế biến, chế tạo' },
    { code: 'D', label: 'D - Sản xuất và phân phối điện, khí đốt, nước nóng, hơi nước và điều hòa không khí' },
    { code: 'E', label: 'E - Cung cấp nước; hoạt động quản lý và xử lý rác thải, nước thải' },
    { code: 'F', label: 'F - Xây dựng' },
    { code: 'G', label: 'G - Bán buôn và bán lẻ; sửa chữa ô tô, mô tô, xe máy và xe có động cơ khác' },
    { code: 'H', label: 'H - Vận tải, kho bãi' },
    { code: 'I', label: 'I - Dịch vụ lưu trú và ăn uống' },
    { code: 'J', label: 'J - Thông tin và truyền thông' },
    { code: 'K', label: 'K - Hoạt động tài chính, ngân hàng và bảo hiểm' },
    { code: 'L', label: 'L - Hoạt động kinh doanh bất động sản' },
    { code: 'M', label: 'M - Hoạt động chuyên môn, khoa học và công nghệ' },
    { code: 'N', label: 'N - Hoạt động hành chính và dịch vụ hỗ trợ' },
    { code: 'O', label: 'O - Hoạt động của Đảng cộng sản, tổ chức chính trị - xã hội, quản lý nhà nước, an ninh quốc phòng, đảm bảo xã hội bắt buộc' },
    { code: 'P', label: 'P - Giáo dục và đào tạo' },
    { code: 'Q', label: 'Q - Y tế và hoạt động trợ giúp xã hội' },
    { code: 'R', label: 'R - Nghệ thuật, vui chơi và giải trí' },
    { code: 'S', label: 'S - Hoạt động dịch vụ khác' },
    { code: 'T', label: 'T - Hoạt động làm thuê các công việc trong các hộ gia đình, sản xuất sản phẩm vật chất và dịch vụ tự tiêu dùng của hộ gia đình' },
    { code: 'U', label: 'U - Hoạt động của các tổ chức và cơ quan quốc tế' },
  ];

  // Lĩnh vực KH&CN theo TT24/2025/TT-BKHCN (cấp 1)
  const fieldTt24 = [
    { code: 'TT24_1', label: '1. Khoa học tự nhiên' },
    { code: 'TT24_2', label: '2. Khoa học kỹ thuật và công nghệ' },
    { code: 'TT24_3', label: '3. Khoa học y, dược' },
    { code: 'TT24_4', label: '4. Khoa học nông nghiệp' },
    { code: 'TT24_5', label: '5. Khoa học xã hội' },
    { code: 'TT24_6', label: '6. Khoa học nhân văn' },
  ];

  // CONFIG — Ngưỡng pháp lý (NĐ268, NĐ265)
  const configs = [
    { code: 'RATE_SUPPORT_PCT',       label: '% lãi suất được hỗ trợ', meta: { value: 50, unit: '%', ref: 'NĐ268 Đ21.2' } },
    { code: 'RATE_SUPPORT_CAP',       label: 'Trần lãi suất hỗ trợ (%/năm)', meta: { value: 6.0, unit: '%/năm', ref: 'NĐ268 Đ21.2' } },
    { code: 'RATE_TERM_MAX_MONTHS',   label: 'Thời hạn hỗ trợ tối đa (tháng)', meta: { value: 60, unit: 'tháng', ref: 'NĐ268 Đ21.1' } },
    { code: 'RATE_MIN_REMAIN_MONTHS', label: 'Tối thiểu thời hạn còn lại (tháng)', meta: { value: 12, unit: 'tháng', ref: 'NĐ268 Đ21.1' } },
    { code: 'VOUCHER_MAX_PRODUCTS',   label: 'Số sản phẩm tối đa/năm tài chính (Supplier)', meta: { value: 3, ref: 'NĐ268 Đ23.2b' } },
    { code: 'SURVEY_YEAR',            label: 'Năm khảo sát', meta: { value: 2027 } },
  ];

  type CatalogItem = {
    type: string;
    code: string;
    label: string;
    sortOrder?: number;
    meta?: Record<string, unknown>;
  };

  const allItems: CatalogItem[] = [
    ...provinces.map((p, i) => ({ type: 'PROVINCE', ...p, sortOrder: i })),
    ...banks.map((b, i) => ({ type: 'BANK', ...b, sortOrder: i })),
    ...techGroups.map((t, i) => ({ type: 'TECH_GROUP', ...t, sortOrder: i })),
    ...taskTypes.map((t, i) => ({ type: 'TASK_TYPE', ...t, sortOrder: i })),
    ...activityGroups.map((a, i) => ({ type: 'ACTIVITY_GROUP', ...a, sortOrder: i })),
    ...beneficiaries.map((b, i) => ({ type: 'BENEFICIARY', ...b, sortOrder: i })),
    ...activityScopes.map((s, i) => ({ type: 'ACTIVITY_SCOPE', ...s, sortOrder: i })),
    ...loanPurposes.map((l, i) => ({ type: 'LOAN_PURPOSE', ...l, sortOrder: i })),
    ...taskOutputs.map((t, i) => ({ type: 'TASK_OUTPUT', ...t, sortOrder: i })),
    ...feedbackTags.map((f, i) => ({ type: 'FEEDBACK_TAG', ...f, sortOrder: i })),
    ...fieldVsic.map((v, i) => ({ type: 'FIELD_VSIC', ...v, sortOrder: i })),
    ...fieldTt24.map((t, i) => ({ type: 'FIELD_TT24', ...t, sortOrder: i })),
    ...configs.map((c, i) => ({ type: 'CONFIG', ...c, sortOrder: i })),
  ];

  let inserted = 0;
  for (const item of allItems) {
    await prisma.catalog.upsert({
      where: { type_code: { type: item.type, code: item.code } },
      update: { label: item.label, sortOrder: item.sortOrder ?? 0, meta: item.meta ?? null },
      create: {
        type: item.type,
        code: item.code,
        label: item.label,
        sortOrder: item.sortOrder ?? 0,
        meta: item.meta ?? null,
        isActive: true,
      },
    });
    inserted++;
  }

  console.log(`Seeded ${inserted} catalog items.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
