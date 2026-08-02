'use client';
import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { certsAPI } from '@/lib/api';
import { Spinner } from '@/components/shared';
import { format } from 'date-fns';

export default function VerifyCertPage() {
  const params  = useParams();
  const certId  = params.certId;
  const [result, setResult]   = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!certId) { setLoading(false); return; }
    certsAPI.verify(certId)
      .then(r => { setResult({ valid: true, ...r.data }); setLoading(false); })
      .catch(err => {
        setResult({ valid: false, error: err.response?.data?.error || 'Certificate not found' });
        setLoading(false);
      });
  }, [certId]);

  return (
    <div className="min-h-screen flex flex-col grain"
      style={{ background:'radial-gradient(ellipse at 50% 30%, #1a0533 0%, #0a0a14 70%)' }}>

      {/* Header */}
      <nav className="border-b border-white/5 px-6 py-4 flex items-center gap-3">
        <Image src="/logo.png" alt="FirstLine Digital Academy" width={32} height={32} className="object-contain" />
        <span className="font-display font-bold text-white">FIRSTLINE DIGITAL ACADEMY</span>
        <span className="text-white/20 mx-2">|</span>
        <span className="text-white/50 text-sm">Certificate Verification</span>
      </nav>

      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-lg">
          {loading ? (
            <div className="flex justify-center"><Spinner size="lg" /></div>
          ) : result?.valid ? (
            /* Valid certificate */
            <div className="text-center">
              {/* Verified badge */}
              <div className="inline-flex items-center gap-3 bg-green-500/10 border border-green-500/30 rounded-2xl px-6 py-3 mb-8">
                <span className="text-3xl">✅</span>
                <div className="text-left">
                  <div className="font-display font-bold text-green-400 text-lg">Certificate Verified</div>
                  <div className="text-green-400/60 text-xs">This is an authentic FirstLine Digital Academy certificate</div>
                </div>
              </div>

              {/* Certificate details card */}
              <div className="bg-glass rounded-2xl border border-white/5 p-8 text-left mb-6">
                <div className="flex items-center gap-3 mb-6 pb-6 border-b border-white/5">
                  <Image src="/logo.png" alt="FirstLine Digital Academy" width={40} height={40} className="object-contain" />
                  <div>
                    <div className="font-display font-bold text-white">FIRSTLINE DIGITAL ACADEMY</div>
                    <div className="text-white/40 text-xs">FirstLine Digital Academy</div>
                  </div>
                </div>

                <div className="text-center mb-6">
                  <div className="text-white/50 text-sm mb-1">This certifies that</div>
                  <div className="font-display font-bold text-3xl text-white mb-1">{result.studentName}</div>
                  <div className="text-white/50 text-sm mb-1">has successfully completed</div>
                  <div className="font-display font-bold text-xl text-brand-gold">{result.courseTitle}</div>
                  <div className="text-white/40 text-sm mt-1">2-Week Intensive Live Training Programme</div>
                </div>

                <div className="grid grid-cols-2 gap-4 pt-6 border-t border-white/5">
                  <div>
                    <div className="text-xs text-white/30 mb-1">Certificate ID</div>
                    <div className="font-mono text-brand-gold text-sm font-bold">{result.certificateId}</div>
                  </div>
                  <div>
                    <div className="text-xs text-white/30 mb-1">Issue Date</div>
                    <div className="text-white text-sm font-semibold">
                      {result.issuedAt ? format(new Date(result.issuedAt), 'd MMMM yyyy') : ''}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-white/30 mb-1">Issued By</div>
                    <div className="text-white text-sm">{result.issuedBy}</div>
                  </div>
                  <div>
                    <div className="text-xs text-white/30 mb-1">Status</div>
                    <span className="badge bg-green-500/10 text-green-400 border border-green-500/20">Valid & Authentic</span>
                  </div>
                </div>
              </div>

              <p className="text-white/30 text-xs">
                Verified on {format(new Date(), 'd MMMM yyyy, h:mm a')}
              </p>
            </div>
          ) : (
            /* Invalid / not found */
            <div className="text-center">
              <div className="inline-flex items-center gap-3 bg-red-500/10 border border-red-500/30 rounded-2xl px-6 py-3 mb-8">
                <span className="text-3xl">❌</span>
                <div className="text-left">
                  <div className="font-display font-bold text-red-400 text-lg">Certificate Not Found</div>
                  <div className="text-red-400/60 text-xs">This certificate could not be verified</div>
                </div>
              </div>

              <div className="bg-glass rounded-2xl border border-white/5 p-8 text-center mb-6">
                <div className="text-white/60 mb-2">Certificate ID searched:</div>
                <div className="font-mono text-brand-gold font-bold text-lg mb-4">{certId}</div>
                <div className="text-white/40 text-sm leading-relaxed">
                  {result?.error || 'The certificate ID you provided does not match any certificate in our records, or the certificate may have been revoked.'}
                </div>
              </div>

              <p className="text-white/30 text-xs mb-4">
                If you believe this is an error, please contact us at{' '}
                <a href="mailto:hello@elementconcept.com" className="text-brand-gold hover:text-brand-gold-light">
                  hello@elementconcept.com
                </a>
              </p>
            </div>
          )}

          {/* Manual verify form */}
          {!loading && (
            <div className="bg-glass rounded-2xl border border-white/5 p-5 mt-4">
              <p className="text-white/50 text-sm text-center mb-3">Verify another certificate</p>
              <form onSubmit={e => { e.preventDefault(); const id = e.target.certId.value.trim(); if(id) window.location.href=`/verify/${id}`; }}
                className="flex gap-2">
                <input name="certId" className="input-dark flex-1 text-sm" placeholder="Enter Certificate ID (e.g. EE-A1B2C3D4)" />
                <button type="submit" className="btn-gold py-2.5 px-5 rounded-xl text-sm whitespace-nowrap">Verify →</button>
              </form>
            </div>
          )}

            <div className="mt-6 text-center">
            <Link href="/" className="text-white/30 text-xs hover:text-white/60 transition-colors">← Back to FirstLine Digital Academy</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
