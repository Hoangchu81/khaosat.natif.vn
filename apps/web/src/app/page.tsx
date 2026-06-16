import Link from 'next/link';

const PROGRAMS = [
  {
    no: '01',
    title: 'Đề xuất nhiệm vụ Hỗ trợ lãi suất vay',
    legal: 'NĐ 265/2025/NĐ-CP',
    desc: 'Hỗ trợ 50% lãi suất vay theo hợp đồng tín dụng, tối đa không quá 6%/năm, thời hạn đến 05 năm cho dự án ứng dụng, chuyển giao, đổi mới công nghệ.',
    accent: 'from-blue-600 to-blue-700', ring: 'border-blue-600', chip: 'bg-blue-100 text-blue-700',
    icon: '💰',
  },
  {
    no: '02',
    title: 'Đề xuất nhiệm vụ Hỗ trợ thông qua phiếu hỗ trợ tài chính',
    legal: 'NĐ 268/2025/NĐ-CP, Điều 23',
    desc: 'Cấp voucher giảm giá để thúc đẩy thương mại hóa sản phẩm mới, dịch vụ mới. Mỗi đơn vị tối đa 03 sản phẩm/dịch vụ trong 01 năm tài chính.',
    accent: 'from-amber-500 to-amber-600', ring: 'border-amber-500', chip: 'bg-amber-100 text-amber-700',
    icon: '🎟️',
  },
  {
    no: '03',
    title: 'Đề xuất nhiệm vụ Đổi mới sáng tạo tài trợ/đặt hàng',
    legal: 'NĐ 265/2025/NĐ-CP, Điều 6',
    desc: 'Tài trợ một phần hoặc toàn bộ kinh phí không hoàn lại cho dự án, nhiệm vụ đổi mới sáng tạo: nghiên cứu, chuyển giao công nghệ, tài sản trí tuệ, thử nghiệm sản phẩm.',
    accent: 'from-emerald-600 to-emerald-700', ring: 'border-emerald-600', chip: 'bg-emerald-100 text-emerald-700',
    icon: '🔬',
  },
];

export default function HomePage() {
  return (
    <main className="min-h-screen bg-white text-gray-800">
      {/* Letterhead */}
      <header className="bg-gradient-to-r from-blue-900 via-blue-800 to-blue-700 text-white border-b-4 border-amber-500">
        <div className="max-w-6xl mx-auto px-4 py-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/natif-logo.svg" alt="NATIF" className="h-14 w-auto bg-white rounded-lg px-3 py-2" />
            <div>
              <p className="text-amber-200 text-xs font-medium uppercase tracking-wide">Bộ Khoa học và Công nghệ</p>
              <h1 className="text-xl sm:text-2xl font-bold leading-tight">QUỸ ĐỔI MỚI CÔNG NGHỆ QUỐC GIA</h1>
              <p className="text-blue-100 text-sm">National Technology Innovation Foundation (NATIF)</p>
            </div>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="bg-gradient-to-b from-blue-50 to-white py-14">
        <div className="max-w-3xl mx-auto px-4 text-center">
          <span className="inline-block px-4 py-1.5 bg-amber-100 text-amber-800 rounded-full text-sm font-semibold mb-5">
            🗓 Thời gian khảo sát: 15/6 – 30/6/2026
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold text-blue-900 mb-4 leading-snug">
            Khảo sát nhu cầu tài trợ, hỗ trợ năm 2027
          </h2>
          <p className="text-lg text-gray-600 leading-relaxed mb-8">
            Quỹ Đổi mới công nghệ quốc gia mời Quý doanh nghiệp, tổ chức đăng ký nhu cầu tài trợ, hỗ trợ
            để phục vụ xây dựng kế hoạch năm 2027.
          </p>
          <Link href="/survey" className="inline-block px-8 py-4 bg-blue-700 text-white rounded-lg font-bold text-lg hover:bg-blue-800 shadow-lg transition">
            📝 Bắt đầu khai báo khảo sát
          </Link>
          <p className="mt-4 text-sm text-gray-500">Doanh nghiệp có thể khai nhiều lần — mỗi lần ứng với 01 hình thức hỗ trợ.</p>
        </div>
      </section>

      {/* 3 Programs */}
      <section className="py-14 bg-blue-50/60 border-t border-blue-100">
        <div className="max-w-6xl mx-auto px-4">
          <h3 className="text-2xl font-bold text-blue-900 mb-2 text-center">Ba chương trình đề xuất nhiệm vụ</h3>
          <p className="text-center text-gray-500 mb-10 text-sm">Căn cứ NĐ 77/2026/NĐ-CP, NĐ 265/2025/NĐ-CP, NĐ 268/2025/NĐ-CP</p>
          <div className="grid md:grid-cols-3 gap-6">
            {PROGRAMS.map((p) => (
              <div key={p.no} className={`bg-white rounded-2xl shadow-sm hover:shadow-lg transition p-6 border-t-4 ${p.ring} flex flex-col`}>
                <div className="text-3xl mb-3">{p.icon}</div>
                <span className={`self-start text-xs font-semibold px-2 py-0.5 rounded ${p.chip} mb-2`}>{p.legal}</span>
                <h4 className="text-lg font-bold text-blue-900 mb-2">{p.title}</h4>
                <p className="text-gray-600 text-sm leading-relaxed flex-1">{p.desc}</p>
                <Link href="/survey" className={`mt-5 inline-flex items-center justify-center px-4 py-2.5 rounded-lg text-white font-semibold text-sm bg-gradient-to-r ${p.accent} hover:opacity-90`}>
                  Đề xuất nhiệm vụ →
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Contact (compact) */}
      <section className="py-12 bg-blue-900 text-white">
        <div className="max-w-5xl mx-auto px-4 grid md:grid-cols-3 gap-8 text-center text-sm">
          <div>
            <div className="text-2xl mb-2">📍</div>
            <p className="text-blue-200">Tầng 5, Tòa nhà Cục Đổi mới sáng tạo,<br />113 Trần Duy Hưng, P. Yên Hòa, Hà Nội</p>
          </div>
          <div>
            <div className="text-2xl mb-2">📞</div>
            <p className="text-blue-200">Chuyên viên Đặng Thị Xuân Yến<br />0974.694.385</p>
          </div>
          <div>
            <div className="text-2xl mb-2">✉️</div>
            <p className="text-blue-200">contact@natif.vn</p>
          </div>
        </div>
      </section>

      <footer className="bg-gray-900 text-gray-400 py-5 text-center text-xs">
        <p>© 2026 Quỹ Đổi mới công nghệ quốc gia (NATIF) — Bộ Khoa học và Công nghệ</p>
      </footer>
    </main>
  );
}
