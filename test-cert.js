const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const User = require('./src/models').User;
const Course = require('./src/models').Course;
const Certificate = require('./src/models').Certificate;

async function test() {
  try {
    await mongoose.connect('mongodb://localhost:27017/elementedge');

    // Get admin user
    const admin = await User.findOne({ role: 'admin' });
    if (!admin) {
      console.log('No admin user found');
      return;
    }

    // Get student and course
    const student = await User.findOne({ role: 'student' });
    const course = await Course.findOne({});

    if (!student || !course) {
      console.log('No student or course found');
      return;
    }

    console.log('Creating certificate for:', student.name, 'Course:', course.title);

    // Create token for admin
    const token = jwt.sign({ _id: admin._id, role: admin.role }, process.env.JWT_SECRET || 'your-secret-key');

    // Make request
    const fetch = require('node-fetch');
    const response = await fetch('http://localhost:5001/api/admin/certificates', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        studentId: student._id.toString(),
        courseId: course._id.toString(),
        title: 'Test Certificate',
        description: 'Testing PDF generation'
      })
    });

    const result = await response.json();
    console.log('Certificate creation result:', result);

  } catch (err) {
    console.error('Error:', err.message);
  } finally {
    process.exit(0);
  }
}

test();