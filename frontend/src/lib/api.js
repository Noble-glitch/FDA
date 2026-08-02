// lib/api.js — Axios client
import axios from 'axios';

const API = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api',
  timeout: 30000,
});

// Attach JWT automatically
API.interceptors.request.use(config => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('ee_token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle 401 — auto logout
API.interceptors.response.use(
  res => res,
  err => {
    if (err.response?.status === 401 && typeof window !== 'undefined') {
      localStorage.removeItem('ee_token');
      localStorage.removeItem('ee_user');
      if (!window.location.pathname.includes('/login')) {
        window.location.href = '/login';
      }
    }
    // Log errors for debugging in development
    if (process.env.NODE_ENV === 'development') {
      console.warn('[API Error]', {
        status: err.response?.status,
        message: err.response?.data?.error || err.message,
        endpoint: err.config?.url,
      });
    }
    return Promise.reject(err);
  }
);

export default API;

// ── Auth helpers ──────────────────────────────────────────────────
export const authAPI = {
  login:          data  => API.post('/auth/login', data),
  register:       data  => API.post('/auth/register', data),
  verifyEmail:    token => API.get(`/auth/verify-email?token=${token}`),
  me:             ()    => API.get('/auth/me'),
  updatePassword: data  => API.put('/auth/update-password', data),
  updateProfile:  data  => API.put('/auth/update-profile', data),
};

// ── Courses ───────────────────────────────────────────────────────
export const coursesAPI = {
  getAll:   ()     => API.get('/courses', {
    timeout: 10000, // 10 second timeout
    headers: {
      'Cache-Control': 'max-age=300' // Cache for 5 minutes
    }
  }),
  getOne:   slug   => API.get(`/courses/${slug}`),
  create:   data   => API.post('/courses', data),
  update:   (id,d) => API.put(`/courses/${id}`, d),
  delete:   id     => API.delete(`/courses/${id}`),
};

// ── Payments ──────────────────────────────────────────────────────
export const paymentsAPI = {
  initialize: data => {
    if (data.avatar) {
      // Has file
      const formData = new FormData();
      Object.keys(data).forEach(key => {
        if (key === 'avatar') {
          formData.append(key, data[key]);
        } else {
          formData.append(key, data[key]);
        }
      });
      return API.post('/payments/initialize', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
    } else {
      // No file, just JSON
      return API.post('/payments/initialize', data);
    }
  },
  verify:     reference => API.get(`/payments/verify/${reference}`),
  history:    ()        => API.get('/payments/history'),
};

// ── Sessions ──────────────────────────────────────────────────────
export const sessionsAPI = {
  byCourse:   courseId  => API.get(`/sessions/course/${courseId}`),
  upcoming:   ()        => API.get('/sessions/upcoming'),
  getAll:     ()        => API.get('/sessions'),
  create:     data      => API.post('/sessions', data),
  update:     (id,d)    => API.put(`/sessions/${id}`, d),
  delete:     id        => API.delete(`/sessions/${id}`),
  markAttend: (id,data) => API.post(`/sessions/${id}/attendance`, data),
};

// ── Recordings ────────────────────────────────────────────────────
export const recordingsAPI = {
  byCourse:   courseId => API.get(`/recordings/course/${courseId}`),
  upload:     formData => API.post('/recordings', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 300000,
  }),
  delete: id => API.delete(`/recordings/${id}`),
  streamUrl: id => `${process.env.NEXT_PUBLIC_API_URL}/recordings/stream/${id}`,
};

// ── Certificates ──────────────────────────────────────────────────
export const certsAPI = {
  generate: courseId  => API.post(`/certificates/generate/${courseId}`),
  my:       ()        => API.get('/certificates/my'),
  verify:   certId    => API.get(`/certificates/verify/${certId}`),
  download: async (certId) => {
    const response = await API.get(`/certificates/download/${certId}`, {
      responseType: 'blob',
    });
    return response.data;
  },
  downloadUrl: certId => `${process.env.NEXT_PUBLIC_API_URL}/certificates/download/${certId}`,
};

// ── Announcements ─────────────────────────────────────────────────
export const announcementsAPI = {
  getAll:    ()        => API.get('/announcements'),
  create:    data      => API.post('/announcements', data),
  update:    (id, d)   => API.put(`/announcements/${id}`, d),
  delete:    id        => API.delete(`/announcements/${id}`),
  comment:   (id, data) => API.post(`/announcements/${id}/comments`, data),
  react:     (id, type) => API.post(`/announcements/${id}/reactions`, { type }),
};

export const testimonialsAPI = {
  getAll:  ()        => API.get('/testimonials'),
  submit:  data      => API.post('/testimonials', data),
  mine:    ()        => API.get('/testimonials/mine'),
  pending: ()        => API.get('/testimonials/pending'),
  update:  (id, d)   => API.put(`/testimonials/${id}`, d),
};

// ── Students (dashboard) ──────────────────────────────────────────
export const studentsAPI = {
  dashboard:       ()         => API.get('/students/dashboard'),
  attendance:      courseId   => API.get(`/students/attendance/${courseId}`),
};

// ── Admin ─────────────────────────────────────────────────────────
export const adminAPI = {
  stats:           ()            => API.get('/admin/stats'),
  students:        params        => API.get('/admin/students', { params }),
  student:         id            => API.get(`/admin/students/${id}`),
  createStudent:   data          => API.post('/admin/students', data),
  updateStudent:   (id, data)    => API.put(`/admin/students/${id}`, data),
  deleteStudent:   id            => API.delete(`/admin/students/${id}`),
  enrolStudent:    (id, data)    => API.post(`/admin/students/${id}/enrol`, data),
  unenrolStudent:  (id, cId)     => API.delete(`/admin/students/${id}/enrol/${cId}`),
  toggleStudent:   id            => API.patch(`/admin/students/${id}/toggle`),
  verifyStudentEmail: id          => API.patch(`/admin/students/${id}/verify-email`),
  verifyStudentEmails: data       => API.patch('/admin/students/verify-emails', data),
  payments:        ()            => API.get('/admin/payments'),
  courses:         ()            => API.get('/admin/courses'),
  sessionAttend:   sessionId     => API.get(`/admin/sessions/${sessionId}/attendance`),
  // Admin Management
  allAdmins:       ()            => API.get('/admin/admins'),
  getAdmin:        id            => API.get(`/admin/admins/${id}`),
  createAdmin:     data          => API.post('/admin/create-admin', data),
  updateAdmin:     (id, data)    => API.put(`/admin/admins/${id}`, data),
  updatePassword:  (id, data)    => API.patch(`/admin/admins/${id}/password`, data),
  deleteAdmin:     id            => API.delete(`/admin/admins/${id}`),
  // Certificate Management
  certificates:    ()            => API.get('/admin/certificates'),
  createCertificate: data        => API.post('/admin/certificates', data),
  deleteCertificate: id          => API.delete(`/admin/certificates/${id}`),
  // Course Completion
  completeCourse:  (studentId, courseId) => API.post(`/admin/students/${studentId}/complete-course/${courseId}`),
  bulkCompleteCourses: data      => API.post('/admin/students/bulk-complete', data),
};
