const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// ══════════════════════════════════════════════
// USER MODEL
// ══════════════════════════════════════════════
const userSchema = new mongoose.Schema({
  name:          { type: String, required: true, trim: true },
  email:         { type: String, required: true, unique: true, lowercase: true, trim: true },
  password:      { type: String, required: true, minlength: 6 },
  role:          { type: String, enum: ['student', 'admin'], default: 'student' },
  adminLevel:    { type: String, enum: ['super', 'full', 'student-manager'], default: null }, // For admins only
  phone:         { type: String, trim: true },
  isEmailVerified:           { type: Boolean, default: false },
  emailVerificationToken:    { type: String, select: false },
  emailVerificationTokenExpires: { type: Date, select: false },
  avatar:        { type: String },
  isActive:      { type: Boolean, default: true },
  enrolledCourses: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Course' }],
  completedCourses:[{ type: mongoose.Schema.Types.ObjectId, ref: 'Course' }],
  certificates:  [{ type: mongoose.Schema.Types.ObjectId, ref: 'Certificate' }],
  lastLogin:     { type: Date },
  createdAt:     { type: Date, default: Date.now },
}, { timestamps: true });

userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});
userSchema.methods.comparePassword = function(pw) {
  return bcrypt.compare(pw, this.password);
};
userSchema.methods.toJSON = function() {
  const obj = this.toObject();
  delete obj.password;
  delete obj.emailVerificationToken;
  delete obj.emailVerificationTokenExpires;
  return obj;
};

// ══════════════════════════════════════════════
// COURSE MODEL
// ══════════════════════════════════════════════
const courseSchema = new mongoose.Schema({
  title:       { type: String, required: true, trim: true },
  slug:        { type: String, required: true, unique: true },
  description: { type: String, required: true },
  shortDesc:   { type: String, required: true },
  price:       { type: Number, required: true, default: 50000 },
  duration:    { type: String, default: '2 Weeks Live Session' },
  icon:        { type: String },
  color:       { type: String, default: '#5B2D8E' },
  highlights:  [String],
  curriculum:  [{
    week:    Number,
    title:   String,
    topics:  [String],
  }],
  instructor:  { type: String, default: 'FirstLine Digital Academy Team' },
  isActive:    { type: Boolean, default: true },
  enrolledCount: { type: Number, default: 0 },
  order:       { type: Number, default: 0 },
}, { timestamps: true });

