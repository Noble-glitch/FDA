'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Navbar, Footer, CourseCard, Spinner } from '@/components/shared';
import { coursesAPI } from '@/lib/api';

export default function CoursesPage() {
  const router = useRouter();
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    coursesAPI.getAll()
      .then(({ data }) => {
        setCourses(data.courses || []);
        setLoading(false);
        setError(null);
      })
      .catch((err) => {
        console.error('Error fetching courses:', err);
        setError(err.message || 'Failed to load courses');
        setCourses([]);
        setLoading(false);
      });
  }, []);

  function handleEnrol(course) {
    // Store the selected course so registration page can pre-select it
    sessionStorage.setItem('selectedCourseId', course._id);
    router.push('/register');
  }

  return (
    <div className="min-h-screen grain">
      <Navbar />

      <div className="pt-24 pb-16 max-w-7xl mx-auto px-6">
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 bg-glass rounded-full px-4 py-1.5 mb-4">
            <span className="text-brand-gold text-xs font-semibold tracking-wide">OUR PROGRAMMES</span>
          </div>
          <h1 className="font-display font-bold text-4xl lg:text-5xl text-white mb-4">
            Choose Your <span className="text-gradient-gold">Course</span>
          </h1>
          <p className="text-white/50 max-w-xl mx-auto">
            Select the courses that align with your career goals. Each course costs ₦50,000 and runs for 2 intensive weeks.
          </p>
        </div>

        {loading ? (
          <div className="flex justify-center py-20"><Spinner size="lg" /></div>
        ) : error ? (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-6 text-center">
            <h3 className="font-semibold text-red-400 mb-2">Error Loading Courses</h3>
            <p className="text-red-300/70 mb-4">{error}</p>
            <p className="text-white/50 text-sm">Please ensure the backend API is running on http://localhost:5001</p>
          </div>
        ) : courses.length === 0 ? (
          <div className="rounded-xl border border-white/10 bg-white/5 p-6 text-center">
            <p className="text-white/50">No courses available at the moment.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {courses.map(course => (
              <CourseCard key={course._id} course={course} onEnrol={handleEnrol} />
            ))}
          </div>
        )}
      </div>

      <Footer />
    </div>
  );
}