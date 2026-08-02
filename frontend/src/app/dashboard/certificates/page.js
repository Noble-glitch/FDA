'use client';
import { useState, useEffect } from 'react';
import { useAuthStore } from '@/lib/store';
import { certsAPI } from '@/lib/api';
import { DashboardLayout } from '../page';
import { Spinner } from '@/components/shared';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

export default function CertificatesPage() {
  const { user } = useAuthStore();
  const [certs, setCerts]       = useState([]);
  const [loading, setLoading]   = useState(true);
  const [generating, setGen]    = useState(null);

  useEffect(() => {
    certsAPI.my().then(r => { setCerts(r.data.certificates); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  async function generateCert(courseId) {
    setGen(courseId);
    try {
      const { data } = await certsAPI.generate(courseId);
      toast.success('Certificate generated! 🎉');
      const r = await certsAPI.my();
      setCerts(r.data.certificates);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Certificate generation failed');
    }
    setGen(null);
  }

  async function downloadCert(certId) {
    try {
      const blob = await certsAPI.download(certId);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `FirstLine_Certificate_${certId}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Download failed:', error);
      alert('Failed to download certificate. Please try again.');
    }
  }

  const enrolledCourses = user?.enrolledCourses || [];
  const completedIds = user?.completedCourses?.map(c => c._id || c) || [];
  const certCourseIds = certs.map(c => (c.course?._id || c.course)?.toString());

  return (
    <DashboardLayout activePage="certificates">
      <div className="mb-8">
        <h1 className="font-display font-bold text-3xl text-white">🏆 My Certificates</h1>
        <p className="text-white/50 mt-1">Complete a course with ≥80% attendance to earn your certificate.</p>
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><Spinner size="lg" /></div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {enrolledCourses.map(course => {
            const cId = (course._id || course).toString();
            const isCompleted = completedIds.map(c=>c.toString()).includes(cId);
            const cert = certs.find(c => (c.course?._id || c.course)?.toString() === cId);
            const isGenerating = generating === (course._id || course);

            return (
              <div key={cId} className={`rounded-2xl border p-6 relative overflow-hidden transition-all
                ${cert ? 'bg-gradient-to-br from-brand-gold/10 to-brand-purple/20 border-brand-gold/30' : 'bg-glass border-white/5'}`}>

                {/* Gold shine effect when earned */}
                {cert && <div className="absolute inset-0 opacity-5"
                  style={{ backgroundImage:'radial-gradient(circle at 80% 20%, #c9a227 0%, transparent 60%)' }} />}

                <div className="relative z-10">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <div className="text-3xl mb-2">{course.icon || '🎓'}</div>
                      <h3 className="font-display font-bold text-white text-lg">{course.title || 'Course'}</h3>
                    </div>
                    {cert && <span className="badge bg-brand-gold/20 text-brand-gold border border-brand-gold/30">✓ Earned</span>}
                    {!cert && isCompleted && <span className="badge bg-green-500/20 text-green-400 border border-green-500/30">Ready</span>}
                    {!cert && !isCompleted && <span className="badge bg-white/5 text-white/40 border border-white/10">In Progress</span>}
                  </div>

                  {cert ? (
                    /* Earned certificate */
                    <div className="space-y-3">
                      <div className="bg-black/20 rounded-xl p-4">
                        <div className="text-xs text-white/40 mb-1">Certificate ID</div>
                        <div className="font-mono text-brand-gold text-sm font-bold">{cert.certificateId}</div>
                        <div className="text-xs text-white/40 mt-2">
                          Issued: {format(new Date(cert.issuedAt), 'd MMMM yyyy')}
                        </div>
                      </div>

                      <div className="text-xs text-white/40 bg-white/3 rounded-lg p-3">
                        <span className="text-brand-gold">🔗</span> Verify at:{' '}
                        <a href={cert.verifyUrl} target="_blank" rel="noopener noreferrer"
                          className="text-brand-gold/70 hover:text-brand-gold underline break-all">
                          {cert.verifyUrl}
                        </a>
                      </div>

                      <button onClick={() => downloadCert(cert.certificateId)}
                        className="btn-gold w-full py-2.5 rounded-xl text-sm flex items-center justify-center gap-2">
                        ⬇ Download Certificate (PDF)
                      </button>
                    </div>
                  ) : isCompleted ? (
                    /* Ready to generate */
                    <div className="space-y-3">
                      <div className="bg-green-500/10 border border-green-500/20 rounded-xl p-3 text-xs text-green-400">
                        ✓ You&apos;ve completed this course! Generate your certificate now.
                      </div>
                      <button onClick={() => generateCert(course._id || course)}
                        disabled={isGenerating}
                        className="btn-gold w-full py-2.5 rounded-xl text-sm flex items-center justify-center gap-2">
                        {isGenerating ? <><Spinner size="sm" color="purple" /> Generating...</> : '🏆 Generate Certificate'}
                      </button>
                    </div>
                  ) : (
                    /* Still in progress */
                    <div className="space-y-3">
                      <div className="bg-white/3 rounded-xl p-3 text-xs text-white/50">
                        Complete at least 80% of live sessions to unlock your certificate.
                      </div>
                      <div className="h-1.5 bg-white/10 rounded-full">
                        <div className="h-full rounded-full bg-brand-gold/40" style={{ width:'30%' }} />
                      </div>
                      <p className="text-xs text-white/30 text-center">Keep attending sessions to earn your certificate</p>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {enrolledCourses.length === 0 && (
            <div className="col-span-2 text-center py-20 bg-glass rounded-2xl border border-white/5">
              <div className="text-5xl mb-4">🎓</div>
              <h3 className="font-display font-bold text-xl text-white mb-2">No Courses Enrolled</h3>
              <p className="text-white/40 text-sm mb-4">Enrol in a course to start earning certificates.</p>
              <a href="/#courses" className="btn-gold inline-block py-2.5 px-8 rounded-xl text-sm">Browse Courses</a>
            </div>
          )}
        </div>
      )}
    </DashboardLayout>
  );
}
