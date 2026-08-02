'use client';
import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { sessionsAPI, coursesAPI, adminAPI } from '@/lib/api';
import { AdminLayout } from '../page';
import { Spinner } from '@/components/shared';
import { format } from 'date-fns';

export default function AdminSessionsPage() {
  const [sessions, setSessions]   = useState([]);
  const [courses, setCourses]     = useState([]);
  const [loading, setLoading]     = useState(true);
  const [showForm, setShowForm]   = useState(false);
  const [markingId, setMarkingId] = useState(null);
  const [attendData, setAttendData] = useState(null);
  const [form, setForm] = useState({
    course:'', title:'', description:'', meetLink:'',
    scheduledAt:'', durationMins:120, week:1, sessionNumber:1
  });

  useEffect(() => {
    Promise.all([sessionsAPI.getAll(), coursesAPI.getAll()])
      .then(([sRes, cRes]) => {
        setSessions(sRes.data.sessions);
        setCourses(cRes.data.courses);
        setLoading(false);
      }).catch(() => setLoading(false));
  }, []);

  async function createSession(e) {
    e.preventDefault();
    try {
      const { data } = await sessionsAPI.create(form);
      setSessions(prev => [data.session, ...prev]);
      setShowForm(false);
      setForm({ course:'', title:'', description:'', meetLink:'', scheduledAt:'', durationMins:120, week:1, sessionNumber:1 });
      toast.success('Session scheduled!');
    } catch (err) { toast.error(err.response?.data?.error || 'Failed'); }
  }

  async function deleteSession(id) {
    if (!confirm('Delete this session?')) return;
    try {
      await sessionsAPI.delete(id);
      setSessions(prev => prev.filter(s => s._id !== id));
      toast.success('Session deleted');
    } catch { toast.error('Failed'); }
  }

  async function openAttendance(session) {
    setMarkingId(session._id);
    try {
      const { data } = await adminAPI.sessionAttend(session._id);
      setAttendData(data);
    } catch { toast.error('Failed to load attendance'); setMarkingId(null); }
  }

  async function markAttendance(sessionId, studentIds) {
    try {
      await sessionsAPI.markAttend(sessionId, { studentIds, status: 'present' });
      toast.success(`Attendance marked for ${studentIds.length} students`);
      setMarkingId(null); setAttendData(null);
    } catch { toast.error('Failed'); }
  }

  const statusColors = { scheduled:'blue', live:'green', completed:'gray', cancelled:'red' };

  return (
    <AdminLayout activePage="sessions">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-display font-bold text-2xl text-white">Live Sessions</h1>
          <p className="text-white/40 text-sm">{sessions.length} sessions total</p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn-gold py-2 px-5 rounded-xl text-sm">+ Schedule Session</button>
      </div>

      {/* Create form modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-brand-dark-2 border border-white/10 rounded-2xl w-full max-w-lg shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-white/5 flex justify-between items-center sticky top-0 bg-brand-dark-2">
              <h3 className="font-display font-bold text-white text-lg">Schedule New Session</h3>
              <button onClick={() => setShowForm(false)} className="text-white/40 hover:text-white text-2xl">×</button>
            </div>
            <form onSubmit={createSession} className="p-6 space-y-4">
              <div>
                <label className="text-xs text-white/50 mb-1.5 block">Course *</label>
                <select className="input-dark" required value={form.course} onChange={e => setForm(p => ({...p, course: e.target.value}))}>
                  <option value="">Select course</option>
                  {courses.map(c => <option key={c._id} value={c._id}>{c.title}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs text-white/50 mb-1.5 block">Session Title *</label>
                <input className="input-dark" placeholder="e.g. Introduction to Python" required
                  value={form.title} onChange={e => setForm(p => ({...p, title: e.target.value}))} />
              </div>
              <div>
                <label className="text-xs text-white/50 mb-1.5 block">Google Meet Link</label>
                <input className="input-dark" placeholder="https://meet.google.com/..."
                  value={form.meetLink} onChange={e => setForm(p => ({...p, meetLink: e.target.value}))} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-white/50 mb-1.5 block">Date & Time *</label>
                  <input type="datetime-local" className="input-dark" required
                    value={form.scheduledAt} onChange={e => setForm(p => ({...p, scheduledAt: e.target.value}))} />
                </div>
                <div>
                  <label className="text-xs text-white/50 mb-1.5 block">Duration (mins)</label>
                  <input type="number" className="input-dark" min="30" max="480"
                    value={form.durationMins} onChange={e => setForm(p => ({...p, durationMins: e.target.value}))} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-white/50 mb-1.5 block">Week Number</label>
                  <input type="number" className="input-dark" min="1" max="2"
                    value={form.week} onChange={e => setForm(p => ({...p, week: e.target.value}))} />
                </div>
                <div>
                  <label className="text-xs text-white/50 mb-1.5 block">Session Number</label>
                  <input type="number" className="input-dark" min="1"
                    value={form.sessionNumber} onChange={e => setForm(p => ({...p, sessionNumber: e.target.value}))} />
                </div>
              </div>
              <div>
                <label className="text-xs text-white/50 mb-1.5 block">Description</label>
                <textarea className="input-dark resize-none" rows="2" placeholder="What will be covered..."
                  value={form.description} onChange={e => setForm(p => ({...p, description: e.target.value}))} />
              </div>
              <div className="flex gap-3">
                <button type="button" onClick={() => setShowForm(false)}
                  className="flex-1 btn-ghost border border-white/10 py-2.5 rounded-xl text-sm">Cancel</button>
                <button type="submit" className="flex-1 btn-gold py-2.5 rounded-xl text-sm">Schedule Session</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Attendance modal */}
      {markingId && attendData && (
        <AttendanceModal
          data={attendData}
          onMark={(ids) => markAttendance(markingId, ids)}
          onClose={() => { setMarkingId(null); setAttendData(null); }}
        />
      )}

      {loading ? (
        <div className="flex justify-center py-20"><Spinner size="lg" /></div>
      ) : (
        <div className="space-y-3">
          {sessions.map(s => (
            <div key={s._id} className="bg-glass rounded-xl border border-white/5 p-5">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-1">
                    <span className={`badge text-xs ${
                      s.status === 'live' ? 'bg-green-500/10 text-green-400 border-green-500/20' :
                      s.status === 'scheduled' ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' :
                      'bg-white/5 text-white/40 border-white/10'
                    } border`}>{s.status}</span>
                    <span className="text-white/40 text-xs">{s.course?.title}</span>
                    {s.week && <span className="text-white/30 text-xs">Week {s.week} · Session {s.sessionNumber}</span>}
                  </div>
                  <h3 className="font-display font-bold text-white">{s.title}</h3>
                  <div className="text-white/50 text-sm mt-1">
                    {s.scheduledAt ? format(new Date(s.scheduledAt), 'EEEE, d MMMM yyyy · h:mm a') : ''}
                    {s.durationMins && ` · ${s.durationMins} mins`}
                  </div>
                  {s.meetLink && (
                    <a href={s.meetLink} target="_blank" rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 mt-2 text-xs text-green-400 bg-green-500/10 border border-green-500/20 px-3 py-1 rounded-lg hover:bg-green-500/20 transition-all">
                      🎥 {s.meetLink}
                    </a>
                  )}
                </div>
                <div className="flex gap-2 ml-4">
                  <button onClick={() => openAttendance(s)}
                    className="text-xs bg-brand-gold/10 border border-brand-gold/20 text-brand-gold px-3 py-1.5 rounded-lg hover:bg-brand-gold/20 transition-all">
                    📋 Attendance
                  </button>
                  <button onClick={() => deleteSession(s._id)}
                    className="text-xs bg-red-500/10 border border-red-500/20 text-red-400 px-3 py-1.5 rounded-lg hover:bg-red-500/20 transition-all">
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
          {sessions.length === 0 && (
            <div className="text-center py-20 bg-glass rounded-2xl border border-white/5">
              <div className="text-4xl mb-3">📅</div>
              <p className="text-white/40">No sessions scheduled yet</p>
            </div>
          )}
        </div>
      )}
    </AdminLayout>
  );
}

function AttendanceModal({ data, onMark, onClose }) {
  const [selected, setSelected] = useState(
    data.attendance.filter(a => a.status === 'present').map(a => a.student._id)
  );

  function toggle(id) {
    setSelected(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="bg-brand-dark-2 border border-white/10 rounded-2xl w-full max-w-md shadow-2xl max-h-[80vh] flex flex-col">
        <div className="p-5 border-b border-white/5 flex justify-between items-center">
          <div>
            <h3 className="font-display font-bold text-white">Mark Attendance</h3>
            <p className="text-white/40 text-xs">{data.session?.title}</p>
          </div>
          <button onClick={onClose} className="text-white/40 hover:text-white text-2xl">×</button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-2">
          <div className="flex justify-between text-xs text-white/40 mb-3">
            <span>{selected.length} marked present</span>
            <button onClick={() => setSelected(data.attendance.map(a=>a.student._id))} className="text-brand-gold hover:text-brand-gold-light">Mark All</button>
          </div>
          {data.attendance.map(a => (
            <button key={a.student._id} onClick={() => toggle(a.student._id)}
              className={`w-full flex items-center gap-3 p-3 rounded-xl border transition-all ${
                selected.includes(a.student._id) ? 'bg-green-500/10 border-green-500/20' : 'bg-white/3 border-white/5 hover:border-white/10'
              }`}>
              <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center transition-all flex-shrink-0 ${
                selected.includes(a.student._id) ? 'bg-green-500 border-green-500' : 'border-white/20'
              }`}>
                {selected.includes(a.student._id) && <span className="text-white text-xs">✓</span>}
              </div>
              <div className="text-left">
                <div className="font-semibold text-white text-sm">{a.student.name}</div>
                <div className="text-white/40 text-xs">{a.student.email}</div>
              </div>
            </button>
          ))}
        </div>

        <div className="p-5 border-t border-white/5 flex gap-3">
          <button onClick={onClose} className="flex-1 btn-ghost border border-white/10 py-2.5 rounded-xl text-sm">Cancel</button>
          <button onClick={() => onMark(selected)} className="flex-1 btn-gold py-2.5 rounded-xl text-sm">
            Save Attendance ({selected.length})
          </button>
        </div>
      </div>
    </div>
  );
}
