'use client';
import { useState, useEffect } from 'react';
import { useAuthStore } from '@/lib/store';
import { studentsAPI, sessionsAPI } from '@/lib/api';
import { DashboardLayout } from '../page';
import { Spinner, ProgressBar } from '@/components/shared';
import { format } from 'date-fns';

export default function AttendancePage() {
  const { user } = useAuthStore();
  const [attendance, setAttendance] = useState([]);
  const [sessions, setSessions]     = useState([]);
  const [loading, setLoading]       = useState(true);
  const [selectedCourse, setSelCourse] = useState('all');

  useEffect(() => {
    const courses = user?.enrolledCourses || [];
    if (!courses.length) { setLoading(false); return; }

    // Fetch attendance + sessions per course
    Promise.all(courses.map(c =>
      Promise.all([
        studentsAPI.attendance(c._id || c),
        sessionsAPI.byCourse(c._id || c),
      ]).then(([aRes, sRes]) => ({ courseId: c._id || c, attendance: aRes.data.attendance, sessions: sRes.data.sessions }))
        .catch(() => ({ courseId: c._id||c, attendance:[], sessions:[] }))
    )).then(results => {
      const allAtt = results.flatMap(r => r.attendance);
      const allSes = results.flatMap(r => r.sessions);
      setAttendance(allAtt);
      setSessions(allSes);
      setLoading(false);
    });
  }, []);

  const courses = user?.enrolledCourses || [];

  // Filter sessions and attendance by selected course
  const filteredSessions = selectedCourse === 'all'
    ? sessions
    : sessions.filter(s => (s.course?._id || s.course) === selectedCourse);

  function getStatus(sessionId) {
    const rec = attendance.find(a => (a.session?._id || a.session) === sessionId);
    return rec?.status || 'absent';
  }

  // Summary per course
  const courseSummary = courses.map(c => {
    const cId = c._id || c;
    const courseSessions = sessions.filter(s => (s.course?._id || s.course) === cId);
    const courseAtt      = attendance.filter(a => (a.course?._id || a.course) === cId);
    const present        = courseAtt.filter(a => a.status === 'present').length;
    const total          = courseSessions.length;
    const pct            = total > 0 ? Math.round((present / total) * 100) : 0;
    return { course: c, total, present, pct };
  });

  return (
    <DashboardLayout activePage="attendance">
      <div className="mb-8">
        <h1 className="font-display font-bold text-3xl text-white">📋 Attendance Record</h1>
        <p className="text-white/50 mt-1">Track your attendance across all live sessions. 80% required for certificate.</p>
      </div>

      {/* Course summary cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
        {courseSummary.map(({ course, total, present, pct }) => (
          <div key={course._id || course} className={`bg-glass rounded-2xl border p-5 cursor-pointer transition-all
            ${selectedCourse === (course._id||course) ? 'border-brand-gold/30 bg-brand-gold/5' : 'border-white/5 hover:border-white/10'}`}
            onClick={() => setSelCourse(prev => prev === (course._id||course) ? 'all' : (course._id||course))}>
            <div className="flex items-center gap-3 mb-3">
              <span className="text-2xl">{course.icon || '📚'}</span>
              <div>
                <div className="font-semibold text-white text-sm">{course.title || 'Course'}</div>
                <div className="text-white/40 text-xs">{present}/{total} sessions attended</div>
              </div>
            </div>
            <ProgressBar value={pct} color={pct >= 80 ? '#22c55e' : pct >= 50 ? '#c9a227' : '#ef4444'}
              label="" showLabel={false} />
            <div className="flex justify-between mt-2 text-xs">
              <span className="text-white/40">{pct}% attendance</span>
              {pct >= 80
                ? <span className="text-green-400">✓ Certificate eligible</span>
                : <span className="text-white/30">{80 - pct}% more needed</span>}
            </div>
          </div>
        ))}
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2 mb-5 flex-wrap">
        <button onClick={() => setSelCourse('all')}
          className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
            selectedCourse === 'all' ? 'bg-brand-gold/10 text-brand-gold border border-brand-gold/20' : 'bg-white/3 text-white/60 border border-white/5'
          }`}>All Courses</button>
        {courses.map(c => (
          <button key={c._id||c} onClick={() => setSelCourse(c._id||c)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
              selectedCourse === (c._id||c) ? 'bg-brand-gold/10 text-brand-gold border border-brand-gold/20' : 'bg-white/3 text-white/60 border border-white/5'
            }`}>{c.title || 'Course'}</button>
        ))}
      </div>

      {/* Session attendance table */}
      {loading ? (
        <div className="flex justify-center py-16"><Spinner size="lg" /></div>
      ) : filteredSessions.length === 0 ? (
        <div className="text-center py-16 bg-glass rounded-2xl border border-white/5">
          <div className="text-4xl mb-3">📋</div>
          <p className="text-white/40">No sessions found for the selected course</p>
        </div>
      ) : (
        <div className="bg-glass rounded-2xl border border-white/5 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/5">
                  {['Session','Course','Date','Week','Status'].map(h => (
                    <th key={h} className="text-left px-5 py-3 text-white/40 text-xs font-semibold uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredSessions
                  .sort((a,b) => new Date(a.scheduledAt) - new Date(b.scheduledAt))
                  .map(s => {
                    const status = getStatus(s._id);
                    const isPast = new Date(s.scheduledAt) < new Date();
                    return (
                      <tr key={s._id} className="border-b border-white/3 hover:bg-white/2 transition-colors">
                        <td className="px-5 py-3 font-semibold text-white">{s.title}</td>
                        <td className="px-5 py-3 text-white/50 text-xs">{s.course?.title}</td>
                        <td className="px-5 py-3 text-white/50 text-xs">
                          {s.scheduledAt ? format(new Date(s.scheduledAt), 'd MMM yyyy · h:mm a') : '—'}
                        </td>
                        <td className="px-5 py-3 text-white/40 text-xs">
                          {s.week ? `Week ${s.week}` : '—'}
                        </td>
                        <td className="px-5 py-3">
                          {!isPast ? (
                            <span className="badge bg-blue-500/10 text-blue-400 border border-blue-500/20">Upcoming</span>
                          ) : status === 'present' ? (
                            <span className="badge bg-green-500/10 text-green-400 border border-green-500/20">✓ Present</span>
                          ) : status === 'late' ? (
                            <span className="badge bg-yellow-500/10 text-yellow-400 border border-yellow-500/20">⚠ Late</span>
                          ) : (
                            <span className="badge bg-red-500/10 text-red-400 border border-red-500/20">✗ Absent</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
