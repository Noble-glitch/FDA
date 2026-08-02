'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useAuthStore } from '@/lib/store';

// ══════════════════════════════════════════════
// NAVBAR
// ══════════════════════════════════════════════
export function Navbar() {
  const { user, logout, isLoggedIn } = useAuthStore();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [hasMounted, setHasMounted] = useState(false);

  useEffect(() => {
    setHasMounted(true);
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
      scrolled ? 'bg-brand-dark/95 backdrop-blur-xl border-b border-white/5 shadow-xl' : 'bg-transparent'
    }`}>
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-3 group">
          <Image src="/logo.png" alt="FirstLine Digital Academy Logo" width={36} height={36} className="object-contain" />
          <span className="font-display font-bold text-lg text-white group-hover:text-brand-gold transition-colors">
            FIRSTLINE DIGITAL ACADEMY
          </span>
        </Link>

        {/* Desktop nav */}
        <div className="hidden md:flex items-center gap-6">
          <Link href="/courses" className="text-white/70 hover:text-white text-sm font-medium transition-colors">Courses</Link>
          <Link href="/#about" className="text-white/70 hover:text-white text-sm font-medium transition-colors">About</Link>
          <Link href="/#pricing" className="text-white/70 hover:text-white text-sm font-medium transition-colors">Pricing</Link>

          {hasMounted ? (
            isLoggedIn() ? (
              <div className="flex items-center gap-3">
                <Link href={user?.role === 'admin' ? '/admin' : '/dashboard'}
                  className="btn-gold text-sm py-2 px-4">
                  Dashboard
                </Link>
                <button onClick={logout}
                  className="text-white/50 hover:text-white/80 text-sm transition-colors">
                  Sign Out
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <Link href="/login" className="btn-ghost text-sm py-2">Sign In</Link>
                <Link href="/register" className="btn-gold text-sm py-2 px-5">Enrol Now</Link>
              </div>
            )
          ) : (
            <div className="h-10" />
          )}
        </div>

        {/* Mobile hamburger */}
        <button onClick={() => setMenuOpen(!menuOpen)}
          className="md:hidden p-2 text-white/70 hover:text-white">
          <div className={`w-5 h-0.5 bg-current transition-all ${menuOpen ? 'rotate-45 translate-y-1.5' : ''}`} />
          <div className={`w-5 h-0.5 bg-current my-1 transition-all ${menuOpen ? 'opacity-0' : ''}`} />
          <div className={`w-5 h-0.5 bg-current transition-all ${menuOpen ? '-rotate-45 -translate-y-1.5' : ''}`} />
        </button>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="md:hidden bg-brand-dark-2 border-t border-white/5 px-6 py-4 flex flex-col gap-4">
          <Link href="/#courses" onClick={() => setMenuOpen(false)} className="text-white/70 hover:text-white">Courses</Link>
          <Link href="/#about" onClick={() => setMenuOpen(false)} className="text-white/70 hover:text-white">About</Link>
          {hasMounted ? (
            isLoggedIn() ? (
              <>
                <Link href={user?.role === 'admin' ? '/admin' : '/dashboard'} className="btn-gold text-sm text-center">Dashboard</Link>
                <button onClick={logout} className="text-white/50 hover:text-white/80 text-sm text-left">Sign Out</button>
              </>
            ) : (
              <>
                <Link href="/login" className="btn-ghost text-sm">Sign In</Link>
                <Link href="/register" className="btn-gold text-sm text-center">Enrol Now</Link>
              </>
            )
          ) : null}
        </div>
      )}
    </nav>
  );
}

// ══════════════════════════════════════════════
// FOOTER
// ══════════════════════════════════════════════
export function Footer() {
  return (
    <footer className="bg-brand-dark-2 border-t border-white/5 mt-20">
      <div className="max-w-7xl mx-auto px-6 py-16 grid grid-cols-1 md:grid-cols-4 gap-10">
        <div className="md:col-span-2">
          <div className="flex items-center gap-3 mb-4">
            <Image src="/logo.png" alt="FirstLine Digital Academy Logo" width={36} height={36} className="object-contain" />
            <span className="font-display font-bold text-lg text-white">FirstLine Digital Academy</span>
          </div>
          <p className="text-white/50 text-sm leading-relaxed max-w-xs">
            Empowering the next generation of digital professionals through live, expert-led training in Africa's most in-demand skills.
          </p>
          <div className="flex gap-4 mt-6">
            {['Twitter', 'Instagram', 'LinkedIn', 'WhatsApp'].map(s => (
              <a key={s} href="#" className="text-white/30 hover:text-brand-gold text-xs transition-colors">{s}</a>
            ))}
          </div>
        </div>

        <div>
          <h4 className="font-display font-semibold text-white text-sm mb-4">Courses</h4>
          <ul className="space-y-2">
            {['Data Analytics','AI Automation','Web Development & Design','Graphic Design','Content Strategy'].map(c => (
              <li key={c}><a href="#courses" className="text-white/50 hover:text-white/80 text-sm transition-colors">{c}</a></li>
            ))}
          </ul>
        </div>

        <div>
          <h4 className="font-display font-semibold text-white text-sm mb-4">Company</h4>
          <ul className="space-y-2">
            {[['About','/#about'],['Contact','mailto:hello@elementconcept.com'],['Verify Certificate','/verify'],['Privacy Policy','#'],['Terms',  '#']].map(([l,h]) => (
              <li key={l}><a href={h} className="text-white/50 hover:text-white/80 text-sm transition-colors">{l}</a></li>
            ))}
          </ul>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 pb-8 flex flex-col md:flex-row justify-between items-center gap-4 border-t border-white/5 pt-6">
        <p className="text-white/30 text-xs">© 2024 FirstLine Digital Academy. All rights reserved.</p>
        <p className="text-white/30 text-xs">hello@firstlinedigital.com | firstlinedigitalacademy.com</p>
      </div>
    </footer>
  );
}

// ══════════════════════════════════════════════
// COURSE CARD
// ══════════════════════════════════════════════
export function CourseCard({ course, onEnrol, compact = false }) {
  const colorMap = {
    '#2563EB': 'from-blue-600/20 to-blue-900/10 border-blue-500/20',
    '#7C3AED': 'from-purple-600/20 to-purple-900/10 border-purple-500/20',
    '#059669': 'from-emerald-600/20 to-emerald-900/10 border-emerald-500/20',
    '#DC2626': 'from-red-600/20 to-red-900/10 border-red-500/20',
    '#D97706': 'from-amber-600/20 to-amber-900/10 border-amber-500/20',
  };
  const gradient = colorMap[course.color] || 'from-white/5 to-white/2 border-white/10';

  return (
    <div className={`relative rounded-2xl border bg-gradient-to-br ${gradient} card-hover overflow-hidden group transition-all duration-300 hover:border-brand-gold/50`}>
      {/* Top accent line */}
      <div className="h-1 w-full" style={{ background: course.color }} />

      <div className="p-6 flex flex-col h-full">
        {/* Icon & title */}
        <div className="flex items-start justify-between mb-4">
          <div>
            <div className="text-4xl mb-2 group-hover:scale-110 transition-transform duration-300">{course.icon}</div>
            <Link href={`/courses/${course.slug}`} className="group/title">
              <h3 className="font-display font-bold text-white text-lg leading-tight hover:text-brand-gold transition-colors cursor-pointer">
                {course.title}
              </h3>
            </Link>
          </div>
          <div className="text-right">
            <div className="font-display font-bold text-brand-gold text-xl">
              ₦{course.price?.toLocaleString()}
            </div>
            <div className="text-white/40 text-xs mt-0.5">{course.duration}</div>
          </div>
        </div>

        <p className="text-white/60 text-sm leading-relaxed mb-4 flex-grow">{course.shortDesc}</p>

        {/* Highlights */}
        {!compact && course.highlights?.length > 0 && (
          <ul className="space-y-1.5 mb-5">
            {course.highlights.slice(0, 4).map((h, i) => (
              <li key={i} className="flex items-center gap-2 text-sm text-white/70">
                <span className="text-brand-gold text-xs">✦</span>
                {h}
              </li>
            ))}
            {course.highlights.length > 4 && (
              <li className="text-xs text-white/40">+ {course.highlights.length - 4} more topics</li>
            )}
          </ul>
        )}

        <button
          onClick={() => onEnrol && onEnrol(course)}
          className="w-full py-3 px-4 rounded-xl font-display font-bold text-base transition-all duration-200 hover:scale-105 active:scale-95 shadow-lg hover:shadow-xl"
          style={{
            background: course.color,
            color: '#fff',
          }}
        >
          Enrol Now → ₦{course.price?.toLocaleString()}
        </button>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════
// LOADING SPINNER
// ══════════════════════════════════════════════
export function Spinner({ size = 'md', color = 'gold' }) {
  const sizes = { sm: 'w-4 h-4', md: 'w-8 h-8', lg: 'w-12 h-12' };
  const colors = { gold: 'border-brand-gold', white: 'border-white' };
  return (
    <div className={`${sizes[size]} border-2 ${colors[color]} border-t-transparent rounded-full animate-spin`} />
  );
}

// ══════════════════════════════════════════════
// STAT CARD
// ══════════════════════════════════════════════
export function StatCard({ label, value, icon, color = '#c9a227', sub }) {
  return (
    <div className="bg-glass rounded-2xl p-5 border border-white/5 relative overflow-hidden">
      <div className="absolute top-4 right-4 text-2xl opacity-20">{icon}</div>
      <div className="font-display font-bold text-3xl mb-1" style={{ color }}>{value}</div>
      <div className="text-white/60 text-sm font-medium">{label}</div>
      {sub && <div className="text-white/30 text-xs mt-1">{sub}</div>}
    </div>
  );
}

// ══════════════════════════════════════════════
// PROGRESS BAR
// ══════════════════════════════════════════════
export function ProgressBar({ value, color = '#c9a227', label, showLabel = true }) {
  return (
    <div className="w-full">
      {showLabel && (
        <div className="flex justify-between mb-1.5 text-xs text-white/50">
          <span>{label}</span>
          <span style={{ color }}>{value}%</span>
        </div>
      )}
      <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-700"
          style={{ width: `${Math.min(value, 100)}%`, background: color }}
        />
      </div>
    </div>
  );
}
