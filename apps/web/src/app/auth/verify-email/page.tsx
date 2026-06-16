import { Suspense } from 'react';
import VerifyEmailContent from './verify-email-content';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Đang xác thực...</div>}>
      <VerifyEmailContent />
    </Suspense>
  );
}
