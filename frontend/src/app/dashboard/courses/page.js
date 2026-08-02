'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuthStore } from '@/lib/store';
import { studentsAPI, coursesAPI } from '@/lib/api';
import { DashboardLayout } from '../page';
import { Spinner, ProgressBar } from '@/components/shared';
import { format } from 'date-fns';

// ══ COURSES PAGE ═══════════════════════════════════════
export default function CoursesPage() {
  return <CoursesContent />;
}

function CoursesContent() {
  const { user } = useAuthStore();
  const [courses, setCourses]     = useState([]);
  const [progress, setProgress]   = useState({});
  const [loading, setLoading]     = useState(true);

  useEffect(() => {
    loadCourses();
  }, []);

  const loadCourses = async () => {
    try {
      // Get student's enrolled courses with progress
      const { data } = await studentsAPI.dashboard();

      // Extract courses from progresses (already populated with basic info)
      const coursesFromProgress = data.progresses?.map(p => p.course).filter(Boolean) || [];
      setCourses(coursesFromProgress);

      // Convert progresses array to progress object keyed by course ID
      const progressObj = {};
      data.progresses?.forEach(p => {
        progressObj[p.course._id] = p;
      });
      setProgress(progressObj);
    } catch (error) {
      console.error('Failed to load courses:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout activePage="courses">
        <div className="flex items-center justify-center min-h-96">
          <Spinner size="lg" color="gold" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout activePage="courses">
      <div className="mb-8">
        <h1 className="font-display font-bold text-3xl text-white">📚 My Courses</h1>
        <p className="text-white/50 mt-1">Your enrolled courses and learning progress.</p>
      </div>

      {courses.length === 0 ? (
        <div className="text-center py-16">
          <div className="text-6xl mb-4">📚</div>
          <h3 className="font-display font-bold text-xl text-white mb-2">No Courses Yet</h3>
          <p className="text-white/50 mb-6">You haven't enrolled in any courses yet.</p>
          <Link href="/" className="btn-gold text-sm py-3 px-6 rounded-xl">
            Browse Courses →
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {courses.map(course => {
            const courseProgress = progress[course._id] || {};
            const completionPercent = courseProgress.percentComplete || 0;

            return (
              <div key={course._id} className="bg-glass rounded-2xl border border-white/5 overflow-hidden hover:border-brand-gold/30 transition-all group">
                {/* Header */}
                <div className="p-6 pb-4">
                  <div className="flex items-start justify-between mb-3">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl border-2 ${
                      course.color ? `border-[${course.color}] bg-[${course.color}]/10` : 'border-brand-gold bg-brand-gold/10'
                    }`}>
                      {course.icon || '📚'}
                    </div>
                    <div className="text-right">
                      <div className="text-xs text-white/40 uppercase tracking-wide">Course</div>
                      <div className="text-sm font-semibold text-white">{course.title}</div>
                    </div>
                  </div>

                  {/* Progress */}
                  <div className="mb-4">
                    <div className="flex justify-between text-sm mb-2">
                      <span className="text-white/60">Progress</span>
                      <span className="text-brand-gold font-semibold">{completionPercent}%</span>
                    </div>
                    <ProgressBar value={completionPercent} color="#c9a227" />
                  </div>

                  {/* Instructor */}
                  {course.instructor && (
                    <div className="mb-4 p-3 bg-white/3 rounded-lg border border-white/5">
                      <div className="text-xs text-white/40 uppercase tracking-wide mb-1">Instructor</div>
                      <div className="text-sm font-semibold text-white">{course.instructor}</div>
                      <div className="text-xs text-white/60">Course Instructor</div>
                    </div>
                  )}

                  {/* Stats */}
                  <div className="grid grid-cols-2 gap-3 mb-4">
                    <div className="text-center p-2 bg-white/3 rounded-lg">
                      <div className="text-lg font-bold text-brand-gold">{courseProgress.sessionsAttended || 0}</div>
                      <div className="text-xs text-white/50">Sessions</div>
                    </div>
                    <div className="text-center p-2 bg-white/3 rounded-lg">
                      <div className="text-lg font-bold text-brand-gold">{courseProgress.recordingsWatched || 0}</div>
                      <div className="text-xs text-white/50">Recordings</div>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="px-6 pb-6">
                  <div className="flex gap-2">
                    <Link href={`/dashboard/sessions?course=${course._id}`}
                      className="flex-1 btn-ghost text-xs py-2.5 text-center rounded-lg">
                      View Sessions
                    </Link>
                    <Link href={`/dashboard/recordings?course=${course._id}`}
                      className="flex-1 btn-gold text-xs py-2.5 text-center rounded-lg">
                      Watch Recordings
                    </Link>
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