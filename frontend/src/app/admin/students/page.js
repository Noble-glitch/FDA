'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { adminAPI, coursesAPI } from '@/lib/api';
import { AdminLayout } from '../page';
import { Spinner } from '@/components/shared';
import { format } from 'date-fns';

export default function AdminStudentsPage() {
  const [students, setStudents]   = useState([]);
  const [courses, setCourses]     = useState([]);
  const [loading, setLoading]     = useState(true);
  const [search, setSearch]       = useState('');
  const [selected, setSelected]   = useState(null);
  const [detail, setDetail]       = useState(null);
  const [detailLoading, setDL]    = useState(false);
  const [showBulkComplete, setShowBulkComplete] = useState(false);
  const [bulkData, setBulkData] = useState('');
  const [bulkProcessing, setBulkProcessing] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [verifyingEmail, setVerifyingEmail] = useState(null);
  const [bulkVerifying, setBulkVerifying] = useState(false);
  const [form, setForm] = useState({});

  const emptyForm = {
    name: '',
    email: '',
    phone: '',
    password: '',
    courses: [],
  };

  useEffect(() => {
    Promise.all([
      adminAPI.students({ limit: 100 }),
      coursesAPI.getAll(),
    ]).then(([sRes, cRes]) => {
      setStudents(sRes.data.students);
      setCourses(cRes.data.courses);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  async function viewStudent(id) {
    setSelected(id); setDL(true);
    const { data } = await adminAPI.student(id);
    setDetail(data); setDL(false);
  }

  async function toggleActive(id) {
    try {
      await adminAPI.toggleStudent(id);
      setStudents(prev => prev.map(s => s._id === id ? { ...s, isActive: !s.isActive } : s));
      if (detail?.student?._id === id) setDetail(p => ({ ...p, student: { ...p.student, isActive: !p.student.isActive } }));
      toast.success('Student status updated');
    } catch { toast.error('Failed'); }
  }

  function startCreate() {
    setForm(emptyForm);
    setEditing(null);
    setShowForm(true);
  }

  function startEdit(student) {
    setForm({
      name: student.name,
      email: student.email,
      phone: student.phone || '',
      password: '',
      courses: student.enrolledCourses?.map(c => c._id) || [],
    });
    setEditing(student._id);
    setShowForm(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.name || !form.email) {
      toast.error('Name and email required');
      return;
    }

    if (editing) {
      // Update student
      try {
        const { data } = await adminAPI.updateStudent(editing, {
          name: form.name,
          email: form.email,
          phone: form.phone,
          courses: form.courses,
        });
        setStudents(prev => prev.map(s => s._id === editing ? data.student : s));
        toast.success('Student updated');
        setShowForm(false);
      } catch (err) {
        toast.error(err.response?.data?.error || 'Failed to update');
      }
    } else {
      // Create student
      if (!form.password || form.password.length < 6) {
        toast.error('Password must be at least 6 characters');
        return;
      }
      try {
        const { data } = await adminAPI.createStudent(form);
        setStudents(prev => [...prev, data.student]);
        toast.success('Student created');
        setShowForm(false);
        setForm(emptyForm);
      } catch (err) {
        toast.error(err.response?.data?.error || 'Failed to create');
      }
    }
  }

  async function handleVerifyEmail(studentId) {
    setVerifyingEmail(studentId);
    try {
      const { data } = await adminAPI.verifyStudentEmail(studentId);
      setStudents(prev => prev.map(s => s._id === studentId ? { ...s, isEmailVerified: data.student.isEmailVerified } : s));
      if (detail?.student?._id === studentId) {
        setDetail(prev => ({ ...prev, student: { ...prev.student, isEmailVerified: data.student.isEmailVerified } }));
      }
      toast.success('Email verified');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to verify email');
    } finally {
      setVerifyingEmail(null);
    }
  }

  async function handleVerifyAllEmails() {
    setBulkVerifying(true);
    try {
      const { data } = await adminAPI.verifyStudentEmails({});
      setStudents(prev => prev.map(s => ({ ...s, isEmailVerified: true })));
      if (detail?.student) {
        setDetail(prev => ({ ...prev, student: { ...prev.student, isEmailVerified: true } }));
      }
      toast.success(data.message || 'All student emails verified');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to verify emails');
    } finally {
      setBulkVerifying(false);
    }
  }

  async function handleDelete(studentId) {
    setDeleting(studentId);
    try {
      await adminAPI.deleteStudent(studentId);
      setStudents(prev => prev.filter(s => s._id !== studentId));
      if (selected === studentId) {
        setSelected(null);
        setDetail(null);
      }
      toast.success('Student deleted');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to delete');
    } finally {
      setDeleting(null);
    }
  }

  async function handleBulkComplete() {
    if (!bulkData.trim()) {
      toast.error('Please enter student-course data');
      return;
    }

    // Parse the bulk data (expected format: email,courseSlug or studentId,courseId)
    const lines = bulkData.trim().split('\n');
    const studentsToComplete = [];

    for (const line of lines) {
      const [studentIdentifier, courseIdentifier] = line.split(',').map(s => s.trim());
      if (!studentIdentifier || !courseIdentifier) continue;

      // Find student by email or ID
      let student = students.find(s => s.email === studentIdentifier);
      if (!student) {
        student = students.find(s => s._id === studentIdentifier);
      }
      if (!student) {
        toast.error(`Student not found: ${studentIdentifier}`);
        return;
      }

      // Find course by slug or ID
      let course = courses.find(c => c.slug === courseIdentifier);
      if (!course) {
        course = courses.find(c => c._id === courseIdentifier);
      }
      if (!course) {
        toast.error(`Course not found: ${courseIdentifier}`);
        return;
      }

      studentsToComplete.push({
        studentId: student._id,
        courseId: course._id
      });
    }

    if (studentsToComplete.length === 0) {
      toast.error('No valid student-course pairs found');
      return;
    }

    setBulkProcessing(true);
    try {
      const { data } = await adminAPI.bulkCompleteCourses({ students: studentsToComplete });
      toast.success(`Processed ${data.successful} students successfully`);
      
      // Refresh students data
      const { data: studentsData } = await adminAPI.students({ limit: 100 });
      setStudents(studentsData.students);
      
      setShowBulkComplete(false);
      setBulkData('');
      
      if (data.errors.length > 0) {
        console.warn('Bulk completion errors:', data.errors);
        toast.error(`${data.failed} entries failed - check console for details`);
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Bulk completion failed');
    } finally {
      setBulkProcessing(false);
    }
  }

  const filtered = students.filter(s =>
    !search || s.name?.toLowerCase().includes(search.toLowerCase()) ||
    s.email?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AdminLayout activePage="students">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-display font-bold text-2xl text-white">Students</h1>
          <p className="text-white/40 text-sm mt-0.5">{students.length} total students</p>
        </div>
        <div>
          <button
            onClick={startCreate}
            className="btn-gold py-3 px-6 rounded-xl font-semibold mr-3"
          >
            + Add Student
          </button>
          <button
            onClick={handleVerifyAllEmails}
            disabled={bulkVerifying}
            className="bg-green-500/10 border border-green-500/20 text-green-400 py-3 px-6 rounded-xl font-semibold hover:bg-green-500/20 transition-all mr-3 disabled:opacity-60"
          >
            {bulkVerifying ? 'Verifying…' : '✅ Verify All Emails'}
          </button>
          <button
            onClick={() => setShowBulkComplete(true)}
            className="bg-purple-500/10 border border-purple-500/20 text-purple-400 py-3 px-6 rounded-xl font-semibold hover:bg-purple-500/20 transition-all"
          >
            🏆 Bulk Complete Courses
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* List */}
        <div className="lg:col-span-2">
          <input className="input-dark mb-4 text-sm" placeholder="Search by name or email..."
            value={search} onChange={e => setSearch(e.target.value)} />

          {loading ? (
            <div className="flex justify-center py-12"><Spinner /></div>
          ) : (
            <div className="space-y-2 max-h-[70vh] overflow-y-auto pr-1">
              {filtered.map(s => (
                <button key={s._id} onClick={() => viewStudent(s._id)}
                  className={`w-full text-left p-4 rounded-xl border transition-all ${
                    selected === s._id ? 'bg-brand-gold/10 border-brand-gold/30' : 'bg-glass border-white/5 hover:border-white/10'
                  }`}>
                  <div className="flex items-center gap-3">
                    <div className={`w-9 h-9 rounded-full flex items-center justify-center font-display font-bold text-sm flex-shrink-0
                      ${s.isActive ? 'bg-brand-gold/20 text-brand-gold' : 'bg-white/5 text-white/30'}`}>
                      {s.name?.[0]?.toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-white text-sm truncate">{s.name}</div>
                      <div className="text-white/40 text-xs truncate">{s.email}</div>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <div className="text-xs text-white/30">{s.enrolledCourses?.length} courses</div>
                      <span className={`badge ${s.isEmailVerified ? 'bg-green-500/10 text-green-400' : 'bg-yellow-500/10 text-yellow-400'}`} style={{fontSize:'9px'}}>
                        {s.isEmailVerified ? 'Verified' : 'Pending'}
                      </span>
                      {!s.isActive && <span className="badge bg-red-500/10 text-red-400" style={{fontSize:'9px'}}>Inactive</span>}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Detail panel */}
        <div className="lg:col-span-3">
          {!selected ? (
            <div className="bg-glass rounded-2xl border border-white/5 h-64 flex items-center justify-center">
              <p className="text-white/30 text-sm">Select a student to view details</p>
            </div>
          ) : detailLoading ? (
            <div className="bg-glass rounded-2xl border border-white/5 h-64 flex items-center justify-center">
              <Spinner />
            </div>
          ) : detail && (
            <div className="space-y-4">
              {/* Student info */}
              <div className="bg-glass rounded-2xl border border-white/5 p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-brand-gold/20 flex items-center justify-center font-display font-bold text-brand-gold text-lg">
                      {detail.student?.name?.[0]?.toUpperCase()}
                    </div>
                    <div>
                      <h2 className="font-display font-bold text-white text-xl">{detail.student?.name}</h2>
                      <p className="text-white/50 text-sm">{detail.student?.email}</p>
                      {detail.student?.phone && <p className="text-white/30 text-xs">{detail.student.phone}</p>}
                    </div>
                  </div>
                  <button onClick={() => toggleActive(detail.student._id)}
                    className={`text-xs px-3 py-1.5 rounded-lg border transition-all ${
                      detail.student?.isActive
                        ? 'bg-red-500/10 border-red-500/20 text-red-400 hover:bg-red-500/20'
                        : 'bg-green-500/10 border-green-500/20 text-green-400 hover:bg-green-500/20'
                    }`}>
                    {detail.student?.isActive ? 'Deactivate' : 'Activate'}
                  </button>
                  <button onClick={() => startEdit(detail.student)}
                    className="text-xs px-3 py-1.5 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-400 hover:bg-blue-500/20 transition-all">
                    Edit
                  </button>
                  <button onClick={() => handleVerifyEmail(detail.student._id)} disabled={verifyingEmail === detail.student._id}
                    className="text-xs px-3 py-1.5 rounded-lg bg-green-500/10 border border-green-500/20 text-green-400 hover:bg-green-500/20 transition-all disabled:opacity-50">
                    {verifyingEmail === detail.student._id ? 'Verifying...' : (detail.student?.isEmailVerified ? 'Verified' : 'Verify Email')}
                  </button>
                  <button onClick={() => {
                    if (window.confirm('Are you sure you want to delete this student?')) {
                      handleDelete(detail.student._id);
                    }
                  }} disabled={deleting === detail.student._id}
                    className="text-xs px-3 py-1.5 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 transition-all disabled:opacity-50">
                    {deleting === detail.student._id ? 'Deleting...' : 'Delete'}
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="bg-white/3 rounded-xl p-3 text-center">
                    <div className="font-display font-bold text-white text-xl">{detail.student?.enrolledCourses?.length || 0}</div>
                    <div className="text-white/40 text-xs">Enrolled</div>
                  </div>
                  <div className="bg-white/3 rounded-xl p-3 text-center">
                    <div className="font-display font-bold text-white text-xl">{detail.attendance?.filter(a=>a.status==='present').length || 0}</div>
                    <div className="text-white/40 text-xs">Attended</div>
                  </div>
                  <div className="bg-white/3 rounded-xl p-3 text-center">
                    <div className="font-display font-bold text-white text-xl">{detail.payments?.length || 0}</div>
                    <div className="text-white/40 text-xs">Payments</div>
                  </div>
                </div>
              </div>

              {/* Enrolled courses & progress */}
              <div className="bg-glass rounded-2xl border border-white/5 p-5">
                <h3 className="font-display font-semibold text-white text-sm mb-4">Course Progress</h3>
                {detail.progresses?.length === 0 ? (
                  <p className="text-white/30 text-xs">No progress data yet</p>
                ) : (
                  <div className="space-y-3">
                    {detail.progresses?.map(prog => {
                      const isCompleted = detail.student?.completedCourses?.some(c => c._id === prog.course._id);
                      return (
                        <div key={prog._id} className="p-3 bg-white/3 rounded-xl">
                          <div className="flex justify-between items-center mb-2">
                            <span className="text-sm font-semibold text-white">{prog.course?.title}</span>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-brand-gold">{prog.percentComplete}%</span>
                              {!isCompleted && (
                                <button
                                  onClick={async () => {
                                    try {
                                      await adminAPI.completeCourse(detail.student._id, prog.course._id);
                                      toast.success('Course completed and certificate generated!');
                                      // Refresh student data
                                      const { data } = await adminAPI.student(detail.student._id);
                                      setDetail(data);
                                    } catch (err) {
                                      toast.error(err.response?.data?.error || 'Failed to complete course');
                                    }
                                  }}
                                  className="text-xs bg-green-500/10 border border-green-500/20 text-green-400 px-2 py-1 rounded hover:bg-green-500/20 transition-all"
                                >
                                  Mark Complete
                                </button>
                              )}
                            </div>
                          </div>
                          <div className="h-1.5 bg-white/10 rounded-full">
                            <div className="h-full bg-brand-gold/70 rounded-full" style={{ width:`${prog.percentComplete}%` }} />
                          </div>
                          <div className="text-xs text-white/30 mt-1">
                            {prog.sessionsAttended}/{prog.totalSessions} sessions attended
                            {isCompleted && <span className="text-green-400 ml-2">✓ Completed</span>}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Recent attendance */}
              <div className="bg-glass rounded-2xl border border-white/5 p-5">
                <h3 className="font-display font-semibold text-white text-sm mb-4">Recent Attendance</h3>
                {!detail.attendance?.length ? (
                  <p className="text-white/30 text-xs">No attendance records</p>
                ) : (
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {detail.attendance.map(a => (
                      <div key={a._id} className="flex items-center justify-between py-2 border-b border-white/5 text-sm">
                        <div>
                          <div className="text-white/80 text-xs">{a.session?.title || 'Session'}</div>
                          <div className="text-white/30 text-xs">{a.course?.title} · {a.session?.scheduledAt ? format(new Date(a.session.scheduledAt),'d MMM yyyy') : ''}</div>
                        </div>
                        <span className={`badge text-xs ${a.status === 'present' ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'}`}>
                          {a.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Student form modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-brand-dark-2 border border-white/10 rounded-2xl w-full max-w-md shadow-2xl">
            <div className="p-5 border-b border-white/5 flex justify-between">
              <h3 className="font-display font-bold text-white text-lg">{editing ? 'Edit Student' : 'New Student'}</h3>
              <button onClick={() => setShowForm(false)} className="text-white/40 hover:text-white text-2xl leading-none">×</button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="text-xs text-white/50 mb-1.5 block">Full Name *</label>
                <input className="input-dark" required value={form.name}
                  onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder="Student full name" />
              </div>
              <div>
                <label className="text-xs text-white/50 mb-1.5 block">Email Address *</label>
                <input type="email" className="input-dark" required value={form.email}
                  onChange={e => setForm(p => ({ ...p, email: e.target.value }))} placeholder="student@email.com" />
              </div>
              <div>
                <label className="text-xs text-white/50 mb-1.5 block">Phone Number</label>
                <input type="tel" className="input-dark" value={form.phone}
                  onChange={e => setForm(p => ({ ...p, phone: e.target.value }))} placeholder="+234 xxx xxx xxxx" />
              </div>
              {!editing && (
                <div>
                  <label className="text-xs text-white/50 mb-1.5 block">Password *</label>
                  <input type="password" className="input-dark" required value={form.password}
                    onChange={e => setForm(p => ({ ...p, password: e.target.value }))} placeholder="Min 6 characters" />
                </div>
              )}
              <div>
                <label className="text-xs text-white/50 mb-2 block">Enroll in Courses</label>
                <div className="max-h-32 overflow-y-auto space-y-1">
                  {courses.map(course => (
                    <label key={course._id} className="flex items-center gap-2 text-sm">
                      <input type="checkbox" checked={form.courses.includes(course._id)}
                        onChange={e => {
                          const updated = e.target.checked
                            ? [...form.courses, course._id]
                            : form.courses.filter(id => id !== course._id);
                          setForm(p => ({ ...p, courses: updated }));
                        }}
                        className="rounded border-white/20 bg-white/5 text-brand-gold focus:ring-brand-gold" />
                      <span className="text-white/70">{course.title}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowForm(false)} className="flex-1 btn-ghost border border-white/10 py-3 rounded-xl text-sm">Cancel</button>
                <button type="submit" className="flex-1 btn-gold py-3 rounded-xl text-sm">{editing ? 'Update Student' : 'Create Student'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bulk Complete Modal */}
      {showBulkComplete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-brand-dark-2 border border-white/10 rounded-2xl w-full max-w-lg shadow-2xl">
            <div className="p-5 border-b border-white/5 flex justify-between">
              <h3 className="font-display font-bold text-white text-lg">Bulk Complete Courses</h3>
              <button onClick={() => setShowBulkComplete(false)} className="text-white/40 hover:text-white">✕</button>
            </div>
            <div className="p-5">
              <p className="text-white/50 text-sm mb-4">
                Enter student-course pairs (one per line) in format: <code className="bg-white/5 px-1 rounded">studentEmail,courseSlug</code> or <code className="bg-white/5 px-1 rounded">studentId,courseId</code>
              </p>
              <textarea
                value={bulkData}
                onChange={e => setBulkData(e.target.value)}
                placeholder={`Example:
john@example.com,data-analytics
jane@example.com,ai-automation
student123,course456`}
                rows={8}
                className="input-dark w-full resize-none text-sm font-mono"
              />
              <div className="flex gap-3 pt-4">
                <button type="button" onClick={() => setShowBulkComplete(false)} className="flex-1 btn-ghost border border-white/10 py-3 rounded-xl text-sm">Cancel</button>
                <button 
                  onClick={handleBulkComplete} 
                  disabled={bulkProcessing || !bulkData.trim()}
                  className="flex-1 btn-gold py-3 rounded-xl text-sm disabled:opacity-50"
                >
                  {bulkProcessing ? 'Processing...' : 'Complete Courses & Generate Certificates'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </AdminLayout>
  );
}
