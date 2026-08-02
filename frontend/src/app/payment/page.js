'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { Navbar, Footer, Spinner } from '@/components/shared';
import { paymentsAPI } from '@/lib/api';

export default function PaymentPage() {
  const router = useRouter();
  const [registrationData, setRegistrationData] = useState(null);
  const [paying, setPaying] = useState(false);

  useEffect(() => {
    const data = sessionStorage.getItem('registrationData');
    if (!data) {
      toast.error('No registration data found. Please start over.');
      router.push('/register');
      return;
    }
    setRegistrationData(JSON.parse(data));
  }, [router]);

  async function handlePayment() {
    if (!registrationData) return;

    setPaying(true);
    try {
      const { data } = await paymentsAPI.initialize({
        name: registrationData.name,
        email: registrationData.email,
        phone: `${registrationData.countryCode}${registrationData.phone}`,
        courseIds: registrationData.courseIds,
        totalPrice: registrationData.totalPrice,
        discount: registrationData.discount,
        avatarPath: registrationData.avatarPath
      });
      // Redirect to Paystack
      window.location.href = data.authorizationUrl;
    } catch (err) {
      toast.error(err.response?.data?.error || 'Payment initialization failed');
      setPaying(false);
    }
  }

  if (!registrationData) {
    return (
      <div className="min-h-screen flex items-center justify-center grain">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="min-h-screen grain">
      <Navbar />

      <div className="pt-24 pb-16 max-w-2xl mx-auto px-6">
        <div className="text-center mb-12">
          <h1 className="font-display font-bold text-4xl text-white mb-4">
            Complete Your <span className="text-gradient-gold">Payment</span>
          </h1>
          <p className="text-white/50">
            Review your order and proceed to secure payment.
          </p>
        </div>

        <div className="bg-glass rounded-2xl border border-white/5 p-8 space-y-6">
          {/* Student Info */}
          <div>
            <h3 className="font-display font-semibold text-white text-lg mb-4">Student Information</h3>
            <div className="bg-white/5 rounded-xl p-4 space-y-2">
              <div className="flex justify-between">
                <span className="text-white/70">Name:</span>
                <span className="text-white">{registrationData.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-white/70">Email:</span>
                <span className="text-white">{registrationData.email}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-white/70">Phone:</span>
                <span className="text-white">{registrationData.countryCode} {registrationData.phone}</span>
              </div>
            </div>
          </div>

          {/* Courses */}
          <div>
            <h3 className="font-display font-semibold text-white text-lg mb-4">Selected Courses</h3>
            <div className="space-y-3">
              {registrationData.courses.map(course => (
                <div key={course._id} className="flex items-center justify-between bg-white/5 rounded-xl p-4">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{course.icon}</span>
                    <div>
                      <div className="font-semibold text-white">{course.title}</div>
                      <div className="text-white/60 text-sm">{course.duration}</div>
                    </div>
                  </div>
                  <div className="text-brand-gold font-semibold">₦{course.price?.toLocaleString()}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Total */}
          <div className="bg-brand-dark-2 rounded-xl p-4 border border-white/5">
            <div className="flex justify-between items-center">
              <span className="text-white font-semibold">Total Amount</span>
              <span className="text-brand-gold font-display font-bold text-xl">
                ₦{registrationData.totalPrice.toLocaleString()}
              </span>
            </div>
          </div>

          <button
            onClick={handlePayment}
            disabled={paying}
            className="w-full btn-gold py-4 rounded-xl font-display font-semibold text-lg disabled:opacity-50"
          >
            {paying ? 'Processing Payment...' : `Pay ₦${registrationData.totalPrice.toLocaleString()} →`}
          </button>

          <p className="text-white/40 text-xs text-center">
            Secure payment powered by Paystack. You will be redirected to complete the payment.
          </p>
        </div>
      </div>

      <Footer />
    </div>
  );
}