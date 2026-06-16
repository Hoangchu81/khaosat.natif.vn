'use client';

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/lib/api';

export default function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token') ?? '';
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!token) {
      setStatus('error');
      setMessage('Liên kết xác thực không hợp lệ.');
      return;
    }
    api.auth.verifyEmail(token)
      .then((res) => { setStatus('success'); setMessage(res.message); })
      .catch((e: Error) => { setStatus('error'); setMessage(e.message); });
  }, [token]);

  return (
    <div className="min-h-screen bg-blue-50 flex items-center justify-center px-4">
      <div className="w-full max-w-md bg-white rounded-xl shadow-lg p-8 text-center">
        {status === 'loading' && (
          <>
            <div className="text-4xl mb-4">⏳</div>
            <p className="text-gray-600">Đang xác thực email…</p>
          </>
        )}
        {status === 'success' && (
          <>
            <div className="text-5xl mb-4">✅</div>
            <h2 className="text-xl font-bold text-green-700 mb-2">Xác thực thành công!</h2>
            <p className="text-gray-600 text-sm">{message}</p>
            <Link
              href="/auth/login"
              className="inline-block mt-6 px-6 py-2.5 bg-blue-700 text-white rounded-lg font-semibold hover:bg-blue-800"
            >
              Đăng nhập ngay
            </Link>
          </>
        )}
        {status === 'error' && (
          <>
            <div className="text-5xl mb-4">❌</div>
            <h2 className="text-xl font-bold text-red-700 mb-2">Xác thực thất bại</h2>
            <p className="text-gray-600 text-sm">{message}</p>
            <div className="mt-6 space-y-3">
              <Link
                href="/auth/register"
                className="block text-blue-600 hover:underline text-sm"
              >
                Đăng ký tài khoản mới
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
