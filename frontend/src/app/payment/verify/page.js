'use client';
import { useEffect, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { paymentsAPI } from '@/lib/api';
import { Spinner } from '@/components/shared';

export default function PaymentVerifyPage() {
  const params   = useSearchParams();
  const router   = useRouter();
  const ref      = params.get('reference') || params.get('trxref');
  const [status, setStatus] = useState('verifying'); // verifying | success | failed
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!ref) { setStatus('failed'); setMessage('No payment reference found.'); return; }
    paymentsAPI.verify(ref)
      .then(() => { setStatus('success'); setTimeout(() => router.push('/login'), 4000); })
      .catch(err => { setStatus('failed'); setMessage(err.response?.data?.error || 'Verification failed'); });
  }, [ref]);

  return (
    <div className="min-h-screen flex items-center justify-center grain"
      style={{ background:'radial-gradient(ellipse at 50% 50%, #1a0533 0%, #0a0a14 70%)' }}>
      <div className="bg-glass rounded-2xl border border-white/5 p-12 max-w-md w-full text-center mx-4">
        {status === 'verifying' && (
          <>
            <div className="flex justify-center mb-6"><Spinner size="lg" /></div>
            <h2 className="font-display font-bold text-2xl text-white mb-2">Verifying Payment</h2>
            <p className="text-white/50">Please wait while we confirm your payment and activate your account...</p>
          </>
        )}
        {status === 'success' && (
          <>
            <div className="text-6xl mb-6">🎉</div>
            <h2 className="font-display font-bold text-2xl text-white mb-2">Payment Confirmed!</h2>
            <p className="text-white/60 mb-4">Your payment is confirmed. Check your email for a login link and access details.</p>
            <p className="text-brand-gold/70 text-sm">Redirecting to login in 4 seconds...</p>
            <Link href="/login" className="btn-gold mt-6 inline-block py-3 px-8 rounded-xl">Go to Login →</Link>
          </>
        )}
        {status === 'failed' && (
          <>
            <div className="text-6xl mb-6">❌</div>
            <h2 className="font-display font-bold text-2xl text-white mb-2">Verification Failed</h2>
            <p className="text-white/60 mb-6">{message || 'Something went wrong. Contact support if payment was deducted.'}</p>
            <div className="flex gap-3 justify-center">
              <Link href="/" className="btn-outline-gold py-3 px-6 rounded-xl text-sm">Back to Home</Link>
              <a href="mailto:hello@elementconcept.com" className="btn-gold py-3 px-6 rounded-xl text-sm">Contact Support</a>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
