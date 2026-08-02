'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { adminAPI, coursesAPI } from '@/lib/api';
import { Spinner } from '@/components/shared';
import { AdminLayout } from '../page';

export default function AdminsPage() {
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [showPasswordForm, setShowPasswordForm] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [availableCourses, setAvailableCourses] = useState([]);

  const emptyForm = { name: '', email: '', password: '', adminLevel: 'student-manager', enrolledCourses: [] };
  const [form, setForm] = useState(emptyForm);
  const [passwordForm, setPasswordForm] = useState({ password: '', confirmPassword: '' });

  const router = useRouter();

  useEffect(() => {
    loadAdmins();
    loadCourses();
  }, []);

  async function loadAdmins() {
    try {
      const { data } = await adminAPI.allAdmins();
      setAdmins(data.admins || []);
      setLoading(false);
    } catch (err) {
      setLoading(false);
      const message = err.response?.data?.error || 'Failed to load admins';
      toast.error(message);
      if (err.response?.status === 401 || err.response?.status === 403) {
        router.replace('/admin/login');
      }
    }
  }

  async function loadCourses() {
    try {
      const { data } = await coursesAPI.getAll();
      setAvailableCourses(data.courses || []);
    } catch (err) {
      toast.error('Failed to load course list');
    }
  }

  function startCreate() {
    setForm(emptyForm);
    setEditing(null);
    setShowForm(true);
  }

  function startEdit(admin) {
    setForm({ 
      name: admin.name, 
      email: admin.email, 
      password: '',
      adminLevel: admin.adminLevel || 'student-manager',
      enrolledCourses: admin.enrolledCourses?.map(c => c._id || c) || [],
    });
    setEditing(admin._id);
    setShowForm(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.name || !form.email) {
      toast.error('Name and email required');
      return;
    }

    if (form.adminLevel === 'student-manager' && (!Array.isArray(form.enrolledCourses) || form.enrolledCourses.length === 0)) {
      toast.error('Select at least one course for Student Manager');
      return;
    }

    const payload = {
      name: form.name,
      email: form.email,
      adminLevel: form.adminLevel,
      enrolledCourses: form.adminLevel === 'student-manager' ? form.enrolledCourses : [],
    };

    if (editing) {
      // Update admin
      try {
        const { data } = await adminAPI.updateAdmin(editing, payload);
        setAdmins(prev => prev.map(a => a._id === editing ? data.admin : a));
        toast.success('Admin updated');
        setShowForm(false);
      } catch (err) {
        toast.error(err.response?.data?.error || 'Failed to update');
      }
    } else {
      // Create admin
      if (!form.password || form.password.length < 6) {
        toast.error('Password must be at least 6 characters');
        return;
      }
      try {
        const { data } = await adminAPI.createAdmin({
          ...payload,
          password: form.password,
        });
        setAdmins(prev => [...prev, data.admin]);
        toast.success('Admin created');
        setShowForm(false);
        setForm(emptyForm);
      } catch (err) {
        toast.error(err.response?.data?.error || 'Failed to create');
      }
    }
  }

  async function handlePasswordChange(e) {
    e.preventDefault();
    if (!passwordForm.password || passwordForm.password.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }
    if (passwordForm.password !== passwordForm.confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }
    try {
      await adminAPI.updatePassword(showPasswordForm, {
        password: passwordForm.password,
      });
      toast.success('Password updated');
      setShowPasswordForm(null);
      setPasswordForm({ password: '', confirmPassword: '' });
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to update password');
    }
  }

  async function handleDelete(adminId) {
    setDeleting(adminId);
    try {
      await adminAPI.deleteAdmin(adminId);
      setAdmins(prev => prev.filter(a => a._id !== adminId));
      toast.success('Admin deleted');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to delete');
    } finally {
      setDeleting(null);
    }
  }

  return (
    <AdminLayout>
      <div className="p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="font-display font-bold text-3xl text-white">Admin Management</h1>
            <p className="text-white/50 mt-1">Create, update, and manage admin users</p>
          </div>
          <button
            onClick={startCreate}
            className="btn-gold py-3 px-6 rounded-xl font-semibold"
          >
            + Create Admin
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center py-20"><Spinner size="lg" /></div>
        ) : (
          <>
            {/* Create/Edit Form */}
            {showForm && (
              <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                <div className="bg-brand-dark-2 rounded-2xl border border-white/10 p-8 w-full max-w-md">
                  <h2 className="font-display font-bold text-2xl text-white mb-4">
                    {editing ? 'Edit Admin' : 'Create Admin'}
                  </h2>
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                      <label className="block text-white/70 text-sm mb-2">Name</label>
                      <input
                        type="text"
                        value={form.name}
                        onChange={e => setForm(prev => ({ ...prev, name: e.target.value }))}
                        className="input-dark w-full"
                        placeholder="Admin name"
                      />
                    </div>
                    <div>
                      <label className="block text-white/70 text-sm mb-2">Email</label>
                      <input
                        type="email"
                        value={form.email}
                        onChange={e => setForm(prev => ({ ...prev, email: e.target.value }))}
                        className="input-dark w-full"
                        placeholder="admin@example.com"
                      />
                    </div>
                    {!editing && (
                      <div>
                        <label className="block text-white/70 text-sm mb-2">Password</label>
                        <input
                          type="password"
                          value={form.password}
                          onChange={e => setForm(prev => ({ ...prev, password: e.target.value }))}
                          className="input-dark w-full"
                          placeholder="Min 6 characters"
                        />
                      </div>
                    )}
                    <div>
                      <label className="block text-white/70 text-sm mb-2">Admin Level</label>
                      <select
                        value={form.adminLevel}
                        onChange={e => setForm(prev => ({ ...prev, adminLevel: e.target.value }))}
                        className="input-dark w-full bg-white/5"
                      >
                        <option value="super">Super Admin (Full Control)</option>
                        <option value="full">Full Admin (Full Control)</option>
                        <option value="student-manager">Student Manager (Students Only)</option>
                      </select>
                    </div>
                    {form.adminLevel === 'student-manager' && (
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <label className="block text-white/70 text-sm mb-2">Assign Courses</label>
                          <span className="text-white/50 text-xs">{form.enrolledCourses.length} selected</span>
                        </div>
                        <div className="grid grid-cols-1 gap-2 max-h-52 overflow-y-auto rounded-2xl border border-white/10 bg-brand-dark-2 p-3">
                          {availableCourses.length === 0 ? (
                            <div className="text-white/50 text-sm">Loading courses...</div>
                          ) : (
                            availableCourses.map(course => (
                              <label key={course._id} className="flex items-center gap-3 rounded-xl px-3 py-2 bg-white/5 cursor-pointer hover:bg-white/10 transition-colors">
                                <input
                                  type="checkbox"
                                  checked={form.enrolledCourses.includes(course._id)}
                                  onChange={e => {
                                    const checked = e.target.checked;
                                    setForm(prev => {
                                      const nextCourses = checked
                                        ? [...new Set([...(prev.enrolledCourses || []), course._id])]
                                        : prev.enrolledCourses.filter(id => id !== course._id);
                                      return { ...prev, enrolledCourses: nextCourses };
                                    });
                                  }}
                                  className="form-checkbox h-4 w-4 text-brand-gold rounded"
                                />
                                <span className="text-white/80 text-sm">{course.title}</span>
                              </label>
                            ))
                          )}
                        </div>
                        <p className="text-white/50 text-xs mt-2">
                          Select the course(s) this Student Manager will support. Assigning courses helps connect the admin with the correct student dashboard and course details.
                        </p>
                      </div>
                    )}
                    <div className="flex gap-3 justify-end pt-4">
                      <button
                        type="button"
                        onClick={() => setShowForm(false)}
                        className="px-4 py-2 rounded-lg border border-white/20 text-white hover:bg-white/5 transition-colors"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="btn-gold px-6 py-2 rounded-lg"
                      >
                        {editing ? 'Update' : 'Create'}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {/* Password Change Form */}
            {showPasswordForm && (
              <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                <div className="bg-brand-dark-2 rounded-2xl border border-white/10 p-8 w-full max-w-md">
                  <h2 className="font-display font-bold text-2xl text-white mb-4">Change Password</h2>
                  <form onSubmit={handlePasswordChange} className="space-y-4">
                    <div>
                      <label className="block text-white/70 text-sm mb-2">New Password</label>
                      <input
                        type="password"
                        value={passwordForm.password}
                        onChange={e => setPasswordForm(prev => ({ ...prev, password: e.target.value }))}
                        className="input-dark w-full"
                        placeholder="Min 6 characters"
                      />
                    </div>
                    <div>
                      <label className="block text-white/70 text-sm mb-2">Confirm Password</label>
                      <input
                        type="password"
                        value={passwordForm.confirmPassword}
                        onChange={e => setPasswordForm(prev => ({ ...prev, confirmPassword: e.target.value }))}
                        className="input-dark w-full"
                        placeholder="Confirm password"
                      />
                    </div>
                    <div className="flex gap-3 justify-end pt-4">
                      <button
                        type="button"
                        onClick={() => setShowPasswordForm(null)}
                        className="px-4 py-2 rounded-lg border border-white/20 text-white hover:bg-white/5 transition-colors"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="btn-gold px-6 py-2 rounded-lg"
                      >
                        Update Password
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {/* Admins Table */}
            {admins.length === 0 ? (
              <div className="rounded-xl border border-white/10 bg-white/5 p-8 text-center">
                <p className="text-white/50 mb-4">No admins yet</p>
                <button
                  onClick={startCreate}
                  className="btn-gold py-2 px-6 rounded-lg"
                >
                  Create First Admin
                </button>
              </div>
            ) : (
              <div className="rounded-xl border border-white/10 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="bg-brand-dark-2/50 border-b border-white/5">
                        <th className="px-6 py-4 text-left text-xs font-semibold text-white/70 uppercase tracking-wider">Name</th>
                        <th className="px-6 py-4 text-left text-xs font-semibold text-white/70 uppercase tracking-wider">Email</th>
                        <th className="px-6 py-4 text-left text-xs font-semibold text-white/70 uppercase tracking-wider">Level</th>
                        <th className="px-6 py-4 text-left text-xs font-semibold text-white/70 uppercase tracking-wider">Courses</th>
                        <th className="px-6 py-4 text-left text-xs font-semibold text-white/70 uppercase tracking-wider">Created</th>
                        <th className="px-6 py-4 text-left text-xs font-semibold text-white/70 uppercase tracking-wider">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {admins.map(admin => (
                        <tr key={admin._id} className="hover:bg-white/5 transition-colors">
                          <td className="px-6 py-4">
                            <div className="font-semibold text-white">{admin.name}</div>
                          </td>
                          <td className="px-6 py-4 text-white/70">{admin.email}</td>
                          <td className="px-6 py-4">
                            <span className={`text-xs px-2 py-1 rounded-full font-semibold ${
                              admin.adminLevel === 'super' ? 'bg-red-500/20 text-red-400' :
                              admin.adminLevel === 'full' ? 'bg-blue-500/20 text-blue-400' :
                              'bg-green-500/20 text-green-400'
                            }`}>
                              {admin.adminLevel === 'super' ? '👑 Super' :
                               admin.adminLevel === 'full' ? '🔧 Full' :
                               '👥 Student Mgr'}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-white/70 text-sm">
                            {admin.enrolledCourses?.length || 0}
                          </td>
                          <td className="px-6 py-4 text-white/50 text-sm">
                            {new Date(admin.createdAt).toLocaleDateString()}
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => startEdit(admin)}
                                className="text-sm px-3 py-1.5 rounded-lg bg-blue-500/20 text-blue-400 hover:bg-blue-500/30 transition-colors"
                              >
                                Edit
                              </button>
                              <button
                                onClick={() => setShowPasswordForm(admin._id)}
                                className="text-sm px-3 py-1.5 rounded-lg bg-purple-500/20 text-purple-400 hover:bg-purple-500/30 transition-colors"
                              >
                                Password
                              </button>
                              <button
                                onClick={() => {
                                  if (window.confirm('Are you sure you want to delete this admin?')) {
                                    handleDelete(admin._id);
                                  }
                                }}
                                disabled={deleting === admin._id}
                                className="text-sm px-3 py-1.5 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 transition-colors disabled:opacity-50"
                              >
                                {deleting === admin._id ? 'Deleting...' : 'Delete'}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </AdminLayout>
  );
}