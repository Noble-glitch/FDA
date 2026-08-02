'use client';
import { useEffect, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Navbar, Footer, Spinner } from '@/components/shared';
import { authAPI } from '@/lib/api';

export default function VerifyEmailPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get('token');
  const [status, setStatus] = useState('loading');
  const [message, setMessage] = useState('Verifying your email, please wait...');

  useEffect(() => {
    if (!token) {
      setStatus('error');
      setMessage('Verification token is missing.');
      return;
    }

    authAPI.verifyEmail(token)
      .then(({ data }) => {
        setStatus('success');
        setMessage(data.message || 'Your email is verified. Redirecting to login...');
        setTimeout(() => router.push('/login'), 2800);
      })
      .catch(err => {
        setStatus('error');
        setMessage(err.response?.data?.error || 'Email verification failed.');
      });
  }, [token, router]);

  return (
    <div className="min-h-screen grain bg-brand-dark">
      <Navbar />
      <div className="pt-24 pb-16 px-6">
        <div className="max-w-2xl mx-auto bg-glass rounded-3xl border border-white/10 p-10 text-center">
          <div className="mb-6">
            <h1 className="font-display font-bold text-3xl text-white mb-3">Email Verification</h1>
            <p className="text-white/60 text-sm">We are verifying your account now.</p>
          </div>

          {status === 'loading' && (
            <div className="flex flex-col items-center gap-6">
              <Spinner size="lg" />
              <p className="text-white/70">{message}</p>
            </div>
          )}

          {status === 'success' && (
            <div className="space-y-4">
              <div className="text-6xl">✅</div>
              <p className="text-white/80 text-lg">{message}</p>
              <button onClick={() => router.push('/login')} className="btn-gold py-3 px-6 rounded-xl">
                Go to Login
              </button>
            </div>
          )}

          {status === 'error' && (
            <div className="space-y-4">
              <div className="text-6xl">⚠️</div>
              <p className="text-white/80 text-lg">{message}</p>
              <div className="flex flex-col sm:flex-row justify-center gap-3">
                <button onClick={() => router.push('/register')} className="btn-outline-gold py-3 px-6 rounded-xl">
                  Back to Register
                </button>
                <button onClick={() => router.push('/login')} className="btn-gold py-3 px-6 rounded-xl">
                  Go to Login
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
      <Footer />
    </div>
  );
}
