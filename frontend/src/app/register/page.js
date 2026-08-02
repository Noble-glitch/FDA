'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { Navbar, Footer, Spinner } from '@/components/shared';
import { authAPI, coursesAPI } from '@/lib/api';

export default function RegisterPage() {
  const router = useRouter();
  const [courses, setCourses] = useState([]);
  const [selectedCourses, setSelectedCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    countryCode: '+234', // Default to Nigeria
    password: '',
    confirmPassword: '',
    avatar: null,
    avatarPath: null
  });

  useEffect(() => {
    coursesAPI.getAll()
      .then(({ data }) => {
        setCourses(data.courses || []);
        
        // Check if a course was pre-selected from the courses page
        const selectedCourseId = sessionStorage.getItem('selectedCourseId');
        if (selectedCourseId) {
          const preSelectedCourse = data.courses.find(c => c._id === selectedCourseId);
          if (preSelectedCourse) {
            setSelectedCourses([preSelectedCourse]);
          }
          // Clear the selection after using it
          sessionStorage.removeItem('selectedCourseId');
        }
        
        setLoading(false);
        setError(null);
      })
      .catch((err) => {
        console.error('Error fetching courses:', err);
        setError('Failed to load courses. Please try again.');
        setCourses([]);
        setLoading(false);
      });
  }, []);

  // Upload avatar when selected
  useEffect(() => {
    if (form.avatar) {
      const uploadAvatar = async () => {
        const formData = new FormData();
        formData.append('avatar', form.avatar);
        try {
          const response = await fetch('/api/payments/upload-avatar', {
            method: 'POST',
            body: formData,
          });
          const data = await response.json();
          if (data.avatarPath) {
            setForm(prev => ({ ...prev, avatarPath: data.avatarPath }));
          }
        } catch (err) {
          console.error('Avatar upload failed:', err);
        }
      };
      uploadAvatar();
    }
  }, [form.avatar]);

  function toggleCourse(course) {
    setSelectedCourses(prev =>
      prev.find(c => c._id === course._id)
        ? prev.filter(c => c._id !== course._id)
        : [...prev, course]
    );
  }

  // Calculate total price with discount for multiple courses
  function calculateTotalPrice() {
    const basePrice = selectedCourses.length * 50000;
    const discount = selectedCourses.length > 1 ? basePrice * 0.1 : 0; // 10% discount for 2+ courses
    return basePrice - discount;
  }

  function calculateDiscount() {
    const basePrice = selectedCourses.length * 50000;
    return selectedCourses.length > 1 ? basePrice * 0.1 : 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.name || !form.email || !form.phone || !form.password || !form.confirmPassword) {
      toast.error('Please fill in all required fields');
      return;
    }
    if (form.password.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }
    if (form.password !== form.confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }
    if (selectedCourses.length === 0) {
      toast.error('Please select at least one course');
      return;
    }

    setSubmitting(true);
    try {
      await authAPI.register({
        name: form.name,
        email: form.email,
        password: form.password,
        phone: form.phone,
        countryCode: form.countryCode,
      });

      toast.success('Registration received! Check your email for a verification link.');

      const registrationData = {
        name: form.name,
        email: form.email,
        phone: form.phone,
        countryCode: form.countryCode,
        courseIds: selectedCourses.map(c => c._id),
        courses: selectedCourses,
        totalPrice: calculateTotalPrice(),
        discount: calculateDiscount(),
        avatarPath: form.avatarPath
      };
      sessionStorage.setItem('registrationData', JSON.stringify(registrationData));
      router.push('/payment');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center grain">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="min-h-screen grain">
      <Navbar />

      <div className="pt-24 pb-16 max-w-4xl mx-auto px-6">
        <div className="text-center mb-12">
          <h1 className="font-display font-bold text-4xl text-white mb-4">
            Enrol in Your <span className="text-gradient-gold">Courses</span>
          </h1>
          <p className="text-white/50">
            Fill in your details and select the courses you'd like to enrol in.
          </p>
        </div>

        {error && (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 mb-6">
            <p className="text-red-400">{error}</p>
          </div>
        )}

        <div className="bg-glass rounded-2xl border border-white/5 p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Personal Information */}
            <div>
              <h3 className="font-display font-semibold text-white text-lg mb-4">Personal Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-white/70 text-sm mb-2">Full Name *</label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm(prev => ({ ...prev, name: e.target.value }))}
                    className="input-dark w-full"
                    placeholder="Enter your full name"
                    required
                  />
                </div>
                <div>
                  <label className="block text-white/70 text-sm mb-2">Email Address *</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm(prev => ({ ...prev, email: e.target.value }))}
                    className="input-dark w-full"
                    placeholder="Enter your email"
                    required
                  />
                </div>
              </div>
              <div className="mt-4">
                <label className="block text-white/70 text-sm mb-2">Phone Number *</label>
                <div className="flex gap-2">
                  <select
                    value={form.countryCode}
                    onChange={(e) => setForm(prev => ({ ...prev, countryCode: e.target.value }))}
                    className="input-dark w-1/2 text-black bg-white hover:bg-blue-600 hover:text-white focus:bg-blue-600 focus:text-white"
                  >
                    <option value="+1">🇺🇸 +1 (US)</option>
                    <option value="+44">🇬🇧 +44 (UK)</option>
                    <option value="+234">🇳🇬 +234 (NG)</option>
                    <option value="+233">🇬🇭 +233 (GH)</option>
                    <option value="+27">🇿🇦 +27 (ZA)</option>
                    <option value="+254">🇰🇪 +254 (KE)</option>
                    <option value="+256">🇺🇬 +256 (UG)</option>
                    <option value="+250">🇷🇼 +250 (RW)</option>
                    <option value="+255">🇹🇿 +255 (TZ)</option>
                    <option value="+260">🇿🇲 +260 (ZM)</option>
                    <option value="+263">🇿🇼 +263 (ZW)</option>
                  </select>
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={(e) => setForm(prev => ({ ...prev, phone: e.target.value }))}
                    className="input-dark w-1/2 min-w-0"
                    placeholder="Enter your phone number"
                    required
                  />
                </div>
              </div>
              <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-white/70 text-sm mb-2">Password *</label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={form.password}
                      onChange={(e) => setForm(prev => ({ ...prev, password: e.target.value }))}
                      className="input-dark w-full pr-12"
                      placeholder="Create a password"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(prev => !prev)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white text-sm"
                    >
                      {showPassword ? 'Hide' : 'Show'}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-white/70 text-sm mb-2">Confirm Password *</label>
                  <div className="relative">
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      value={form.confirmPassword}
                      onChange={(e) => setForm(prev => ({ ...prev, confirmPassword: e.target.value }))}
                      className="input-dark w-full pr-12"
                      placeholder="Confirm password"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(prev => !prev)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white text-sm"
                    >
                      {showConfirmPassword ? 'Hide' : 'Show'}
                    </button>
                  </div>
                </div>
              </div>

              <div className="mt-4">
                <label className="block text-white/70 text-sm mb-2">Profile Picture</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setForm(prev => ({ ...prev, avatar: e.target.files[0] }))}
                  className="input-dark w-full file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-brand-gold/20 file:text-brand-gold hover:file:bg-brand-gold/30"
                />
                <p className="text-white/40 text-xs mt-1">Optional. Upload a profile picture (max 5MB)</p>
              </div>
            </div>

            {/* Course Selection */}
            <div>
              <h3 className="font-display font-semibold text-white text-lg mb-4">Select Courses</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {courses.map(course => (
                  <div
                    key={course._id}
                    onClick={() => toggleCourse(course)}
                    className={`cursor-pointer rounded-xl border p-4 transition-all ${
                      selectedCourses.find(c => c._id === course._id)
                        ? 'border-brand-gold bg-brand-gold/10'
                        : 'border-white/10 bg-white/5 hover:bg-white/10'
                    }`}
                  >
                    <div className="flex items-center gap-3 mb-2">
                      <input
                        type="checkbox"
                        checked={!!selectedCourses.find(c => c._id === course._id)}
                        onChange={() => toggleCourse(course)}
                        className="w-4 h-4 text-brand-gold bg-transparent border-white/20 rounded focus:ring-brand-gold"
                      />
                      <span className="text-2xl">{course.icon}</span>
                    </div>
                    <h4 className="font-semibold text-white text-sm mb-1">{course.title}</h4>
                    <p className="text-white/60 text-xs mb-2">{course.shortDesc}</p>
                    <div className="text-brand-gold font-semibold text-sm">₦{course.price?.toLocaleString()}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Summary */}
            {selectedCourses.length > 0 && (
              <div className="bg-brand-dark-2 rounded-xl p-4 border border-white/5">
                <h4 className="font-display font-semibold text-white mb-2">Order Summary</h4>
                <div className="space-y-1 mb-3">
                  {selectedCourses.map(course => (
                    <div key={course._id} className="flex justify-between text-sm">
                      <span className="text-white/70">{course.title}</span>
                      <span className="text-brand-gold">₦{course.price?.toLocaleString()}</span>
                    </div>
                  ))}
                </div>
                {selectedCourses.length > 1 && (
                  <div className="flex justify-between text-sm text-green-400 mb-1">
                    <span>Multi-course discount (10%)</span>
                    <span>-₦{calculateDiscount().toLocaleString()}</span>
                  </div>
                )}
                <div className="flex justify-between font-semibold border-t border-white/10 pt-2">
                  <span className="text-white">Total</span>
                  <span className="text-brand-gold">₦{calculateTotalPrice().toLocaleString()}</span>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full btn-gold py-4 rounded-xl font-display font-semibold text-lg disabled:opacity-50"
            >
              {submitting ? 'Processing...' : `Proceed to Payment — ₦${calculateTotalPrice().toLocaleString()}`}
            </button>

            <div className="mt-5 text-center">
              <p className="text-white/50 text-sm">
                Already have an account?{' '}
                <a href="/login" className="text-brand-gold hover:text-white font-semibold">
                  Student Login →
                </a>
              </p>
            </div>
          </form>
        </div>
      </div>

      <Footer />
    </div>
  );
}