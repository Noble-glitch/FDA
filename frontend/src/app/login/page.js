'use client';
import { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { useAuthStore } from '@/lib/store';
import { Spinner } from '@/components/shared';

export default function LoginPage() {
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
    const result = await login(form.email, form.password, 'student');
    if (result.success) {
      toast.success(`Welcome back, ${result.user.name.split(' ')[0]}!`);
      router.push(result.user.role === 'admin' ? '/admin' : '/dashboard');
    } else {
      toast.error(result.error);
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex grain" style={{ background: 'radial-gradient(ellipse at 30% 50%, #1a0533 0%, #0a0a14 60%)' }}>
      {/* Left panel */}
      <div className="hidden lg:flex lg:w-1/2 flex-col justify-between p-12 relative overflow-hidden">
        <div className="absolute inset-0 opacity-5"
          style={{ backgroundImage:'radial-gradient(circle, #c9a227 1px, transparent 1px)', backgroundSize:'40px 40px' }} />
        <div className="absolute bottom-0 right-0 w-96 h-96 rounded-full blur-3xl opacity-20"
          style={{ background:'radial-gradient(circle, #7C3AED, transparent)' }} />

        <Link href="/" className="flex items-center gap-3">
          <Image src="/logo.png" alt="FirstLine Digital Academy" width={40} height={40} className="object-contain" />
          <span className="font-display font-bold text-white text-xl">FIRSTLINE DIGITAL ACADEMY</span>
        </Link>

        <div className="relative z-10">
          <div className="text-6xl mb-6">🎓</div>
          <h2 className="font-display font-bold text-4xl text-white mb-4">Your learning journey continues here.</h2>
          <p className="text-white/50 text-lg mb-8">Access your courses, recordings, attendance records, and certificates — all in one place.</p>
          <div className="space-y-3">
            {['Live Google Meet classes','Recorded session playback','Attendance tracking','Downloadable E-Certificates with QR verification'].map((f, i) => (
              <div key={i} className="flex items-center gap-3 text-white/70">
                <span className="text-brand-gold">✦</span>
                <span className="text-sm">{f}</span>
              </div>
            ))}
          </div>
        </div>

        <p className="text-white/20 text-xs">FirstLine Digital Academy</p>
      </div>

      {/* Right panel */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <Link href="/" className="flex items-center justify-center gap-3 mb-10 lg:hidden">
            <Image src="/logo.png" alt="FirstLine Digital Academy" width={36} height={36} className="object-contain" />
            <span className="font-display font-bold text-white text-lg">FIRSTLINE DIGITAL ACADEMY</span>
          </Link>

          <div className="bg-glass rounded-2xl border border-white/5 p-8">
            <div className="mb-8">
              <h1 className="font-display font-bold text-2xl text-white mb-2">Student Login</h1>
              <p className="text-white/50 text-sm">Enter your credentials to access your student dashboard, courses, attendance, and certificates.</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="text-xs text-white/50 mb-2 block font-medium">Email Address</label>
                <input type="email" className="input-dark" placeholder="you@email.com" required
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
                className="btn-gold w-full py-3.5 rounded-xl text-base flex items-center justify-center gap-2">
                {loading ? <><Spinner size="sm" color="purple" /> Signing in...</> : 'Sign In →'}
              </button>
            </form>

            <div className="mt-6 pt-6 border-t border-white/5 text-center space-y-3">
              <p className="text-white/40 text-sm">
                Don&apos;t have an account?{' '}
                <Link href="/register" className="text-brand-gold hover:text-brand-gold-light font-semibold">
                  Enrol in a course →
                </Link>
              </p>
              <p className="text-white/40 text-sm">
                Admin?{' '}
                <Link href="/admin/login" className="text-brand-gold hover:text-brand-gold-light font-semibold">
                  Sign in here →
                </Link>
              </p>
            </div>
          </div>

          <div className="mt-4 text-center">
            <p className="text-white/20 text-xs">
              Need help? Email{' '}
              <a href="mailto:hello@elementconcept.com" className="text-white/40 hover:text-white/70">
                hello@elementconcept.com
              </a>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
