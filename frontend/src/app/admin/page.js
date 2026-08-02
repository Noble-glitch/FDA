'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { useAuthStore } from '@/lib/store';
import { adminAPI, sessionsAPI, recordingsAPI, coursesAPI, announcementsAPI, certsAPI } from '@/lib/api';
import { Spinner, StatCard, ProgressBar } from '@/components/shared';
import { format } from 'date-fns';

function AdminLayout({ children, activePage = 'dashboard' }) {
  const { user, logout } = useAuthStore();
  const navItems = [
    { id:'dashboard',    icon:'📊', label:'Dashboard',      href:'/admin' },
    { id:'admins',       icon:'🔑', label:'Admin Users',    href:'/admin/admins' },
    { id:'students',     icon:'👥', label:'Students',        href:'/admin/students' },
    { id:'sessions',     icon:'📅', label:'Live Sessions',   href:'/admin/sessions' },
    { id:'recordings',   icon:'🎬', label:'Recordings',      href:'/admin/recordings' },
    { id:'courses',      icon:'📚', label:'Courses',          href:'/admin/courses' },
    { id:'certificates', icon:'🏆', label:'Certificates',    href:'/admin/certificates' },
    { id:'announcements',icon:'📢', label:'Announcements',   href:'/admin/announcements' },
    { id:'testimonials',icon:'🌟', label:'Testimonials',    href:'/admin/testimonials' },
    { id:'payments',     icon:'💳', label:'Payments',         href:'/admin/payments' },
  ];

  return (
    <div className="h-screen flex grain overflow-hidden" style={{ background:'#0a0a14' }}>
      <aside className="w-60 flex-shrink-0 hidden lg:flex lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto flex-col"
        style={{ background:'#0d0a1a', borderRight:'1px solid rgba(255,255,255,0.05)' }}>
        <div className="p-5 border-b border-white/5">
          <Link href="/" className="flex items-center gap-2.5">
            <Image src="/logo.png" alt="FirstLine Digital Academy" width={28} height={28} className="object-contain" />
            <span className="font-display font-bold text-white text-sm">FIRSTLINE DIGITAL ACADEMY</span>
          </Link>
          <div className="mt-2 badge bg-red-500/10 text-red-400 border border-red-500/20 text-xs">Admin Panel</div>
        </div>

        <nav className="flex-1 p-3 overflow-y-auto">
          {navItems.map(item => (
            <Link key={item.id} href={item.href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl mb-0.5 text-sm font-medium transition-all
                ${activePage === item.id
                  ? 'bg-brand-gold/10 text-brand-gold border border-brand-gold/20'
                  : 'text-white/60 hover:text-white hover:bg-white/5'}`}>
              <span>{item.icon}</span>{item.label}
            </Link>
          ))}
        </nav>

        <div className="p-4 border-t border-white/5">
          <div className="text-xs text-white/40 mb-1 truncate">{user?.name}</div>
          <button onClick={logout} className="text-xs text-white/30 hover:text-white/60 transition-colors">Sign Out</button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="h-14 flex items-center px-6 border-b border-white/5 bg-brand-dark/50">
          <h1 className="font-display font-bold text-white text-base">
            {navItems.find(n => n.id === activePage)?.label || 'Admin'}
          </h1>
          <div className="ml-auto flex items-center gap-3">
            <Link href="/" className="text-xs text-white/40 hover:text-white/70 transition-colors">← View Site</Link>
            <Link href="/dashboard" className="text-xs text-white/40 hover:text-white/70 transition-colors">Student View</Link>
          </div>
        </header>
        <main className="flex-1 overflow-y-auto p-6 lg:p-8 max-w-7xl mx-auto w-full">
          {children}
        </main>
      </div>
    </div>
  );
}

export default function AdminDashboardPage() {
  const { user, isLoggedIn, isHydrated } = useAuthStore();
  const router = useRouter();
  const [stats, setStats]           = useState(null);
  const [recentPayments, setPayments] = useState([]);
  const [recentStudents, setStudents] = useState([]);
  const [loading, setLoading]       = useState(true);
  const [verifyingEmails, setVerifyingEmails] = useState(false);

  useEffect(() => {
    if (!isHydrated) return;
    if (!isLoggedIn()) { router.replace('/admin/login'); return; }
    if (user?.role !== 'admin') { router.replace('/dashboard'); return; }

    adminAPI.stats().then(({ data }) => {
      setStats(data.stats);
      setPayments(data.recentPayments || []);
      setStudents(data.recentStudents || []);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [isHydrated]);

  async function handleVerifyAllEmails() {
    setVerifyingEmails(true);
    try {
      const { data } = await adminAPI.verifyStudentEmails({});
      toast.success(data.message || 'Student emails verified');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to verify student emails');
    } finally {
      setVerifyingEmails(false);
    }
  }

  if (!isHydrated || loading) {
    return <div className="min-h-screen flex items-center justify-center" style={{ background:'#0a0a14' }}>
      <Spinner size="lg" />
    </div>;
  }

  return (
    <AdminLayout activePage="dashboard">
      <div className="mb-8">
        <h1 className="font-display font-bold text-3xl text-white">
          Welcome back, <span className="text-gradient-gold">{user?.name?.split(' ')[0]}</span>
        </h1>
        <p className="text-white/50 mt-1">Here&apos;s what&apos;s happening at FirstLine Digital Academy today.</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-4 mb-8">
        <StatCard label="Total Students" value={stats?.totalStudents || 0} icon="👥" />
        <StatCard label="Admins" value={stats?.totalAdmins || 0} icon="🔑" color="#8b5cf6" />
        <StatCard label="Active Courses" value={stats?.totalCourses || 0} icon="📚" color="#3b82f6" />
        <StatCard label="Total Revenue" value={`₦${((stats?.totalRevenue || 0)/1000).toFixed(0)}k`} icon="💰" color="#22c55e" />
        <StatCard label="Total Sessions" value={stats?.totalSessions || 0} icon="📅" color="#d0006f" />
        <StatCard label="Certificates Issued" value={stats?.totalCertificates || 0} icon="🏆" color="#f59e0b" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent payments */}
        <div className="bg-glass rounded-2xl border border-white/5 p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-display font-bold text-white">Recent Payments</h2>
            <Link href="/admin/payments" className="text-xs text-brand-gold hover:text-brand-gold-light transition-colors">View all →</Link>
          </div>
          <div className="space-y-3">
            {recentPayments.length === 0 ? (
              <p className="text-white/30 text-sm text-center py-4">No payments yet</p>
            ) : recentPayments.map(p => (
              <div key={p._id} className="flex items-center justify-between p-3 bg-white/3 rounded-xl">
                <div>
                  <div className="font-semibold text-white text-sm">{p.name || p.student?.name}</div>
                  <div className="text-white/40 text-xs">{p.courses?.map(c=>c.title).join(', ')}</div>
                </div>
                <div className="text-right">
                  <div className="font-display font-bold text-brand-gold text-sm">₦{p.amount?.toLocaleString()}</div>
                  <div className="text-white/30 text-xs">{p.createdAt ? format(new Date(p.createdAt),'d MMM') : ''}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent students */}
        <div className="bg-glass rounded-2xl border border-white/5 p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-display font-bold text-white">Recent Students</h2>
            <Link href="/admin/students" className="text-xs text-brand-gold hover:text-brand-gold-light transition-colors">View all →</Link>
          </div>
          <div className="space-y-3">
            {recentStudents.length === 0 ? (
              <p className="text-white/30 text-sm text-center py-4">No students yet</p>
            ) : recentStudents.map(s => (
              <div key={s._id} className="flex items-center gap-3 p-3 bg-white/3 rounded-xl">
                <div className="w-8 h-8 rounded-full bg-brand-gold/20 flex items-center justify-center font-display font-bold text-brand-gold text-xs flex-shrink-0">
                  {s.name?.[0]?.toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-white text-sm truncate">{s.name}</div>
                  <div className="text-white/40 text-xs truncate">{s.email}</div>
                </div>
                <div className="text-right flex-shrink-0">
                  <div className="text-xs text-white/30">{s.enrolledCourses?.length || 0} course{s.enrolledCourses?.length !== 1 ? 's' : ''}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Quick actions */}
      <div className="mt-6 grid grid-cols-2 md:grid-cols-6 gap-3">
        {[
          { icon:'📅', label:'Schedule Session', href:'/admin/sessions', color:'#3b82f6' },
          { icon:'🎬', label:'Upload Recording', href:'/admin/recordings', color:'#d0006f' },
          { icon:'🏆', label:'Issue Certificate', href:'/admin/certificates', color:'#f59e0b' },
          { icon:'📢', label:'Post Announcement', href:'/admin/announcements', color:'#c9a227' },
          { icon:'🌟', label:'Review Testimonials', href:'/admin/testimonials', color:'#f59e0b' },
          { icon:'👥', label:'Manage Students', href:'/admin/students', color:'#22c55e' },
        ].map((a, i) => (
          <Link key={i} href={a.href}
            className="p-4 bg-glass rounded-xl border border-white/5 hover:border-white/10 hover:bg-white/5 transition-all text-center group">
            <div className="text-2xl mb-2 group-hover:scale-110 transition-transform">{a.icon}</div>
            <div className="text-xs font-semibold text-white/70 group-hover:text-white transition-colors">{a.label}</div>
          </Link>
        ))}
      </div>

      <div className="mt-4 flex justify-end">
        <button
          onClick={handleVerifyAllEmails}
          disabled={verifyingEmails}
          className="px-4 py-2 rounded-xl border border-green-500/20 bg-green-500/10 text-green-400 text-sm font-semibold hover:bg-green-500/20 transition-all disabled:opacity-60"
        >
          {verifyingEmails ? 'Verifying emails…' : 'Verify all student emails'}
        </button>
      </div>
    </AdminLayout>
  );
}

export { AdminLayout };
