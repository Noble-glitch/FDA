'use client';
import { useState, useEffect } from 'react';
import { useAuthStore } from '@/lib/store';
import { sessionsAPI, studentsAPI } from '@/lib/api';
import { DashboardLayout } from '../page';
import { Spinner } from '@/components/shared';
import { format } from 'date-fns';

// ══ SESSIONS PAGE ═══════════════════════════════════════
export default function SessionsPage() {
  return <SessionsContent />;
}

function SessionsContent() {
  const { user } = useAuthStore();
  const [sessions, setSessions]   = useState([]);
  const [loading, setLoading]     = useState(true);
  const [activeTab, setActiveTab] = useState('upcoming');

  useEffect(() => {
    const courses = user?.enrolledCourses || [];
    if (!courses.length) { setLoading(false); return; }

    Promise.all(courses.map(c =>
      sessionsAPI.byCourse(c._id || c).then(r => r.data.sessions).catch(() => [])
    )).then(results => {
      setSessions(results.flat().sort((a,b) => new Date(a.scheduledAt) - new Date(b.scheduledAt)));
      setLoading(false);
    });
  }, []);

  const now = new Date();
  const upcoming  = sessions.filter(s => new Date(s.scheduledAt) >= now && s.status !== 'cancelled');
  const past      = sessions.filter(s => new Date(s.scheduledAt) < now || s.status === 'completed');

  const displayed = activeTab === 'upcoming' ? upcoming : past;

  // Check if a session is joinable (within 15 mins of start)
  function isJoinable(s) {
    const diff = (new Date(s.scheduledAt) - now) / 60000;
    return diff <= 15 && diff >= -s.durationMins;
  }

  return (
    <DashboardLayout activePage="sessions">
      <div className="mb-8">
        <h1 className="font-display font-bold text-3xl text-white">📅 Live Classes</h1>
        <p className="text-white/50 mt-1">Your scheduled Google Meet sessions across all enrolled courses.</p>
      </div>

      <div className="flex gap-2 mb-6">
        {[['upcoming','Upcoming',upcoming.length],['past','Past',past.length]].map(([tab,label,count]) => (
          <button key={tab} onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
              activeTab === tab ? 'bg-brand-gold/10 text-brand-gold border border-brand-gold/20' : 'bg-white/3 text-white/60 border border-white/5 hover:text-white'
            }`}>
            {label} <span className="ml-1 opacity-60">({count})</span>
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><Spinner size="lg" /></div>
      ) : displayed.length === 0 ? (
        <div className="text-center py-16 bg-glass rounded-2xl border border-white/5">
          <div className="text-4xl mb-3">📅</div>
          <h3 className="font-display font-bold text-xl text-white mb-2">
            {activeTab === 'upcoming' ? 'No Upcoming Sessions' : 'No Past Sessions'}
          </h3>
          <p className="text-white/40 text-sm">
            {activeTab === 'upcoming' ? 'Check back soon — your instructor will schedule sessions shortly.' : 'Past sessions will appear here.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {displayed.map(s => {
            const joinable = isJoinable(s);
            const isPast   = new Date(s.scheduledAt) < now;
            return (
              <div key={s._id} className={`bg-glass rounded-2xl border p-5 transition-all
                ${joinable ? 'border-green-500/30 bg-green-500/5' : 'border-white/5'}`}>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2 flex-wrap">
                      {/* Status badge */}
                      {s.status === 'live' ? (
                        <span className="badge bg-green-500/20 text-green-400 border border-green-500/30">
                          <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse inline-block mr-1" />
                          LIVE NOW
                        </span>
                      ) : joinable ? (
                        <span className="badge bg-blue-500/20 text-blue-400 border border-blue-500/30">Starting Soon</span>
                      ) : isPast ? (
                        <span className="badge bg-white/5 text-white/40 border border-white/10">Completed</span>
                      ) : (
                        <span className="badge bg-white/5 text-white/50 border border-white/10">Scheduled</span>
                      )}
                      {s.recording && (
                        <span className="badge bg-brand-gold/10 text-brand-gold border border-brand-gold/20">🎬 Recording Available</span>
                      )}
                      <span className="text-white/30 text-xs">Week {s.week} · Session {s.sessionNumber}</span>
                    </div>

                    <h3 className="font-display font-bold text-white text-lg">{s.title}</h3>
                    {s.description && <p className="text-white/50 text-sm mt-1 leading-relaxed">{s.description}</p>}

                    <div className="flex items-center gap-4 mt-3 text-sm text-white/50">
                      <span>📅 {format(new Date(s.scheduledAt), 'EEEE, d MMMM yyyy')}</span>
                      <span>🕐 {format(new Date(s.scheduledAt), 'h:mm a')}</span>
                      {s.durationMins && <span>⏱ {s.durationMins} mins</span>}
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 flex-shrink-0">
                    {s.meetLink && (joinable || s.status === 'live') ? (
                      <a href={s.meetLink} target="_blank" rel="noopener noreferrer"
                        className="flex items-center gap-2 bg-green-500 hover:bg-green-400 text-white font-semibold text-sm px-4 py-2.5 rounded-xl transition-all">
                        🎥 Join Now
                      </a>
                    ) : s.meetLink && !isPast ? (
                      <div className="text-xs text-white/30 bg-white/3 border border-white/10 rounded-xl px-3 py-2 text-center max-w-32">
                        Link available 15 min before start
                      </div>
                    ) : null}

                    {s.recording && (
                      <a href={`/dashboard/recordings?course=${s.course}`}
                        className="flex items-center gap-2 bg-brand-gold/10 border border-brand-gold/20 text-brand-gold text-sm px-4 py-2 rounded-xl hover:bg-brand-gold/20 transition-all text-center">
                        ▶ Watch Recording
                      </a>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </DashboardLayout>
  );
}
