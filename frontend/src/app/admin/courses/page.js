'use client';
import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { coursesAPI } from '@/lib/api';
import { AdminLayout } from '../page';
import { Spinner } from '@/components/shared';

const EMPTY_FORM = {
  title:'', slug:'', shortDesc:'', description:'', price:50000,
  duration:'2 Weeks Live Session', icon:'📚', color:'#7C3AED', order:1,
  highlights:['','','','','',''],
};

export default function AdminCoursesPage() {
  const [courses, setCourses]   = useState([]);
  const [loading, setLoading]   = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing]   = useState(null);
  const [form, setForm]         = useState(EMPTY_FORM);

  useEffect(() => {
    coursesAPI.getAll().then(r => { setCourses(r.data.courses); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  function startEdit(c) {
    setEditing(c._id);
    setForm({ ...c, highlights: [...(c.highlights || []), '', '', ''].slice(0,6) });
    setShowForm(true);
  }

  function autoSlug(title) {
    return title.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const payload = { ...form, highlights: form.highlights.filter(Boolean) };
    try {
      if (editing) {
        const { data } = await coursesAPI.update(editing, payload);
        setCourses(prev => prev.map(c => c._id === editing ? data.course : c));
        toast.success('Course updated!');
      } else {
        const { data } = await coursesAPI.create(payload);
        setCourses(prev => [...prev, data.course]);
        toast.success('Course created!');
      }
      setShowForm(false); setEditing(null); setForm(EMPTY_FORM);
    } catch (err) { toast.error(err.response?.data?.error || 'Failed'); }
  }

  async function deleteCourse(id) {
    if (!confirm('Deactivate this course?')) return;
    try { await coursesAPI.delete(id); setCourses(prev => prev.filter(c => c._id !== id)); toast.success('Course deactivated'); }
    catch { toast.error('Failed'); }
  }

  const COLORS = ['#2563EB','#7C3AED','#059669','#DC2626','#D97706','#0891B2'];
  const ICONS  = ['📊','🤖','💻','🎨','📝','📱','🔥','⚡','🌐','🎯'];

  return (
    <AdminLayout activePage="courses">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-display font-bold text-2xl text-white">Courses</h1>
          <p className="text-white/40 text-sm">{courses.length} active courses</p>
        </div>
        <button onClick={() => { setShowForm(true); setEditing(null); setForm(EMPTY_FORM); }}
          className="btn-gold py-2 px-5 rounded-xl text-sm">+ Add Course</button>
      </div>

      {/* Course form modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-brand-dark-2 border border-white/10 rounded-2xl w-full max-w-2xl shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-5 border-b border-white/5 flex justify-between sticky top-0 bg-brand-dark-2 z-10">
              <h3 className="font-display font-bold text-white text-lg">{editing ? 'Edit Course' : 'New Course'}</h3>
              <button onClick={() => setShowForm(false)} className="text-white/40 hover:text-white text-2xl leading-none">×</button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-white/50 mb-1.5 block">Title *</label>
                  <input className="input-dark" required value={form.title}
                    onChange={e => setForm(p => ({ ...p, title:e.target.value, slug: autoSlug(e.target.value) }))} />
                </div>
                <div>
                  <label className="text-xs text-white/50 mb-1.5 block">Slug (auto-generated)</label>
                  <input className="input-dark opacity-60" value={form.slug} readOnly />
                </div>
              </div>

              <div>
                <label className="text-xs text-white/50 mb-1.5 block">Short Description *</label>
                <input className="input-dark" required value={form.shortDesc}
                  onChange={e => setForm(p => ({...p, shortDesc:e.target.value}))} placeholder="One-line course summary" />
              </div>

              <div>
                <label className="text-xs text-white/50 mb-1.5 block">Full Description</label>
                <textarea className="input-dark resize-none" rows="3" value={form.description}
                  onChange={e => setForm(p => ({...p, description:e.target.value}))} />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="text-xs text-white/50 mb-1.5 block">Price (₦)</label>
                  <input type="number" className="input-dark" value={form.price}
                    onChange={e => setForm(p => ({...p, price:+e.target.value}))} />
                </div>
                <div>
                  <label className="text-xs text-white/50 mb-1.5 block">Duration</label>
                  <input className="input-dark" value={form.duration}
                    onChange={e => setForm(p => ({...p, duration:e.target.value}))} />
                </div>
                <div>
                  <label className="text-xs text-white/50 mb-1.5 block">Order</label>
                  <input type="number" className="input-dark" value={form.order} min="1"
                    onChange={e => setForm(p => ({...p, order:+e.target.value}))} />
                </div>
              </div>

              {/* Icon picker */}
              <div>
                <label className="text-xs text-white/50 mb-2 block">Icon</label>
                <div className="flex gap-2 flex-wrap">
                  {ICONS.map(icon => (
                    <button key={icon} type="button" onClick={() => setForm(p => ({...p, icon}))}
                      className={`w-10 h-10 rounded-lg text-xl flex items-center justify-center transition-all
                        ${form.icon === icon ? 'bg-brand-gold/20 border-2 border-brand-gold' : 'bg-white/5 border border-white/10 hover:bg-white/10'}`}>
                      {icon}
                    </button>
                  ))}
                  <input className="input-dark w-16 text-center" value={form.icon}
                    onChange={e => setForm(p => ({...p, icon:e.target.value}))} placeholder="✨" />
                </div>
              </div>

              {/* Color picker */}
              <div>
                <label className="text-xs text-white/50 mb-2 block">Color</label>
                <div className="flex gap-2 flex-wrap items-center">
                  {COLORS.map(c => (
                    <button key={c} type="button" onClick={() => setForm(p => ({...p, color:c}))}
                      className={`w-8 h-8 rounded-full transition-all ${form.color === c ? 'ring-2 ring-white scale-110' : ''}`}
                      style={{ background:c }} />
                  ))}
                  <input type="color" value={form.color} onChange={e => setForm(p => ({...p, color:e.target.value}))}
                    className="w-8 h-8 rounded-full cursor-pointer bg-transparent border-0" />
                  <code className="text-xs text-white/40 ml-1">{form.color}</code>
                </div>
              </div>

              {/* Highlights */}
              <div>
                <label className="text-xs text-white/50 mb-2 block">Course Highlights (up to 6)</label>
                <div className="space-y-2">
                  {form.highlights.map((h, i) => (
                    <input key={i} className="input-dark text-sm" placeholder={`Highlight ${i+1}`}
                      value={h} onChange={e => {
                        const hl = [...form.highlights]; hl[i] = e.target.value;
                        setForm(p => ({...p, highlights:hl}));
                      }} />
                  ))}
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowForm(false)} className="flex-1 btn-ghost border border-white/10 py-3 rounded-xl text-sm">Cancel</button>
                <button type="submit" className="flex-1 btn-gold py-3 rounded-xl text-sm">{editing ? 'Update Course' : 'Create Course'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {loading ? <div className="flex justify-center py-20"><Spinner size="lg" /></div> : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {courses.map(c => (
            <div key={c._id} className="bg-glass rounded-2xl border border-white/5 overflow-hidden">
              <div className="h-1" style={{ background:c.color }} />
              <div className="p-5">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{c.icon}</span>
                    <div>
                      <h3 className="font-display font-bold text-white text-sm">{c.title}</h3>
                      <div className="text-white/40 text-xs">₦{c.price?.toLocaleString()} · {c.enrolledCount} enrolled</div>
                    </div>
                  </div>
                </div>
                <p className="text-white/50 text-xs leading-relaxed mb-4 line-clamp-2">{c.shortDesc}</p>
                <div className="flex gap-2">
                  <button onClick={() => startEdit(c)} className="flex-1 text-xs bg-white/5 border border-white/10 text-white/60 py-2 rounded-lg hover:bg-white/10 transition-all">Edit</button>
                  <button onClick={() => deleteCourse(c._id)} className="flex-1 text-xs bg-red-500/10 border border-red-500/20 text-red-400 py-2 rounded-lg hover:bg-red-500/20 transition-all">Remove</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </AdminLayout>
  );
}
