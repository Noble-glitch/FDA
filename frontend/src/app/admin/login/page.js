'use client';
import { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { useAuthStore } from '@/lib/store';
import { Spinner } from '@/components/shared';

export default function AdminLoginPage() {
  const router = useRouter();
  const { login, isLoggedIn, user } = useAuthStore();
  const [form, setForm]   = useState({ email:'', password:'' });
  const [loading, setLoading] = useState(false);
  const [showPw, setShowPw]   = useState(false);

  useEffect(() => {
    if (isLoggedIn()) {
      router.replace(user?.role === 'admin' ? '/admin' : '/dashboard');
    }
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    const result = await login(form.email, form.password, 'admin');
    if (result.success) {
      toast.success(`Welcome back, ${result.user.name.split(' ')[0]}!`);
      router.push(result.user.role === 'admin' ? '/admin' : '/dashboard');
    } else {
      toast.error(result.error);
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex grain" style={{ background: 'radial-gradient(circle at 20% 20%, rgba(59,130,246,0.18), transparent 32%), radial-gradient(circle at 80% 15%, rgba(99,102,241,0.12), transparent 28%), #05080f' }}>
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          <div className="bg-glass rounded-3xl border border-white/10 p-10 shadow-2xl shadow-black/10">
            <div className="mb-8 text-center">
              <div className="inline-flex items-center justify-center w-14 h-14 rounded-3xl bg-blue-500/15 text-blue-300 mb-4">
                <span className="text-2xl">🔐</span>
              </div>
              <h1 className="font-display font-bold text-3xl text-white mb-2">Admin Sign In</h1>
              <p className="text-white/50 text-sm">Secure access for administrators and platform managers.</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="text-xs text-white/50 mb-2 block font-medium">Email Address</label>
                <input type="email" className="input-dark" placeholder="admin@example.com" required
                  value={form.email}
                  onChange={e => setForm(p => ({ ...p, email: e.target.value }))} />
              </div>
              <div>
                <label className="text-xs text-white/50 mb-2 block font-medium">Password</label>
                <div className="relative">
                  <input type={showPw ? 'text' : 'password'} className="input-dark pr-12" placeholder="Your password" required
                    value={form.password}
                    onChange={e => setForm(p => ({ ...p, password: e.target.value }))} />
                  <button type="button" onClick={() => setShowPw(!showPw)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/70 text-sm">
                    {showPw ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>

              <button type="submit" disabled={loading}
                className="w-full py-3.5 rounded-2xl text-base flex items-center justify-center gap-2 bg-blue-500/10 border border-blue-500/20 text-blue-300 hover:bg-blue-500/20 transition-all disabled:opacity-50">
                {loading ? <><Spinner size="sm" color="blue" /> Signing in...</> : 'Sign In →'}
              </button>
            </form>

            <div className="mt-6 pt-6 border-t border-white/10 text-center">
              <p className="text-white/40 text-sm">
                Need the student portal?{' '}
                <Link href="/login" className="text-blue-300 hover:text-white font-semibold">
                  Student Login →
                </Link>
              </p>
            </div>
          </div>

          <div className="mt-4 text-center">
            <p className="text-white/20 text-xs">
              Admin access is restricted. Contact support if you need help logging in.
            </p>
          </div>
        </div>
      </div>

      <div className="hidden lg:flex lg:w-1/2 flex-col justify-between p-12 relative overflow-hidden">
        <div className="absolute inset-0 opacity-5"
          style={{ backgroundImage:'radial-gradient(circle, #60a5fa 1px, transparent 1px)', backgroundSize:'40px 40px' }} />
        <div className="absolute bottom-0 right-0 w-96 h-96 rounded-full blur-3xl opacity-20"
          style={{ background:'radial-gradient(circle, rgba(59,130,246,0.45), transparent)' }} />

        <div className="relative z-10">
          <div className="text-6xl mb-6">🛡️</div>
          <h2 className="font-display font-bold text-4xl text-white mb-4">Admin Portal</h2>
          <p className="text-white/50 text-lg mb-8">Sign in to manage students, sessions, courses, announcements, and payments.</p>
          <div className="space-y-3">
            {['Manage live sessions','Approve or review students','Upload recordings','Monitor payments and announcements'].map((f, i) => (
              <div key={i} className="flex items-center gap-3 text-white/70">
                <span className="text-blue-300">✦</span>
                <span className="text-sm">{f}</span>
              </div>
            ))}
          </div>
        </div>

        <p className="text-white/20 text-xs">FirstLine Digital Academy</p>
      </div>
    </div>
  );
}
