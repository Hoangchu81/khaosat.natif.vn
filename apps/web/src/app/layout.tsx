import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Khảo sát Nhu cầu NATIF 2027',
  description: 'Khảo sát nhu cầu tài trợ, hỗ trợ năm 2027 — Quỹ Đổi mới công nghệ quốc gia (NATIF), Bộ Khoa học và Công nghệ',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}
