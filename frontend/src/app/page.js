'use client';
import { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { Navbar, Footer, CourseCard, Spinner } from '@/components/shared';
import { coursesAPI, paymentsAPI, testimonialsAPI } from '@/lib/api';
import { useAuthStore } from '@/lib/store';

// Preloader component
function PagePreloader() {
  return (
    <div className="fixed inset-0 z-50 bg-brand-dark flex items-center justify-center">
      <div className="text-center">
        <div className="relative mb-8">
          <div className="w-16 h-16 border-4 border-brand-gold/20 border-t-brand-gold rounded-full animate-spin mx-auto"></div>
            <div className="absolute inset-0 flex items-center justify-center">
                <Image src="/logo.png" alt="FirstLine Digital Academy" width={32} height={32} className="object-contain" />
              </div>
        </div>
        <h2 className="font-display font-bold text-xl text-white mb-2">FirstLine Digital Academy</h2>
        <p className="text-white/50 text-sm">Loading your learning experience...</p>
      </div>
    </div>
  );
}

// Course grid component with loading state
function CourseGrid({ courses, selected, loading, onCourseSelect }) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {[...Array(5)].map((_, i) => (
          <CourseSkeleton key={i} />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {courses.map(course => (
        <div key={course._id} className={`relative cursor-pointer transition-all duration-200 hover:scale-105 ${selected.find(c=>c._id===course._id) ? 'ring-2 ring-brand-gold rounded-2xl' : ''}`}>
          {selected.find(c => c._id === course._id) && (
            <div className="absolute -top-2 -right-2 z-10 w-6 h-6 bg-brand-gold rounded-full flex items-center justify-center text-brand-purple text-xs font-bold animate-bounce">✓</div>
          )}
          <CourseCard course={course} onEnrol={onCourseSelect} />
        </div>
      ))}
    </div>
  );
}

const STATS = [
  { value: '5', label: 'Courses', icon: '📚' },
  { value: '2-Week', label: 'Live Programmes', icon: '🎯' },
  { value: '100%', label: 'Live Sessions', icon: '🎓' },
  { value: '₦50k', label: 'Per Course', icon: '💰' },
];

const FAQS = [
  { q: 'Are the classes live or pre-recorded?', a: 'All our programmes are delivered live via Google Meet. Sessions are recorded and available for enrolled students to replay at any time.' },
  { q: 'What happens after I pay?', a: 'Immediately after successful payment, your student account is automatically created and you receive an email with your login credentials and course access details.' },
  { q: 'Can I enrol in multiple courses?', a: 'Yes! You can enrol in 1, 2, 3, 4, or all 5 courses. Each course costs ₦50,000 — pricing scales linearly with no hidden fees.' },
  { q: 'How do I get my certificate?', a: 'Upon attending at least 80% of your live sessions, your certificate becomes available to download from your dashboard — complete with a QR code for instant verification.' },
  { q: 'What if I miss a session?', a: 'All live sessions are recorded and uploaded to your dashboard within 24 hours. You can catch up at your convenience.' },
  { q: 'Do I need prior experience?', a: 'Our courses are designed to be accessible to beginners while providing enough depth for intermediate learners to grow significantly.' },
];

export default function HomePage() {
  const router = useRouter();
  const { user, isLoggedIn } = useAuthStore();
  const [hasMounted, setHasMounted] = useState(false);
  const [courses, setCourses]         = useState([]);
  const [selected, setSelected]       = useState([]);
  const [loading, setLoading]         = useState(true);
  const [pageLoading, setPageLoading] = useState(true);
  const [paying, setPaying]           = useState(false);
  const [showCheckout, setShowCheckout] = useState(false);
  const [checkoutData, setCheckoutData] = useState({ name:'', email:'', phone:'' });
  const [openFaq, setOpenFaq]         = useState(null);
  const [testimonials, setTestimonials] = useState([]);
  const coursesRef = useRef(null);

  useEffect(() => {
    let isMounted = true;

    const loadCourses = async () => {
      try {
        const [coursesRes, testimonialsRes] = await Promise.all([
          coursesAPI.getAll(),
          testimonialsAPI.getAll(),
        ]);
        if (isMounted) {
          setCourses(coursesRes.data.courses);
          setTestimonials(testimonialsRes.data.testimonials || []);
          setLoading(false);
        }
      } catch (error) {
        console.error('Failed to load courses:', error.message);
        if (isMounted) {
          setLoading(false);
          toast.error('Failed to load courses. Please refresh the page.');
        }
      }
    };

    // Small delay to prevent layout shift
    const timer = setTimeout(loadCourses, 100);

    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    setHasMounted(true);
  }, []);

  // Hide page preloader after initial load
  useEffect(() => {
    const timer = setTimeout(() => setPageLoading(false), 1500);
    return () => clearTimeout(timer);
  }, []);

  function toggleCourse(course) {
    setSelected(prev =>
      prev.find(c => c._id === course._id)
        ? prev.filter(c => c._id !== course._id)
        : [...prev, course]
    );
  }

  function totalPrice() { return selected.length * 50000; }

  async function handleCheckout(e) {
    e.preventDefault();
    if (!selected.length) { toast.error('Please select at least one course'); return; }
    if (!checkoutData.name || !checkoutData.email) { toast.error('Name and email required'); return; }
    setPaying(true);
    try {
      const { data } = await paymentsAPI.initialize({
        ...checkoutData,
        courseIds: selected.map(c => c._id),
      });
      // Redirect to Paystack
      window.location.href = data.authorizationUrl;
    } catch (err) {
      toast.error(err.response?.data?.error || 'Payment initialization failed');
      setPaying(false);
    }
  }

  return (
    <>
      {pageLoading && <PagePreloader />}
      <div className={`min-h-screen grain transition-opacity duration-500 ${pageLoading ? 'opacity-0' : 'opacity-100'}`}>
        <Navbar />

        {/* ── HERO ──────────────────────────────────────────────── */}
        <section className="relative min-h-screen flex items-center pt-20 overflow-hidden">
        {/* Background orbs */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full blur-3xl opacity-20 animate-orb"
            style={{ background: 'radial-gradient(circle, #7C3AED, transparent)' }} />
          <div className="absolute bottom-1/4 right-1/4 w-80 h-80 rounded-full blur-3xl opacity-15 animate-orb"
            style={{ background: 'radial-gradient(circle, #d0006f, transparent)', animationDelay:'2s' }} />
          <div className="absolute top-1/2 right-1/3 w-64 h-64 rounded-full blur-3xl opacity-10 animate-orb"
            style={{ background: 'radial-gradient(circle, #00b4d8, transparent)', animationDelay:'4s' }} />
        </div>

        {/* Grid pattern */}
        <div className="absolute inset-0 opacity-5"
          style={{ backgroundImage: 'linear-gradient(#c9a227 1px, transparent 1px), linear-gradient(90deg, #c9a227 1px, transparent 1px)', backgroundSize: '60px 60px' }} />

        <div className="max-w-7xl mx-auto px-6 py-20 grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
          <div className="animate-slide-up">
            {/* Badge */}
            <div className="inline-flex items-center gap-2 bg-glass-gold rounded-full px-4 py-1.5 mb-6">
              <span className="w-2 h-2 rounded-full bg-brand-gold animate-pulse" />
              <span className="text-brand-gold text-xs font-semibold tracking-wide">LIVE TRAINING · NIGERIA'S #1 DIGITAL SKILLS ACADEMY</span>
            </div>

            <h1 className="font-display font-bold text-5xl lg:text-6xl xl:text-7xl leading-[1.05] mb-6">
              <span className="text-white">Master The</span><br />
              <span className="text-gradient-brand">Digital Skills</span><br />
              <span className="text-white">That Pay.</span>
            </h1>

            <p className="text-white/60 text-lg leading-relaxed mb-8 max-w-lg">
              Join live expert-led training in Data Analytics, AI Automation, Web Development, Graphic Design, and Content Strategy — delivered in intensive 2-week programmes.
            </p>

            {/* Tool Reviews & Resources */}
            <div className="bg-glass-gold/10 border border-brand-gold/20 rounded-xl p-4 mb-8 max-w-lg">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-brand-gold">📝</span>
                <span className="text-brand-gold text-sm font-semibold">TOOL REVIEWS & RESOURCES</span>
              </div>
              <p className="text-white/70 text-sm leading-relaxed">
                We publish comprehensive tool reviews, tutorials, and curated resources to help our community make informed decisions about the software and platforms they use in their careers.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-4">
              <Link href="#courses" className="btn-gold text-base py-4 px-8 rounded-xl">
                Explore Courses ↓
              </Link>
              {hasMounted ? (
                isLoggedIn() ? (
                  <Link href={user?.role === 'admin' ? '/admin' : '/dashboard'} className="btn-outline-gold text-base py-4 px-8 rounded-xl">
                    My Dashboard →
                  </Link>
                ) : (
                  <Link href="/login" className="btn-outline-gold text-base py-4 px-8 rounded-xl">
                    Student Login
                  </Link>
                )
              ) : (
                <button className="btn-outline-gold text-base py-4 px-8 rounded-xl opacity-0 pointer-events-none" aria-hidden="true" type="button">
                  Loading...
                </button>
              )}
            </div>

            {/* Stats row */}
            <div className="grid grid-cols-4 gap-4 mt-12 pt-8 border-t border-white/5">
              {STATS.map((s, i) => (
                <div key={i} className="text-center">
                  <div className="text-xl mb-1">{s.icon}</div>
                  <div className="font-display font-bold text-brand-gold text-lg">{s.value}</div>
                  <div className="text-white/40 text-xs">{s.label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Hero visual */}
          <div className="relative flex items-center justify-center animate-float">
            <div className="relative w-[36rem] h-[36rem] lg:w-[48rem] lg:h-[48rem]">
              <div className="absolute inset-0 rounded-full"
                style={{ background: 'conic-gradient(from 0deg, #c9a227, #d0006f, #00b4d8, #7C3AED, #c9a227)', filter:'blur(40px)', opacity:0.3, animation:'spin 8s linear infinite' }} />
              <div className="absolute inset-2 md:inset-4 flex items-center justify-center bg-transparent">
                <Image src="/logo.png" alt="FirstLine Digital Academy" width={380} height={380} className="object-contain" style={{ background: 'transparent' }} />
              </div>
            </div>

            {/* Floating tags */}
            {[
              { label:'Data Analytics', icon:'📊', pos:'top-2 left-1/2 transform -translate-x-1/2' },
                { label:'AI Automation',  icon:'🤖', pos:'top-4 right-4' },
                { label:'Web Dev',        icon:'💻', pos:'bottom-4 left-8' },
                { label:'Graphic Design', icon:'🎨', pos:'bottom-4 right-8' },
                { label:'Content Strategy', icon:'📝', pos:'top-6 left-6' },
                { label:'Live Classes',   icon:'🎓', pos:'top-1/2 right-1/3 transform -translate-y-1/2' },
              ].map((t, i) => (
                <div key={i} className={`absolute ${t.pos} bg-glass rounded-full px-2.5 py-1.5 text-[0.72rem] font-semibold text-white flex items-center gap-2 floating-orbit`}
                  style={{ animationDelay: `${i * 0.25}s` }}>
                  <span>{t.icon}</span>{t.label}
                </div>
              ))}
          </div>
        </div>
      </section>

      {/* ── MARQUEE ────────────────────────────────────────────── */}
      <div className="border-y border-white/5 py-4 overflow-hidden bg-brand-dark-2/50">
        <div className="flex animate-marquee whitespace-nowrap">
          {[...Array(3)].map((_, j) =>
            ['Data Analytics','AI Automation','Web Development','Graphic Design','Content Strategy','Live Sessions','2-Week Programmes','Certified Training','₦50,000 Per Course'].map((t, i) => (
              <span key={`${j}-${i}`} className="mx-8 text-sm text-white/30 font-medium uppercase tracking-widest">
                <span className="text-brand-gold mr-3">✦</span>{t}
              </span>
            ))
          )}
        </div>
      </div>

      {/* ── COURSES ─────────────────────────────────────────────── */}
      <section id="courses" ref={coursesRef} className="py-24 max-w-7xl mx-auto px-6">
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 bg-glass rounded-full px-4 py-1.5 mb-4">
            <span className="text-brand-gold text-xs font-semibold tracking-wide">OUR PROGRAMMES</span>
          </div>
          <h2 className="font-display font-bold text-4xl lg:text-5xl text-white mb-4">
            5 Courses. <span className="text-gradient-gold">₦50,000</span> Each.
          </h2>
          <p className="text-white/50 max-w-xl mx-auto">
            Choose one or enrol in all five. Each course runs for 2 intensive weeks of daily live sessions with expert instructors.
          </p>
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <div className="text-center">
              <Spinner size="lg" />
              <p className="text-white/50 mt-4">Loading courses...</p>
            </div>
          </div>
        ) : (
          <>
            {/* Selection cart bar */}
            {selected.length > 0 && (
              <div className="sticky top-20 z-40 mb-6 bg-brand-dark-2/95 backdrop-blur-xl border border-brand-gold/30 rounded-2xl p-4 flex items-center justify-between animate-slide-down">
                <div>
                  <div className="text-sm text-white/70">
                    {selected.length} course{selected.length > 1 ? 's' : ''} selected
                  </div>
                  <div className="font-display font-bold text-brand-gold text-xl">
                    Total: ₦{totalPrice().toLocaleString()}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex flex-wrap gap-1">
                    {selected.map(c => (
                      <span key={c._id} className="text-xs bg-white/5 border border-white/10 rounded-full px-2 py-0.5 text-white/70 animate-fade-in">
                        {c.title}
                      </span>
                    ))}
                  </div>
                  <button onClick={() => setShowCheckout(true)}
                    className="btn-gold text-sm py-2.5 px-6 rounded-xl whitespace-nowrap hover:scale-105 transition-transform">
                    Proceed to Pay →
                  </button>
                </div>
              </div>
            )}

            <CourseGrid
              courses={courses}
              selected={selected}
              loading={loading}
              onCourseSelect={toggleCourse}
            />

            {/* Pricing info */}
            <div id="pricing" className="mt-12 bg-glass rounded-2xl border border-white/5 p-8 grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
              {[[1,'₦50,000'],[2,'₦100,000'],[3,'₦150,000'],['All 5','₦250,000']].map(([n, p]) => (
                <div key={n} className={`p-4 rounded-xl transition-all hover:scale-105 ${selected.length === n || (n==='All 5' && selected.length===5) ? 'bg-brand-gold/10 border border-brand-gold/30' : 'border border-white/5'}`}>
                  <div className="font-display font-bold text-2xl text-brand-gold">{p}</div>
                  <div className="text-white/50 text-sm mt-1">{n} Course{n!==1?'s':''}</div>
                </div>
              ))}
            </div>
          </>
        )}
      </section>

      {/* ── HOW IT WORKS ──────────────────────────────────────── */}
      <section id="about" className="py-24 bg-brand-dark-2/50 border-y border-white/5">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="font-display font-bold text-4xl text-white mb-4">How It Works</h2>
            <p className="text-white/50 max-w-lg mx-auto">From enrolment to certification in 4 simple steps</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            {[
              { step:'01', icon:'🎯', title:'Choose & Pay', desc:'Select your course(s) and complete secure payment via Paystack.' },
              { step:'02', icon:'📧', title:'Instant Access', desc:'Your account is automatically created. Login details sent to your email immediately.' },
              { step:'03', icon:'🎓', title:'Attend Live', desc:'Join daily live sessions on Google Meet with expert instructors for 2 weeks.' },
              { step:'04', icon:'🏆', title:'Get Certified', desc:'Complete 80% attendance, download your certificate with QR verification code.' },
            ].map((s, i) => (
              <div key={i} className="relative text-center group">
                {i < 3 && <div className="hidden md:block absolute top-8 left-full w-full h-px border-t border-dashed border-white/10 z-0" />}
                <div className="relative z-10">
                  <div className="text-4xl mb-4 group-hover:scale-110 transition-transform">{s.icon}</div>
                  <div className="text-brand-gold/30 font-display font-bold text-5xl absolute -top-2 left-1/2 -translate-x-1/2 select-none">{s.step}</div>
                  <h3 className="font-display font-bold text-white text-lg mb-2">{s.title}</h3>
                  <p className="text-white/50 text-sm leading-relaxed">{s.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── TESTIMONIALS ──────────────────────────────────────── */}
      <section className="py-24 max-w-7xl mx-auto px-6">
        <div className="text-center mb-12">
          <h2 className="font-display font-bold text-4xl text-white mb-4">Student Testimonials</h2>
          <p className="text-white/50 max-w-2xl mx-auto">Real onboarding experiences from learners who completed our live programmes.</p>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          {testimonials.length === 0 ? (
            <div className="col-span-3 bg-glass rounded-3xl border border-white/5 p-10 text-center text-white/50">
              No approved testimonials yet. Check back soon.
            </div>
          ) : testimonials.map((t, i) => (
            <div key={t._id} className="bg-glass rounded-3xl border border-white/5 p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-11 h-11 rounded-full bg-brand-gold/10 text-brand-gold flex items-center justify-center font-bold">{t.name?.[0]}</div>
                <div>
                  <div className="font-semibold text-white">{t.name}</div>
                  {t.course?.title && <div className="text-white/40 text-xs">{t.course.title}</div>}
                </div>
              </div>
              <p className="text-white/60 leading-relaxed text-sm">“{t.message}”</p>
              {t.rating && <div className="mt-4 text-brand-gold text-sm">{Array.from({ length: t.rating }).map((_, i) => '★').join('')}</div>}
            </div>
          ))}
        </div>
      </section>

      {/* ── FAQ ───────────────────────────────────────────────── */}
      <section className="py-24 max-w-4xl mx-auto px-6">
        <div className="text-center mb-12">
          <h2 className="font-display font-bold text-4xl text-white mb-4">Frequently Asked Questions</h2>
        </div>
        <div className="space-y-3">
          {FAQS.map((faq, i) => (
            <div key={i} className="bg-glass rounded-xl border border-white/5 overflow-hidden">
              <button className="w-full text-left px-6 py-4 flex items-center justify-between"
                onClick={() => setOpenFaq(openFaq === i ? null : i)}>
                <span className="font-semibold text-white/90 text-sm">{faq.q}</span>
                <span className={`text-brand-gold transition-transform ${openFaq === i ? 'rotate-45' : ''}`}>+</span>
              </button>
              {openFaq === i && (
                <div className="px-6 pb-4 text-white/60 text-sm leading-relaxed border-t border-white/5 pt-3">
                  {faq.a}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* ── CTA ───────────────────────────────────────────────── */}
      <section className="py-24 max-w-7xl mx-auto px-6">
        <div className="relative rounded-3xl overflow-hidden p-12 lg:p-20 text-center"
          style={{ background: 'linear-gradient(135deg, #1a0533 0%, #2d1060 50%, #0d1a3a 100%)' }}>
          <div className="absolute inset-0 opacity-10"
            style={{ backgroundImage:'radial-gradient(circle at 50% 50%, #c9a227 1px, transparent 1px)', backgroundSize:'40px 40px' }} />
          <div className="relative z-10">
            <div className="text-5xl mb-4">🚀</div>
            <h2 className="font-display font-bold text-4xl lg:text-5xl text-white mb-4">
              Ready to <span className="text-gradient-gold">Level Up</span>?
            </h2>
            <p className="text-white/60 text-lg mb-8 max-w-xl mx-auto">
              Join hundreds of professionals who have transformed their careers with FirstLine Digital Academy.
            </p>
            <button onClick={() => coursesRef.current?.scrollIntoView({ behavior:'smooth' })}
              className="btn-gold text-lg py-4 px-10 rounded-xl">
              Start Your Journey Today →
            </button>
          </div>
        </div>
      </section>

      <Footer />

      {/* ── CHECKOUT MODAL ─────────────────────────────────────── */}
      {showCheckout && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-brand-dark-2 border border-white/10 rounded-2xl w-full max-w-md shadow-2xl">
            <div className="p-6 border-b border-white/5">
              <div className="flex items-center justify-between">
                <h3 className="font-display font-bold text-white text-xl">Complete Enrolment</h3>
                <button onClick={() => setShowCheckout(false)} className="text-white/40 hover:text-white text-2xl leading-none">×</button>
              </div>
            </div>
            <form onSubmit={handleCheckout} className="p-6 space-y-4">
              {/* Order summary */}
              <div className="bg-white/3 rounded-xl p-4 space-y-2">
                {selected.map(c => (
                  <div key={c._id} className="flex justify-between text-sm">
                    <span className="text-white/70">{c.title}</span>
                    <span className="text-brand-gold font-semibold">₦50,000</span>
                  </div>
                ))}
                <div className="border-t border-white/10 pt-2 flex justify-between font-display font-bold">
                  <span className="text-white">Total</span>
                  <span className="text-brand-gold text-xl">₦{totalPrice().toLocaleString()}</span>
                </div>
              </div>

              <div>
                <label className="text-xs text-white/50 mb-1.5 block">Full Name *</label>
                <input className="input-dark" placeholder="Your full name" required
                  value={checkoutData.name}
                  onChange={e => setCheckoutData(p => ({ ...p, name: e.target.value }))} />
              </div>
              <div>
                <label className="text-xs text-white/50 mb-1.5 block">Email Address *</label>
                <input type="email" className="input-dark" placeholder="your@email.com" required
                  value={checkoutData.email}
                  onChange={e => setCheckoutData(p => ({ ...p, email: e.target.value }))} />
              </div>
              <div>
                <label className="text-xs text-white/50 mb-1.5 block">Phone (optional)</label>
                <input className="input-dark" placeholder="+234 ..."
                  value={checkoutData.phone}
                  onChange={e => setCheckoutData(p => ({ ...p, phone: e.target.value }))} />
              </div>

              <button type="submit" disabled={paying}
                className="btn-gold w-full py-3 rounded-xl text-base flex items-center justify-center gap-2">
                {paying ? <><Spinner size="sm" color="purple" /> Processing...</> : `Pay ₦${totalPrice().toLocaleString()} via Paystack →`}
              </button>

              <div className="flex items-center justify-center gap-3 text-xs text-white/30">
                <span>🔒 Secured by Paystack</span>
                <span>·</span>
                <span>Account created automatically after payment</span>
              </div>
            </form>
          </div>
        </div>
      )}
      </div>
    </>
  );
}
