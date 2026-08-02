'use client';
import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Navbar, Footer, Spinner } from '@/components/shared';
import { coursesAPI } from '@/lib/api';
import { useAuthStore } from '@/lib/store';

export default function CourseDetailsPage() {
  const { slug } = useParams();
  const router = useRouter();
  const { user, isLoggedIn } = useAuthStore();
  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!slug) return;

    coursesAPI.getOne(slug)
      .then(({ data }) => {
        setCourse(data.course);
        setLoading(false);
        setError(null);
      })
      .catch((err) => {
        console.error('Error fetching course:', err);
        setError(err.message || 'Failed to load course details');
        setLoading(false);
      });
  }, [slug]);

  function handleEnrol() {
    if (!isLoggedIn()) {
      // Store the selected course so registration page can pre-select it
      sessionStorage.setItem('selectedCourseId', course._id);
      router.push('/register');
      return;
    }

    // If logged in, go to payment page
    sessionStorage.setItem('selectedCourseId', course._id);
    router.push('/payment');
  }

  if (loading) {
    return (
      <div className="min-h-screen grain flex items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  if (error || !course) {
    return (
      <div className="min-h-screen grain">
        <Navbar />
        <div className="pt-24 pb-16 max-w-4xl mx-auto px-6 text-center">
          <h1 className="font-display font-bold text-4xl text-white mb-4">Course Not Found</h1>
          <p className="text-white/50 mb-8">{error || 'The course you\'re looking for doesn\'t exist.'}</p>
          <button onClick={() => router.push('/courses')} className="btn-gold">
            View All Courses
          </button>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen grain">
      <Navbar />

      <div className="pt-24 pb-16 max-w-7xl mx-auto px-6">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 bg-glass rounded-full px-4 py-1.5 mb-6">
            <span className="text-brand-gold text-xs font-semibold tracking-wide">COURSE DETAILS</span>
          </div>
          <div className="text-6xl mb-4">{course.icon}</div>
          <h1 className="font-display font-bold text-4xl lg:text-5xl text-white mb-4">
            {course.title}
          </h1>
          <p className="text-white/60 text-lg max-w-2xl mx-auto mb-8">
            {course.description}
          </p>

          {/* Course stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 max-w-2xl mx-auto mb-8">
            <div className="bg-glass rounded-xl p-4 border border-white/5">
              <div className="font-display font-bold text-brand-gold text-2xl">₦{course.price?.toLocaleString()}</div>
              <div className="text-white/40 text-sm">Course Fee</div>
            </div>
            <div className="bg-glass rounded-xl p-4 border border-white/5">
              <div className="font-display font-bold text-brand-gold text-2xl">{course.duration}</div>
              <div className="text-white/40 text-sm">Duration</div>
            </div>
            <div className="bg-glass rounded-xl p-4 border border-white/5">
              <div className="font-display font-bold text-brand-gold text-2xl">Live</div>
              <div className="text-white/40 text-sm">Sessions</div>
            </div>
            <div className="bg-glass rounded-xl p-4 border border-white/5">
              <div className="font-display font-bold text-brand-gold text-2xl">Certificate</div>
              <div className="text-white/40 text-sm">Included</div>
            </div>
          </div>

          <button
            onClick={handleEnrol}
            className="btn-gold text-lg py-4 px-8 rounded-xl hover:scale-105 transition-transform"
          >
            {isLoggedIn() ? 'Enrol Now' : 'Get Started'} → ₦{course.price?.toLocaleString()}
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
          {/* Main content */}
          <div className="lg:col-span-2 space-y-8">
            {/* What you'll learn */}
            <div className="bg-glass rounded-2xl border border-white/5 p-8">
              <h2 className="font-display font-bold text-2xl text-white mb-6">What You'll Learn</h2>
              <ul className="space-y-3">
                {course.highlights?.map((highlight, i) => (
                  <li key={i} className="flex items-start gap-3">
                    <span className="text-brand-gold text-lg mt-0.5">✦</span>
                    <span className="text-white/80">{highlight}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Curriculum */}
            {course.curriculum && course.curriculum.length > 0 && (
              <div className="bg-glass rounded-2xl border border-white/5 p-8">
                <h2 className="font-display font-bold text-2xl text-white mb-6">Course Curriculum</h2>
                <div className="space-y-6">
                  {course.curriculum.map((week, i) => (
                    <div key={i} className="border-l-2 border-brand-gold/30 pl-6">
                      <h3 className="font-display font-bold text-white text-lg mb-3">
                        Week {week.week}: {week.title}
                      </h3>
                      <ul className="space-y-2">
                        {week.topics?.map((topic, j) => (
                          <li key={j} className="flex items-center gap-2 text-white/70">
                            <span className="w-1.5 h-1.5 rounded-full bg-brand-gold/50"></span>
                            {topic}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Market Demand & Ranking */}
            <div className="bg-glass rounded-2xl border border-white/5 p-8">
              <h2 className="font-display font-bold text-2xl text-white mb-6">Market Demand & Career Impact</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="text-center">
                  <div className="text-4xl mb-2">📈</div>
                  <div className="font-display font-bold text-brand-gold text-3xl mb-2">High Demand</div>
                  <p className="text-white/60 text-sm">
                    This skill is in high demand across industries including tech, finance, marketing, and consulting.
                  </p>
                </div>
                <div className="text-center">
                  <div className="text-4xl mb-2">💼</div>
                  <div className="font-display font-bold text-brand-gold text-3xl mb-2">Top Rated</div>
                  <p className="text-white/60 text-sm">
                    Rated among the top digital skills for career advancement and salary growth potential.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Instructor */}
            <div className="bg-glass rounded-2xl border border-white/5 p-6">
              <h3 className="font-display font-bold text-lg text-white mb-4">Your Instructor</h3>
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-brand-gold/20 flex items-center justify-center">
                  <span className="text-brand-gold font-bold text-lg">E</span>
                </div>
                <div>
                  <div className="font-semibold text-white">{course.instructor}</div>
                  <div className="text-white/50 text-sm">Expert Instructor</div>
                </div>
              </div>
            </div>

            {/* Enrolment benefits */}
            <div className="bg-glass rounded-2xl border border-white/5 p-6">
              <h3 className="font-display font-bold text-lg text-white mb-4">What You Get</h3>
              <ul className="space-y-3">
                <li className="flex items-center gap-3 text-white/80 text-sm">
                  <span className="text-green-400">✓</span>
                  2 weeks of live expert training
                </li>
                <li className="flex items-center gap-3 text-white/80 text-sm">
                  <span className="text-green-400">✓</span>
                  Recorded sessions for review
                </li>
                <li className="flex items-center gap-3 text-white/80 text-sm">
                  <span className="text-green-400">✓</span>
                  Certificate of completion
                </li>
                <li className="flex items-center gap-3 text-white/80 text-sm">
                  <span className="text-green-400">✓</span>
                  Access to community forum
                </li>
                <li className="flex items-center gap-3 text-white/80 text-sm">
                  <span className="text-green-400">✓</span>
                  Job-ready portfolio projects
                </li>
              </ul>
            </div>

            {/* CTA */}
            <button
              onClick={handleEnrol}
              className="w-full py-4 px-6 rounded-xl font-display font-bold text-lg transition-all duration-200 hover:scale-105"
              style={{
                background: course.color,
                color: '#fff',
              }}
            >
              Enrol Now → ₦{course.price?.toLocaleString()}
            </button>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}