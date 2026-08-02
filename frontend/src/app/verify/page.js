'use client';
import Link from 'next/link';
import Image from 'next/image';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function VerifyPage() {
  const router = useRouter();
  const [certId, setCertId] = useState('');

  function handleVerify(e) {
    e.preventDefault();
    const id = certId.trim();
    if (id) router.push(`/verify/${id}`);
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center grain px-6"
      style={{ background:'radial-gradient(ellipse at 50% 30%, #1a0533 0%, #0a0a14 70%)' }}>

      <Link href="/" className="flex items-center gap-3 mb-12">
        <Image src="/logo.png" alt="FirstLine Digital Academy" width={40} height={40} className="object-contain" />
        <span className="font-display font-bold text-white text-xl">FIRSTLINE DIGITAL ACADEMY</span>
      </Link>

      <div className="w-full max-w-md text-center">
        <div className="text-5xl mb-4">🏆</div>
        <h1 className="font-display font-bold text-3xl text-white mb-3">Certificate Verification</h1>
        <p className="text-white/50 mb-8">Enter a certificate ID to instantly verify its authenticity</p>

        <form onSubmit={handleVerify} className="bg-glass rounded-2xl border border-white/5 p-6 space-y-4">
          <input className="input-dark text-center" placeholder="e.g. EE-A1B2C3D4"
            value={certId} onChange={e => setCertId(e.target.value)} />
          <button type="submit" className="btn-gold w-full py-3 rounded-xl">Verify Certificate →</button>
        </form>

        <p className="text-white/20 text-xs mt-6">
          Certificate IDs are found on the QR code label on each FirstLine Digital Academy certificate
        </p>
        <Link href="/" className="text-white/30 text-xs hover:text-white/60 mt-4 block transition-colors">← Back to FirstLine Digital Academy</Link>
      </div>
    </div>
  );
}
