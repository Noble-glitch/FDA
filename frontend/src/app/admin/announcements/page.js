'use client';
import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { announcementsAPI, coursesAPI } from '@/lib/api';
import { AdminLayout } from '../page';
import { Spinner } from '@/components/shared';
import { format } from 'date-fns';

export default function AdminAnnouncementsPage() {
  const [ann, setAnn]           = useState([]);
  const [courses, setCourses]   = useState([]);
  const [loading, setLoading]   = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing]   = useState(null);
  const [commentDrafts, setCommentDrafts] = useState({});
  const [commentingId, setCommentingId] = useState(null);
  const [reactingId, setReactingId] = useState(null);
  const [form, setForm] = useState({ title:'', content:'', type:'global', course:'', pinned:false });

  useEffect(() => {
    Promise.all([announcementsAPI.getAll(), coursesAPI.getAll()])
      .then(([aRes, cRes]) => {
        setAnn(aRes.data.announcements); setCourses(cRes.data.courses); setLoading(false);
      }).catch(() => setLoading(false));
  }, []);

  function startEdit(a) {
    setEditing(a._id);
    setForm({ title:a.title, content:a.content, type:a.type, course:a.course?._id||'', pinned:a.pinned });
    setShowForm(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      const data = { ...form };
      if (data.type === 'global') delete data.course;
      if (editing) {
        const { data: res } = await announcementsAPI.update(editing, data);
        setAnn(prev => prev.map(a => a._id === editing ? res.announcement : a));
        toast.success('Updated!');
      } else {
        const { data: res } = await announcementsAPI.create(data);
        setAnn(prev => [res.announcement, ...prev]);
        toast.success('Announcement posted!');
      }
      setShowForm(false); setEditing(null);
      setForm({ title:'', content:'', type:'global', course:'', pinned:false });
    } catch { toast.error('Failed'); }
  }

  async function deleteAnn(id) {
    if (!confirm('Delete this announcement?')) return;
    try {
      await announcementsAPI.delete(id);
      setAnn(prev => prev.filter(a => a._id !== id));
      toast.success('Deleted');
    } catch { toast.error('Failed'); }
  }

  async function submitComment(id) {
    if (!commentDrafts[id]?.trim()) {
      toast.error('Enter a comment first');
      return;
    }
    setCommentingId(id);
    try {
      const { data } = await announcementsAPI.comment(id, { message: commentDrafts[id].trim() });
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

  return (
    <AdminLayout activePage="announcements">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-display font-bold text-2xl text-white">Announcements</h1>
          <p className="text-white/40 text-sm">Post updates visible on student dashboards</p>
        </div>
        <button onClick={() => { setShowForm(true); setEditing(null); setForm({ title:'', content:'', type:'global', course:'', pinned:false }); }}
          className="btn-gold py-2 px-5 rounded-xl text-sm">+ New Announcement</button>
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-brand-dark-2 border border-white/10 rounded-2xl w-full max-w-lg shadow-2xl">
            <div className="p-5 border-b border-white/5 flex justify-between">
              <h3 className="font-display font-bold text-white">{editing ? 'Edit' : 'New'} Announcement</h3>
              <button onClick={() => setShowForm(false)} className="text-white/40 hover:text-white text-2xl leading-none">×</button>
            </div>
            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              <div>
                <label className="text-xs text-white/50 mb-1.5 block">Title *</label>
                <input className="input-dark" required value={form.title} onChange={e => setForm(p=>({...p,title:e.target.value}))} placeholder="Announcement title" />
              </div>
              <div>
                <label className="text-xs text-white/50 mb-1.5 block">Content *</label>
                <textarea className="input-dark resize-none" rows="4" required value={form.content}
                  onChange={e => setForm(p=>({...p,content:e.target.value}))} placeholder="Announcement details..." />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-white/50 mb-1.5 block">Audience</label>
                  <select className="input-dark" value={form.type} onChange={e => setForm(p=>({...p,type:e.target.value}))}>
                    <option value="global">All Students</option>
                    <option value="course">Specific Course</option>
                  </select>
                </div>
                {form.type === 'course' && (
                  <div>
                    <label className="text-xs text-white/50 mb-1.5 block">Course</label>
                    <select className="input-dark" value={form.course} onChange={e => setForm(p=>({...p,course:e.target.value}))}>
                      <option value="">Select course</option>
                      {courses.map(c => <option key={c._id} value={c._id}>{c.title}</option>)}
                    </select>
                  </div>
                )}
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={form.pinned} onChange={e => setForm(p=>({...p,pinned:e.target.checked}))}
                  className="accent-brand-gold" />
                <span className="text-sm text-white/70">📌 Pin this announcement</span>
              </label>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowForm(false)} className="flex-1 btn-ghost border border-white/10 py-2.5 rounded-xl text-sm">Cancel</button>
                <button type="submit" className="flex-1 btn-gold py-2.5 rounded-xl text-sm">{editing ? 'Update' : 'Post'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {loading ? <div className="flex justify-center py-20"><Spinner size="lg" /></div> : (
        <div className="space-y-3">
          {ann.map(a => (
            <div key={a._id} className={`bg-glass rounded-xl border p-5 ${a.pinned ? 'border-brand-gold/20' : 'border-white/5'}`}>
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    {a.pinned && <span className="text-brand-gold text-xs">📌</span>}
                    <span className={`badge text-xs border ${a.type === 'global' ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' : 'bg-purple-500/10 text-purple-400 border-purple-500/20'}`}>
                      {a.type === 'global' ? 'All Students' : a.course?.title || 'Course'}
                    </span>
                    <span className="text-white/30 text-xs">{format(new Date(a.createdAt), 'd MMM yyyy · h:mm a')}</span>
                  </div>
                  <h3 className="font-display font-bold text-white">{a.title}</h3>
                  <p className="text-white/60 text-sm mt-1 leading-relaxed">{a.content}</p>
                  <div className="mt-4 flex items-center gap-3 text-xs text-white/40">
                    <button type="button" onClick={() => addReaction(a._id, 'likes')} disabled={reactingId === `${a._id}-likes`}
                      className="rounded-full px-3 py-1 bg-white/5 hover:bg-white/10 transition-colors">
                      👍 {a.reactions?.likes || 0}
                    </button>
                    <button type="button" onClick={() => addReaction(a._id, 'hearts')} disabled={reactingId === `${a._id}-hearts`}
                      className="rounded-full px-3 py-1 bg-white/5 hover:bg-white/10 transition-colors">
                      ❤️ {a.reactions?.hearts || 0}
                    </button>
                    <button type="button" onClick={() => addReaction(a._id, 'clap')} disabled={reactingId === `${a._id}-clap`}
                      className="rounded-full px-3 py-1 bg-white/5 hover:bg-white/10 transition-colors">
                      👏 {a.reactions?.clap || 0}
                    </button>
                  </div>
                  <div className="mt-4 space-y-3">
                    {a.comments?.slice(-2).map((comment, idx) => (
                      <div key={idx} className="rounded-2xl bg-black/10 p-3 text-xs text-white/75">
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="font-semibold text-white">{comment.name || 'Anonymous'}</span>
                          <span className="text-white/40 uppercase text-[10px]">{comment.role}</span>
                        </div>
                        <p>{comment.message}</p>
                      </div>
                    ))}
                    <div className="space-y-2">
                      <textarea
                        value={commentDrafts[a._id] || ''}
                        onChange={e => setCommentDrafts(prev => ({ ...prev, [a._id]: e.target.value }))}
                        rows={2}
                        className="input-dark w-full resize-none text-sm"
                        placeholder="Leave a quick comment..."
                      />
                      <button type="button" onClick={() => submitComment(a._id)}
                        disabled={!commentDrafts[a._id] || commentingId === a._id}
                        className="btn-gold text-xs py-2 px-4 rounded-xl">
                        {commentingId === a._id ? 'Posting…' : 'Comment'}
                      </button>
                    </div>
                  </div>
                </div>
                <div className="flex gap-2 flex-shrink-0">
                  <button onClick={() => startEdit(a)} className="text-xs bg-white/5 border border-white/10 text-white/60 px-3 py-1.5 rounded-lg hover:bg-white/10 transition-all">Edit</button>
                  <button onClick={() => deleteAnn(a._id)} className="text-xs bg-red-500/10 border border-red-500/20 text-red-400 px-3 py-1.5 rounded-lg hover:bg-red-500/20 transition-all">Delete</button>
                </div>
              </div>
            </div>
          ))}
          {ann.length === 0 && (
            <div className="text-center py-20 bg-glass rounded-2xl border border-white/5">
              <div className="text-4xl mb-3">📢</div>
              <p className="text-white/40">No announcements yet. Post your first one!</p>
            </div>
          )}
        </div>
      )}
    </AdminLayout>
  );
}
