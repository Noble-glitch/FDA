'use client';
import { useState, useEffect, useRef } from 'react';
import toast from 'react-hot-toast';
import { recordingsAPI, sessionsAPI } from '@/lib/api';
import { AdminLayout } from '../page';
import { Spinner } from '@/components/shared';
import { format } from 'date-fns';

export default function AdminRecordingsPage() {
  const [sessions, setSessions]   = useState([]);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress]   = useState(0);
  const [form, setForm] = useState({ sessionId:'', title:'', duration:'' });
  const [file, setFile]           = useState(null);
  const fileRef = useRef();

  useEffect(() => {
    sessionsAPI.getAll().then(r => setSessions(r.data.sessions)).catch(() => {});
  }, []);

  async function handleUpload(e) {
    e.preventDefault();
    if (!file) { toast.error('Please select a video file'); return; }
    if (!form.sessionId || !form.title) { toast.error('Session and title required'); return; }

    setUploading(true); setProgress(0);
    const fd = new FormData();
    fd.append('video', file);
    fd.append('sessionId', form.sessionId);
    fd.append('title', form.title);
    fd.append('duration', form.duration);

    try {
      // Upload with progress tracking
      const API_URL = process.env.NEXT_PUBLIC_API_URL;
      const token   = localStorage.getItem('ee_token');

      await new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.upload.onprogress = e => {
          if (e.lengthComputable) setProgress(Math.round((e.loaded / e.total) * 100));
        };
        xhr.onload = () => xhr.status < 300 ? resolve(JSON.parse(xhr.responseText)) : reject(new Error('Upload failed'));
        xhr.onerror = () => reject(new Error('Network error'));
        xhr.open('POST', `${API_URL}/recordings`);
        xhr.setRequestHeader('Authorization', `Bearer ${token}`);
        xhr.send(fd);
      });

      toast.success('Recording uploaded successfully!');
      setFile(null); setForm({ sessionId:'', title:'', duration:'' });
      setProgress(0);
      if (fileRef.current) fileRef.current.value = '';
    } catch (err) {
      toast.error(err.message || 'Upload failed');
    }
    setUploading(false);
  }

  const completedSessions = sessions.filter(s => s.status === 'completed' || s.status === 'scheduled');

  return (
    <AdminLayout activePage="recordings">
      <div className="mb-6">
        <h1 className="font-display font-bold text-2xl text-white">Upload Recordings</h1>
        <p className="text-white/40 text-sm mt-0.5">Upload class recordings — students stream but cannot download.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Upload form */}
        <div className="bg-glass rounded-2xl border border-white/5 p-6">
          <h2 className="font-display font-semibold text-white mb-5">Upload New Recording</h2>
          <form onSubmit={handleUpload} className="space-y-4">
            <div>
              <label className="text-xs text-white/50 mb-1.5 block">Link to Session *</label>
              <select className="input-dark" required value={form.sessionId}
                onChange={e => setForm(p => ({...p, sessionId: e.target.value}))}>
                <option value="">Select session</option>
                {completedSessions.map(s => (
                  <option key={s._id} value={s._id}>
                    {s.course?.title} — {s.title} ({s.scheduledAt ? format(new Date(s.scheduledAt),'d MMM') : ''})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs text-white/50 mb-1.5 block">Recording Title *</label>
              <input className="input-dark" placeholder="e.g. Week 1 Session 1 — Intro to Data" required
                value={form.title} onChange={e => setForm(p => ({...p, title: e.target.value}))} />
            </div>
            <div>
              <label className="text-xs text-white/50 mb-1.5 block">Duration</label>
              <input className="input-dark" placeholder="e.g. 2h 15m"
                value={form.duration} onChange={e => setForm(p => ({...p, duration: e.target.value}))} />
            </div>

            {/* File drop zone */}
            <div>
              <label className="text-xs text-white/50 mb-1.5 block">Video File (MP4/WebM, max 500MB)</label>
              <div
                className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all
                  ${file ? 'border-brand-gold/40 bg-brand-gold/5' : 'border-white/10 hover:border-white/20'}`}
                onClick={() => fileRef.current?.click()}>
                <input ref={fileRef} type="file" className="hidden" accept="video/mp4,video/webm,video/ogg,video/quicktime"
                  onChange={e => setFile(e.target.files[0])} />
                {file ? (
                  <>
                    <div className="text-2xl mb-2">🎬</div>
                    <div className="font-semibold text-brand-gold text-sm">{file.name}</div>
                    <div className="text-white/40 text-xs mt-1">{(file.size / 1024 / 1024).toFixed(1)} MB</div>
                  </>
                ) : (
                  <>
                    <div className="text-3xl mb-2">📹</div>
                    <div className="text-white/60 text-sm">Click to select video file</div>
                    <div className="text-white/30 text-xs mt-1">MP4, WebM, MOV up to 500MB</div>
                  </>
                )}
              </div>
            </div>

            {uploading && (
              <div>
                <div className="flex justify-between text-xs text-white/50 mb-1.5">
                  <span>Uploading...</span><span>{progress}%</span>
                </div>
                <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                  <div className="h-full bg-brand-gold transition-all rounded-full" style={{ width:`${progress}%` }} />
                </div>
              </div>
            )}

            <button type="submit" disabled={uploading || !file}
              className="btn-gold w-full py-3 rounded-xl text-sm flex items-center justify-center gap-2 disabled:opacity-50">
              {uploading ? <><Spinner size="sm" color="purple" /> Uploading {progress}%...</> : '⬆ Upload Recording'}
            </button>
          </form>
        </div>

        {/* Security info */}
        <div className="space-y-4">
          <div className="bg-glass rounded-2xl border border-white/5 p-6">
            <h2 className="font-display font-semibold text-white mb-4">🔒 Security Features</h2>
            <div className="space-y-3">
              {[
                ['Authenticated Streaming', 'Videos are served through a protected endpoint. JWT token is required to stream.'],
                ['No Direct URLs', 'File paths are never exposed. Videos cannot be accessed without a valid session token.'],
                ['Enrollment Check', 'Only students enrolled in the specific course can access its recordings.'],
                ['No Download', 'Download buttons disabled at both frontend (controls) and backend (inline headers).'],
                ['No Right-Click', 'Context menu disabled on video elements to prevent "Save video as" option.'],
              ].map(([title, desc]) => (
                <div key={title} className="flex gap-3">
                  <span className="text-brand-gold mt-0.5 flex-shrink-0">✦</span>
                  <div>
                    <div className="font-semibold text-white text-sm">{title}</div>
                    <div className="text-white/40 text-xs leading-relaxed">{desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-brand-gold/5 border border-brand-gold/20 rounded-2xl p-5">
            <h3 className="font-display font-semibold text-brand-gold text-sm mb-2">💡 Video Tips</h3>
            <ul className="space-y-1.5 text-xs text-white/50">
              <li>• Use MP4 format for best browser compatibility</li>
              <li>• Compress videos before uploading to improve streaming</li>
              <li>• Recommended: 720p resolution for optimal balance</li>
              <li>• Link each recording to its session for proper organisation</li>
            </ul>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
