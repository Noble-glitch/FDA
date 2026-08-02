'use client';
import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { AdminLayout } from '../page';
import { Spinner } from '@/components/shared';
import { testimonialsAPI } from '@/lib/api';

export default function AdminTestimonialsPage() {
  const [testimonials, setTestimonials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actioning, setActioning] = useState(null);

  useEffect(() => {
    testimonialsAPI.pending()
      .then(({ data }) => {
        setTestimonials(data.testimonials || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  async function changeStatus(id, status) {
    setActioning(id);
    try {
      const { data } = await testimonialsAPI.update(id, { status });
      setTestimonials(prev => prev.map(t => t._id === id ? data.testimonial : t));
      toast.success(status === 'approved' ? 'Approved!' : 'Rejected');
    } catch { toast.error('Unable to update status'); }
    setActioning(null);
  }

  return (
    <AdminLayout activePage="testimonials">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-display font-bold text-2xl text-white">Testimonials</h1>
          <p className="text-white/40 text-sm">Review student testimonies before they appear on the landing page.</p>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><Spinner size="lg" /></div>
      ) : testimonials.length === 0 ? (
        <div className="bg-glass rounded-2xl border border-white/5 p-12 text-center text-white/40">
          No testimonial submissions yet. Students will see the form on their dashboard after login.
        </div>
      ) : (
        <div className="space-y-4">
          {testimonials.map(testimonial => (
            <div key={testimonial._id} className="bg-glass rounded-2xl border border-white/5 p-5">
              <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-3 text-sm text-white/40">
                    <span className="font-semibold text-white">{testimonial.name}</span>
                    <span className="px-2 py-1 rounded-full bg-white/5 text-xs">{testimonial.student?.email || ''}</span>
                    {testimonial.course?.title && <span className="px-2 py-1 rounded-full bg-brand-gold/10 text-xxs text-brand-gold">{testimonial.course.title}</span>}
                  </div>
                  <p className="text-white/70 leading-relaxed">{testimonial.message}</p>
                </div>
                <div className="flex-shrink-0 space-y-2 text-right">
                  <div className="text-xs uppercase tracking-[0.2em] text-white/40">Status</div>
                  <div className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold ${testimonial.status === 'approved' ? 'bg-emerald-500/10 text-emerald-300' : testimonial.status === 'rejected' ? 'bg-red-500/10 text-red-300' : 'bg-yellow-500/10 text-yellow-300'}`}>
                    {testimonial.status}
                  </div>
                </div>
              </div>

              {testimonial.status === 'pending' && (
                <div className="mt-5 flex flex-wrap gap-3">
                  <button onClick={() => changeStatus(testimonial._id, 'approved')}
                    disabled={actioning === testimonial._id}
                    className="btn-gold py-2 px-4 rounded-xl text-sm">
                    {actioning === testimonial._id ? 'Processing...' : 'Approve'}
                  </button>
                  <button onClick={() => changeStatus(testimonial._id, 'rejected')}
                    disabled={actioning === testimonial._id}
                    className="btn-ghost border border-white/10 py-2 px-4 rounded-xl text-sm">
                    {actioning === testimonial._id ? 'Processing...' : 'Reject'}
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </AdminLayout>
  );
}
