import { NATIF_INFO } from '@/lib/organization';

export function Footer() {
  return (
    <footer className="bg-gray-900 text-gray-300 mt-12">
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Logo & Name */}
          <div>
            <div className="flex items-center gap-3 mb-2">
              <img src={NATIF_INFO.logo} alt={NATIF_INFO.name} className="h-12 w-auto" />
              <div>
                <p className="font-bold text-white text-sm">{NATIF_INFO.shortName}</p>
                <p className="text-xs text-gray-400">{NATIF_INFO.tagline}</p>
              </div>
            </div>
          </div>

          {/* Contact Info */}
          <div>
            <h3 className="font-semibold text-white text-sm mb-2">Liên hệ</h3>
            <ul className="space-y-1 text-xs">
              <li className="flex items-center gap-2">
                <span>📍</span>
                <span>{NATIF_INFO.address}</span>
              </li>
              <li className="flex items-center gap-2">
                <span>📞</span>
                <a href={`tel:${NATIF_INFO.phone}`} className="hover:text-white">
                  {NATIF_INFO.phone}
                </a>
              </li>
              <li className="flex items-center gap-2">
                <span>✉️</span>
                <a href={`mailto:${NATIF_INFO.email}`} className="hover:text-white">
                  {NATIF_INFO.email}
                </a>
              </li>
            </ul>
          </div>

          {/* Links */}
          <div>
            <h3 className="font-semibold text-white text-sm mb-2">Hỗ trợ</h3>
            <ul className="space-y-1 text-xs">
              <li><a href="#" className="hover:text-white">Hướng dẫn sử dụng</a></li>
              <li><a href="#" className="hover:text-white">Câu hỏi thường gặp</a></li>
              <li><a href="#" className="hover:text-white">Chính sách bảo mật</a></li>
              <li><a href="#" className="hover:text-white">Điều khoản sử dụng</a></li>
            </ul>
          </div>
        </div>

        <div className="border-t border-gray-700 mt-6 pt-6 text-xs text-gray-400 text-center">
          <p>© 2026 {NATIF_INFO.shortName}. Tất cả quyền được bảo lưu.</p>
        </div>
      </div>
    </footer>
  );
}