// ══════════════════════════════════════════════
// PAYMENT MODEL
// ══════════════════════════════════════════════
const paymentSchema = new mongoose.Schema({
  student:      { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  email:        { type: String, required: true },
  name:         { type: String, required: true },
  courses:      [{ type: mongoose.Schema.Types.ObjectId, ref: 'Course' }],
  amount:       { type: Number, required: true },
  discount:     { type: Number, default: 0 },
  reference:    { type: String, required: true, unique: true },
  paystackRef:  { type: String },
  status:       { type: String, enum: ['pending','success','failed'], default: 'pending' },
  metadata:     { type: Object },
  verifiedAt:   { type: Date },
}, { timestamps: true });

// ══════════════════════════════════════════════
// SESSION MODEL (Live Classes)
// ══════════════════════════════════════════════
const sessionSchema = new mongoose.Schema({
  course:       { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  title:        { type: String, required: true },
  description:  { type: String },
  meetLink:     { type: String },
  scheduledAt:  { type: Date, required: true },
  durationMins: { type: Number, default: 120 },
  week:         { type: Number },
  sessionNumber:{ type: Number },
  status:       { type: String, enum: ['scheduled','live','completed','cancelled'], default: 'scheduled' },
  attendees:    [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  recording:    { type: mongoose.Schema.Types.ObjectId, ref: 'Recording' },
}, { timestamps: true });

// ══════════════════════════════════════════════
// ATTENDANCE MODEL
// ══════════════════════════════════════════════
const attendanceSchema = new mongoose.Schema({
  student:  { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  session:  { type: mongoose.Schema.Types.ObjectId, ref: 'Session', required: true },
  course:   { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  status:   { type: String, enum: ['present','absent','late'], default: 'present' },
  joinedAt: { type: Date },
  markedBy: { type: String, enum: ['auto','admin'], default: 'admin' },
}, { timestamps: true });

// Unique: one attendance record per student per session
attendanceSchema.index({ student: 1, session: 1 }, { unique: true });

// ══════════════════════════════════════════════
// RECORDING MODEL
// ══════════════════════════════════════════════
const recordingSchema = new mongoose.Schema({
  session:    { type: mongoose.Schema.Types.ObjectId, ref: 'Session', required: true },
  course:     { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  title:      { type: String, required: true },
  filename:   { type: String },
  filePath:   { type: String },
  fileSize:   { type: Number },
  duration:   { type: String },
  mimeType:   { type: String, default: 'video/mp4' },
  uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  isActive:   { type: Boolean, default: true },
}, { timestamps: true });

// ══════════════════════════════════════════════
// PROGRESS MODEL
// ══════════════════════════════════════════════
const progressSchema = new mongoose.Schema({
  student:          { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  course:           { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  sessionsAttended: { type: Number, default: 0 },
  totalSessions:    { type: Number, default: 0 },
  recordingsWatched:[{ type: mongoose.Schema.Types.ObjectId, ref: 'Recording' }],
  percentComplete:  { type: Number, default: 0 },
  isCompleted:      { type: Boolean, default: false },
  completedAt:      { type: Date },
}, { timestamps: true });

progressSchema.index({ student: 1, course: 1 }, { unique: true });

// ══════════════════════════════════════════════
// CERTIFICATE MODEL
// ══════════════════════════════════════════════
const certificateSchema = new mongoose.Schema({
  student:    { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  course:     { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  title:      { type: String, default: 'Certificate of Completion' },
  description: { type: String, default: '' },
  certificateId: { type: String, required: true, unique: true },
  issuedAt:   { type: Date, default: Date.now },
  filePath:   { type: String },
  qrCodeUrl:  { type: String },
  verifyUrl:  { type: String },
  isValid:    { type: Boolean, default: true },
}, { timestamps: true });

// ══════════════════════════════════════════════
// ANNOUNCEMENT MODEL
// ══════════════════════════════════════════════
const announcementSchema = new mongoose.Schema({
  title:     { type: String, required: true },
  content:   { type: String, required: true },
  type:      { type: String, enum: ['global','course'], default: 'global' },
  course:    { type: mongoose.Schema.Types.ObjectId, ref: 'Course' },
  author:    { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  isActive:  { type: Boolean, default: true },
  pinned:    { type: Boolean, default: false },
  expiresAt: { type: Date },
  comments: [{
    author:   { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    name:     { type: String },
    role:     { type: String, enum: ['student','admin'] },
    message:  { type: String, required: true },
    createdAt:{ type: Date, default: Date.now },
  }],
  reactions: {
    likes:  { type: Number, default: 0 },
    hearts: { type: Number, default: 0 },
    clap:   { type: Number, default: 0 },
  },
}, { timestamps: true });

const testimonialSchema = new mongoose.Schema({
  student:  { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name:     { type: String, required: true },
  course:   { type: mongoose.Schema.Types.ObjectId, ref: 'Course' },
  message:  { type: String, required: true },
  rating:   { type: Number, min: 1, max: 5 },
  status:   { type: String, enum: ['pending','approved','rejected'], default: 'pending' },
}, { timestamps: true });

// ══════════════════════════════════════════════
// EXPORTS
// ══════════════════════════════════════════════
module.exports = {
  User:         mongoose.model('User',         userSchema),
  Course:       mongoose.model('Course',       courseSchema),
  Payment:      mongoose.model('Payment',      paymentSchema),
  Session:      mongoose.model('Session',      sessionSchema),
  Attendance:   mongoose.model('Attendance',   attendanceSchema),
  Recording:    mongoose.model('Recording',    recordingSchema),
  Progress:     mongoose.model('Progress',     progressSchema),
  Certificate:  mongoose.model('Certificate',  certificateSchema),
  Announcement: mongoose.model('Announcement', announcementSchema),
  Testimonial:  mongoose.model('Testimonial',  testimonialSchema),
};
