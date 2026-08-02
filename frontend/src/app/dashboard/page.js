'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { useAuthStore } from '@/lib/store';
import { studentsAPI, sessionsAPI, announcementsAPI, certsAPI, testimonialsAPI } from '@/lib/api';
import { Spinner, ProgressBar, StatCard } from '@/components/shared';
import { format } from 'date-fns';

function DashboardLayout({ children, activePage = 'overview' }) {
  const { user, logout } = useAuthStore();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navItems = [
    { id:'overview',     icon:'🏠', label:'Overview',    href:'/dashboard' },
    { id:'courses',      icon:'📚', label:'My Courses',  href:'/dashboard/courses' },
    { id:'sessions',     icon:'📅', label:'Live Classes', href:'/dashboard/sessions' },
    { id:'recordings',   icon:'🎬', label:'Recordings',  href:'/dashboard/recordings' },
    { id:'attendance',   icon:'📋', label:'Attendance',  href:'/dashboard/attendance' },
    { id:'certificates', icon:'🏆', label:'Certificates',href:'/dashboard/certificates' },
  ];

  return (
    <div className="h-screen flex grain" style={{ background:'#0a0a14' }}>
      {/* Sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-40 w-64 transform transition-transform duration-300 lg:static lg:translate-x-0 lg:inset-auto lg:h-screen lg:overflow-y-auto
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}
        style={{ background:'#110d1e', borderRight:'1px solid rgba(255,255,255,0.05)' }}>

        {/* Logo */}
        <div className="flex items-center gap-3 px-4 py-4">
          <Link href="/" className="flex items-center gap-3">
            <Image src="/logo.png" alt="FirstLine Digital Academy" width={32} height={32} className="object-contain" />
            <span className="font-display font-bold text-white text-sm">FIRSTLINE DIGITAL ACADEMY</span>
          </Link>
        </div>

        {/* User */}
        <div className="p-4 mx-3 my-3 bg-white/3 rounded-xl border border-white/5">
          <div className="w-9 h-9 rounded-full bg-brand-gold/20 border border-brand-gold/30 flex items-center justify-center font-display font-bold text-brand-gold text-sm mb-2">
            {user?.name?.[0]?.toUpperCase()}
          </div>
          <div className="font-semibold text-white text-sm leading-tight">{user?.name}</div>
          <div className="text-white/40 text-xs truncate">{user?.email}</div>
          <div className="mt-1.5 inline-flex items-center gap-1 bg-brand-gold/10 border border-brand-gold/20 rounded-full px-2 py-0.5">
            <span className="w-1.5 h-1.5 rounded-full bg-brand-gold animate-pulse" />
            <span className="text-brand-gold text-xs font-semibold">Student</span>
          </div>
        </div>

        {/* Nav */}
        <nav className="px-3 pb-4">
          {navItems.map(item => (
            <Link key={item.id} href={item.href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl mb-1 text-sm font-medium transition-all
                ${activePage === item.id
                  ? 'bg-brand-gold/10 text-brand-gold border border-brand-gold/20'
                  : 'text-white/60 hover:text-white hover:bg-white/5'}`}>
              <span>{item.icon}</span>
              {item.label}
            </Link>
          ))}
          <button onClick={logout}
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-white/40 hover:text-white/70 hover:bg-white/5 w-full mt-4 transition-all">
            <span>🚪</span> Sign Out
          </button>
        </nav>
      </aside>

      {/* Overlay */}
      {sidebarOpen && <div className="fixed inset-0 z-30 bg-black/50 lg:hidden" onClick={() => setSidebarOpen(false)} />}

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Topbar */}
        <header className="h-14 flex items-center justify-between px-6 border-b border-white/5 bg-brand-dark/50">
          <button onClick={() => setSidebarOpen(true)} className="lg:hidden text-white/60 hover:text-white">☰</button>
          <div className="flex items-center gap-3 ml-auto">
            <Link href="/" className="text-xs text-white/40 hover:text-white/70 transition-colors">← Back to site</Link>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-y-auto p-6 lg:p-8 max-w-6xl mx-auto w-full">
          {children}
        </main>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { user, isLoggedIn, isHydrated } = useAuthStore();
  const router = useRouter();
  const [data, setData]               = useState(null);
  const [upcoming, setUpcoming]       = useState([]);
  const [announcements, setAnn]       = useState([]);
  const [myTestimonial, setMyTestimonial] = useState(null);
  const [testimonialDraft, setTestimonialDraft] = useState('');
  const [testimonySubmitting, setTestimonySubmitting] = useState(false);
  const [commentDrafts, setCommentDrafts] = useState({});
  const [commentingId, setCommentingId] = useState(null);
  const [reactingId, setReactingId] = useState(null);
  const [loading, setLoading]         = useState(true);

  useEffect(() => {
    if (!isHydrated) return;
    if (!isLoggedIn()) { router.replace('/login'); return; }
    if (user?.role === 'admin') { router.replace('/admin'); return; }

    Promise.all([
      studentsAPI.dashboard(),
      sessionsAPI.upcoming(),
      announcementsAPI.getAll(),
      testimonialsAPI.mine(),
    ]).then(([dRes, sRes, aRes, tRes]) => {
      setData(dRes.data);
      setUpcoming(sRes.data.sessions || []);
      setAnn(aRes.data.announcements || []);
      setMyTestimonial(tRes.data.testimonial || null);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [isHydrated]);

  function handleCommentChange(id, value) {
    setCommentDrafts(prev => ({ ...prev, [id]: value }));
  }

  async function submitComment(id) {
    if (!commentDrafts[id]) {
      toast.error('Type a comment first');
      return;
    }
    setCommentingId(id);
    try {
      const { data } = await announcementsAPI.comment(id, { message: commentDrafts[id] });
      setAnn(prev => prev.map(a => a._id === id ? data.announcement : a));
      setCommentDrafts(prev => ({ ...prev, [id]: '' }));
      toast.success('Comment added');
    } catch { toast.error('Failed to post comment'); }
    setCommentingId(null);
  }

  async function addReaction(id, type) {
    setReactingId(`${id}-${type}`);
    try {
      const { data } = await announcementsAPI.react(id, type);
      setAnn(prev => prev.map(a => a._id === id ? data.announcement : a));
    } catch { toast.error('Failed to react'); }
    setReactingId(null);
  }

  async function submitTestimonial(e) {
    e.preventDefault();
    if (!testimonialDraft.trim()) {
      toast.error('Please enter your testimonial');
      return;
    }
    setTestimonySubmitting(true);
    try {
      const { data } = await testimonialsAPI.submit({ message: testimonialDraft.trim() });
      setMyTestimonial(data.testimonial);
      setTestimonialDraft('');
      toast.success('Testimonial submitted for admin approval');
    } catch { toast.error('Unable to submit testimonial'); }
    setTestimonySubmitting(false);
  }

  if (!isHydrated || loading) {
    return <div className="min-h-screen flex items-center justify-center" style={{ background:'#0a0a14' }}>
      <Spinner size="lg" />
    </div>;
  }

  const enrolledCourses = user?.enrolledCourses || [];
  const progresses      = data?.progresses || [];
  const recentAttendance = data?.recentAttendance || [];
  const instructors     = data?.instructors || [];

  return (
    <DashboardLayout activePage="overview">
      {/* Header */}
      <div className="mb-8">
        <h1 className="font-display font-bold text-3xl text-white">
          Good day, <span className="text-gradient-gold">{user?.name?.split(' ')[0]}</span> 👋
        </h1>
        <p className="text-white/50 mt-1">Here's an overview of your learning progress.</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard label="Enrolled Courses" value={enrolledCourses.length} icon="📚" />
        <StatCard label="Completed" value={user?.completedCourses?.length || 0} icon="🏆" color="#22c55e" />
        <StatCard label="Sessions Attended" value={recentAttendance.filter(a => a.status==='present').length} icon="📋" color="#3b82f6" />
        <StatCard label="Certificates" value={user?.certificates?.length || 0} icon="🎓" color="#d0006f" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* My Courses Progress */}
        <div className="lg:col-span-2 bg-glass rounded-2xl border border-white/5 p-6">
          <h2 className="font-display font-bold text-white text-lg mb-5">My Courses</h2>
          {enrolledCourses.length === 0 ? (
            <div className="text-center py-8">
              <div className="text-4xl mb-3">📚</div>
              <p className="text-white/50 text-sm">No courses enrolled yet.</p>
              <Link href="/#courses" className="btn-gold mt-4 inline-block py-2 px-6 rounded-xl text-sm">Browse Courses</Link>
            </div>
          ) : (
            <div className="space-y-4">
              {enrolledCourses.map(course => {
                const prog = progresses.find(p => (p.course?._id || p.course)?.toString() === (course._id || course)?.toString());
                const pct  = prog?.percentComplete || 0;
                const isCompleted = user?.completedCourses?.some(c => (c._id || c)?.toString() === (course._id || course)?.toString()) || prog?.isCompleted;
                return (
                  <div key={course._id || course} className="p-4 bg-white/3 rounded-xl border border-white/5 group">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className="text-2xl">{course.icon || '📘'}</div>
                        <div>
                          <div className="font-semibold text-white text-sm">{course.title}</div>
                          <div className="text-white/40 text-xs">{course.duration}</div>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Link href={`/dashboard/sessions?course=${course._id}`}
                          className="text-xs bg-white/5 hover:bg-white/10 border border-white/10 px-3 py-1.5 rounded-lg text-white/70 hover:text-white transition-all">
                          Sessions
                        </Link>
                        <Link href={`/dashboard/recordings?course=${course._id}`}
                          className="text-xs bg-white/5 hover:bg-white/10 border border-white/10 px-3 py-1.5 rounded-lg text-white/70 hover:text-white transition-all">
                          Recordings
                        </Link>
                      </div>
                    </div>
                    <ProgressBar value={isCompleted ? 100 : pct} color={course.color || '#c9a227'}
                      label={isCompleted ? 'Completed' : `${prog?.sessionsAttended || 0}/${prog?.totalSessions || 0} sessions attended`} />
                    {isCompleted && (
                      <div className="mt-2 flex items-center gap-2 text-xs text-green-400">
                        <span>✓</span> Completed — Certificate available!
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right column */}
        <div className="space-y-6">
          {/* Upcoming sessions */}
          <div className="bg-glass rounded-2xl border border-white/5 p-5">
            <h2 className="font-display font-bold text-white text-sm mb-4">Upcoming Classes</h2>
            {upcoming.length === 0 ? (
              <p className="text-white/40 text-xs text-center py-4">No upcoming sessions scheduled</p>
            ) : (
              <div className="space-y-3">
                {upcoming.map(s => (
                  <div key={s._id} className="p-3 bg-white/3 rounded-xl border border-white/5">
                    <div className="flex items-center gap-2 mb-1">
                      <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                      <span className="text-xs text-white/50">{s.course?.title}</span>
                    </div>
                    <div className="font-semibold text-white text-sm">{s.title}</div>
                    <div className="text-white/40 text-xs mt-1">
                      {format(new Date(s.scheduledAt), 'EEE, d MMM · h:mm a')}
                    </div>
                    {s.meetLink && (
                      <a href={s.meetLink} target="_blank" rel="noopener noreferrer"
                        className="mt-2 inline-flex items-center gap-1.5 text-xs bg-green-500/10 border border-green-500/20 text-green-400 px-3 py-1.5 rounded-lg hover:bg-green-500/20 transition-all">
                        🎥 Join Google Meet
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Announcements */}
          <div className="bg-glass rounded-2xl border border-white/5 p-5">
            <h2 className="font-display font-bold text-white text-sm mb-4">Announcements</h2>
            {announcements.length === 0 ? (
              <p className="text-white/40 text-xs text-center py-4">No announcements</p>
            ) : (
              <div className="space-y-4">
                {announcements.slice(0, 3).map(a => (
                  <div key={a._id} className={`p-4 rounded-2xl ${a.pinned ? 'bg-brand-gold/10 border border-brand-gold/20' : 'bg-white/3 border border-white/5'}`}>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        {a.pinned && <span className="text-brand-gold text-xs">📌 </span>}
                        <div className="font-semibold text-white">{a.title}</div>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-white/40">
                        <button type="button" onClick={() => addReaction(a._id, 'likes')}
                          className="hover:text-white transition-colors" disabled={reactingId === `${a._id}-likes`}>
                          👍 {a.reactions?.likes || 0}
                        </button>
                        <button type="button" onClick={() => addReaction(a._id, 'hearts')}
                          className="hover:text-white transition-colors" disabled={reactingId === `${a._id}-hearts`}>
                          ❤️ {a.reactions?.hearts || 0}
                        </button>
                        <button type="button" onClick={() => addReaction(a._id, 'clap')}
                          className="hover:text-white transition-colors" disabled={reactingId === `${a._id}-clap`}>
                          👏 {a.reactions?.clap || 0}
                        </button>
                      </div>
                    </div>
                    <p className="text-white/50 mt-3 leading-relaxed">{a.content}</p>
                    <div className="mt-4 space-y-3">
                      {a.comments?.slice(-2).map((comment, idx) => (
                        <div key={idx} className="rounded-2xl bg-black/10 p-3 text-xs text-white/75">
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span className="font-semibold text-white">{comment.name || 'Anonymous'}</span>
                            <span className="text-white/30">{comment.role}</span>
                          </div>
                          <p>{comment.message}</p>
                        </div>
                      ))}
                      <div className="space-y-2">
                        <textarea
                          value={commentDrafts[a._id] || ''}
                          onChange={e => handleCommentChange(a._id, e.target.value)}
                          rows={2}
                          className="input-dark w-full resize-none text-sm"
                          placeholder="Add a comment..."
                        />
                        <button type="button" onClick={() => submitComment(a._id)}
                          disabled={!commentDrafts[a._id] || commentingId === a._id}
                          className="btn-gold text-xs py-2 px-4 rounded-xl">
                          {commentingId === a._id ? 'Posting…' : 'Post Comment'}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-glass rounded-2xl border border-white/5 p-5">
            <h2 className="font-display font-bold text-white text-sm mb-4">Share Your Testimony</h2>
            <p className="text-white/50 text-sm mb-4">Submit a short onboarding testimony for review. Once approved, it will appear on the landing page.</p>
            {myTestimonial ? (
              <div className="rounded-2xl bg-white/5 border border-white/10 p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-semibold text-white">Your latest testimony</span>
                  <span className="text-xs text-white/40 uppercase">{myTestimonial.status}</span>
                </div>
                <p className="text-white/70 text-sm leading-relaxed">{myTestimonial.message}</p>
              </div>
            ) : null}
            <form onSubmit={submitTestimonial} className="space-y-3 mt-4">
              <textarea
                value={testimonialDraft}
                onChange={e => setTestimonialDraft(e.target.value)}
                rows={4}
                className="input-dark w-full resize-none text-sm"
                placeholder="Write a quick testimony about your onboarding experience..."
              />
              <button type="submit" disabled={testimonySubmitting}
                className="btn-gold py-3 px-5 rounded-xl text-sm">
                {testimonySubmitting ? 'Submitting…' : 'Submit Testimony'}
              </button>
            </form>
          </div>

          {/* Instructors */}
          <div className="bg-glass rounded-2xl border border-white/5 p-5">
            <h2 className="font-display font-bold text-white text-sm mb-4">Your Instructors</h2>
            {instructors.length === 0 ? (
              <p className="text-white/40 text-xs text-center py-4">No instructors assigned</p>
            ) : (
              <div className="space-y-3">
                {instructors.map((instructor, index) => (
                  <div key={index} className="p-3 bg-white/3 rounded-xl border border-white/5">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-brand-gold/20 border border-brand-gold/30 flex items-center justify-center font-display font-bold text-brand-gold text-sm">
                        👨‍🏫
                      </div>
                      <div>
                        <div className="font-semibold text-white text-sm">{instructor}</div>
                        <div className="text-white/40 text-xs">Course Instructor</div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

// Export DashboardLayout for sub-pages
export { DashboardLayout };
