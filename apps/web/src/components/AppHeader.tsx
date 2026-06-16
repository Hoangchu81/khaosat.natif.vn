import Link from 'next/link';
import { NATIF_INFO } from '@/lib/organization';

export function AppHeader() {
  return (
    <header className="bg-white border-b border-gray-200 sticky top-0 z-40">
      <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-3 hover:opacity-80 transition">
          <img src={NATIF_INFO.logo} alt={NATIF_INFO.name} className="h-10 w-auto" />
          <div className="hidden sm:block">
            <p className="font-bold text-blue-800 text-sm">{NATIF_INFO.shortName}</p>
            <p className="text-xs text-gray-500">Khảo sát nhu cầu 2027</p>
          </div>
        </Link>

        <nav className="flex items-center gap-4 text-sm">
          <a href={NATIF_INFO.website} target="_blank" rel="noopener noreferrer" className="text-gray-600 hover:text-gray-900">
            Website
          </a>
          <a href={`mailto:${NATIF_INFO.email}`} className="text-gray-600 hover:text-gray-900">
            Liên hệ
          </a>
        </nav>
      </div>
    </header>
  );
}
