import { Suspense } from 'react';
import AdminContent from './admin-content';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default function AdminPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Đang tải...</div>}>
      <AdminContent />
    </Suspense>
  );
}
