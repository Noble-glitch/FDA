'use client';
import { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import { recordingsAPI } from '@/lib/api';
import { DashboardLayout } from '../page';
import { Spinner } from '@/components/shared';
import { format } from 'date-fns';

export default function RecordingsPage() {
  const { user, token } = useAuthStore();
  const params     = useSearchParams();
  const courseId   = params.get('course');
  const [recordings, setRecordings] = useState([]);
  const [playing, setPlaying]       = useState(null);
  const [loading, setLoading]       = useState(true);
  const [groupedByCourse, setGrouped] = useState({});
  const videoRef = useRef(null);

  useEffect(() => {
    const courses = user?.enrolledCourses || [];
    if (!courses.length) { setLoading(false); return; }

    const targets = courseId ? [{ _id: courseId }] : courses;

    Promise.all(targets.map(c =>
      recordingsAPI.byCourse(c._id || c).then(r => r.data.recordings)
        .catch(() => [])
    )).then(results => {
      const all = results.flat();
      setRecordings(all);

      // Group by course
      const grouped = {};
      all.forEach(r => {
        const cTitle = r.session?.course?.title || 'Course';
        if (!grouped[cTitle]) grouped[cTitle] = [];
        grouped[cTitle].push(r);
      });
      setGrouped(grouped);
      setLoading(false);
    });
  }, [courseId]);

  // Prevent right-click on video area
  const handleContextMenu = e => e.preventDefault();

  function playRecording(rec) {
    setPlaying(rec);
    setTimeout(() => {
      if (videoRef.current) {
        videoRef.current.load();
        videoRef.current.play().catch(() => {});
      }
    }, 100);
  }

  const streamUrl = (recId) =>
    `${process.env.NEXT_PUBLIC_API_URL}/recordings/stream/${recId}`;

  return (
    <DashboardLayout activePage="recordings">
      <div className="mb-8">
        <h1 className="font-display font-bold text-3xl text-white">📹 Recorded Sessions</h1>
        <p className="text-white/50 mt-1">Catch up on past live classes. Streaming only — no downloads.</p>
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><Spinner size="lg" /></div>
      ) : recordings.length === 0 ? (
        <div className="text-center py-20 bg-glass rounded-2xl border border-white/5">
          <div className="text-5xl mb-4">🎬</div>
          <h3 className="font-display font-bold text-xl text-white mb-2">No Recordings Yet</h3>
          <p className="text-white/40 text-sm">Recordings are uploaded after each live session.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Recording list */}
          <div className="lg:col-span-1 space-y-6">
            {Object.entries(groupedByCourse).map(([courseTitle, recs]) => (
              <div key={courseTitle}>
                <h3 className="font-display font-semibold text-white/70 text-xs uppercase tracking-widest mb-3 px-1">{courseTitle}</h3>
                <div className="space-y-2">
                  {recs.map(rec => (
                    <button key={rec._id}
                      onClick={() => playRecording(rec)}
                      className={`w-full text-left p-4 rounded-xl border transition-all ${
                        playing?._id === rec._id
                          ? 'bg-brand-gold/10 border-brand-gold/30'
                          : 'bg-white/3 border-white/5 hover:bg-white/5 hover:border-white/10'
                      }`}>
                      <div className="flex items-start gap-3">
                        <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 text-sm
                          ${playing?._id === rec._id ? 'bg-brand-gold text-brand-purple' : 'bg-white/5 text-white/60'}`}>
                          {playing?._id === rec._id ? '▶' : '▷'}
                        </div>
                        <div className="min-w-0">
                          <div className="font-semibold text-white text-sm leading-tight truncate">{rec.title}</div>
                          <div className="text-white/40 text-xs mt-1">
                            {rec.session?.scheduledAt ? format(new Date(rec.session.scheduledAt), 'd MMM yyyy') : ''}
                            {rec.duration && ` · ${rec.duration}`}
                          </div>
                          {rec.session?.week && (
                            <span className="badge bg-white/5 text-white/50 mt-1">Week {rec.session.week}</span>
                          )}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Video player */}
          <div className="lg:col-span-2">
            {playing ? (
              <div className="sticky top-6">
                <div className="bg-black rounded-2xl overflow-hidden border border-white/10"
                  onContextMenu={handleContextMenu}>
                  {/* Secure video — no download controls */}
                  <video
                    ref={videoRef}
                    className="w-full aspect-video"
                    controls
                    controlsList="nodownload nofullscreen noremoteplayback"
                    disablePictureInPicture
                    onContextMenu={handleContextMenu}
                    style={{ outline: 'none' }}
                  >
                    <source
                      src={streamUrl(playing._id)}
                      type={playing.mimeType || 'video/mp4'}
                    />
                    {/* Auth via URL token param as fallback */}
                    Your browser does not support video playback.
                  </video>
                </div>

                <div className="mt-4 p-4 bg-glass rounded-xl border border-white/5">
                  <h3 className="font-display font-bold text-white text-lg">{playing.title}</h3>
                  <div className="flex items-center gap-3 mt-2 text-sm text-white/50">
                    {playing.session?.week && <span>Week {playing.session.week}</span>}
                    {playing.duration && <><span>·</span><span>{playing.duration}</span></>}
                    {playing.session?.scheduledAt && (
                      <><span>·</span><span>{format(new Date(playing.session.scheduledAt), 'EEEE, d MMMM yyyy')}</span></>
                    )}
                  </div>
                  <div className="mt-3 flex items-center gap-2 text-xs text-white/30 bg-white/3 rounded-lg p-2.5">
                    <span>🔒</span>
                    <span>This recording is for enrolled students only. Streaming only — downloads are not permitted.</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="h-64 lg:h-80 bg-white/3 rounded-2xl border border-white/5 flex flex-col items-center justify-center text-center sticky top-6">
                <div className="text-4xl mb-3">▷</div>
                <h3 className="font-display font-bold text-white text-lg mb-1">Select a Recording</h3>
                <p className="text-white/40 text-sm">Choose a session from the list to start watching</p>
              </div>
            )}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
