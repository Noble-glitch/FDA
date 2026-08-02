'use client';
import { useState, useEffect } from 'react';
import { adminAPI } from '@/lib/api';
import { AdminLayout } from '../page';
import { Spinner } from '@/components/shared';
import { format } from 'date-fns';

export default function AdminPaymentsPage() {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [search, setSearch]     = useState('');

  useEffect(() => {
    adminAPI.payments().then(r => { setPayments(r.data.payments); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  const filtered = payments.filter(p =>
    !search ||
    p.student?.name?.toLowerCase().includes(search.toLowerCase()) ||
    p.email?.toLowerCase().includes(search.toLowerCase()) ||
    p.reference?.toLowerCase().includes(search.toLowerCase())
  );

  const totalRevenue = payments.reduce((sum, p) => sum + (p.amount || 0), 0);

  return (
    <AdminLayout activePage="payments">
      <div className="mb-6">
        <h1 className="font-display font-bold text-2xl text-white">Payments</h1>
        <p className="text-white/40 text-sm">{payments.length} successful transactions · Total: ₦{totalRevenue.toLocaleString()}</p>
      </div>

      <div className="grid grid-cols-3 gap-4 mb-6">
        {[
          { label:'Total Revenue', value:`₦${totalRevenue.toLocaleString()}`, icon:'💰', color:'#22c55e' },
          { label:'Total Transactions', value:payments.length, icon:'🧾', color:'#3b82f6' },
          { label:'Avg. Order Value', value:payments.length ? `₦${Math.round(totalRevenue/payments.length).toLocaleString()}` : '₦0', icon:'📈', color:'#c9a227' },
        ].map((s,i) => (
          <div key={i} className="bg-glass rounded-2xl border border-white/5 p-5">
            <div className="text-2xl mb-2">{s.icon}</div>
            <div className="font-display font-bold text-2xl mb-1" style={{color:s.color}}>{s.value}</div>
            <div className="text-white/50 text-sm">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="bg-glass rounded-2xl border border-white/5 overflow-hidden">
        <div className="p-5 border-b border-white/5">
          <input className="input-dark text-sm" placeholder="Search by name, email or reference..."
            value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        {loading ? (
          <div className="flex justify-center py-16"><Spinner /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/5">
                  {['Student','Email','Courses','Amount','Reference','Date'].map(h => (
                    <th key={h} className="text-left px-5 py-3 text-white/40 text-xs font-semibold uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(p => (
                  <tr key={p._id} className="border-b border-white/3 hover:bg-white/2 transition-colors">
                    <td className="px-5 py-3 font-semibold text-white">{p.student?.name || p.name}</td>
                    <td className="px-5 py-3 text-white/50">{p.email}</td>
                    <td className="px-5 py-3">
                      <div className="flex flex-wrap gap-1">
                        {p.courses?.map(c => (
                          <span key={c._id} className="badge bg-white/5 text-white/60 border border-white/10 text-xs">{c.title}</span>
                        ))}
                      </div>
                    </td>
                    <td className="px-5 py-3 font-display font-bold text-brand-gold">₦{p.amount?.toLocaleString()}</td>
                    <td className="px-5 py-3 font-mono text-white/30 text-xs">{p.reference}</td>
                    <td className="px-5 py-3 text-white/40 text-xs">{p.createdAt ? format(new Date(p.createdAt),'d MMM yyyy · HH:mm') : ''}</td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr><td colSpan="6" className="px-5 py-16 text-center text-white/30">No payments found</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
