const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const { User, Course, Certificate } = require('./src/models');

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
    const token = jwt.sign({ id: admin._id }, 'your_super_secret_jwt_key_change_this_in_production');

    console.log('Admin token created');

    // Test the API call using http module instead of fetch
    const http = require('http');

    const postData = JSON.stringify({
      studentId: student._id.toString(),
      courseId: course._id.toString(),
      title: 'Test Certificate',
      description: 'Testing PDF generation'
    });

    const options = {
      hostname: 'localhost',
      port: 5001,
      path: '/api/admin/certificates',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
        'Content-Length': Buffer.byteLength(postData)
      }
    };

    const req = http.request(options, (res) => {
      console.log(`Status: ${res.statusCode}`);
      console.log(`Headers:`, res.headers);

      res.setEncoding('utf8');
      let body = '';
      res.on('data', (chunk) => {
        body += chunk;
      });
      res.on('end', () => {
        console.log('Response:', body);
        process.exit(0);
      });
    });

    req.on('error', (e) => {
      console.error(`Problem with request: ${e.message}`);
      process.exit(1);
    });

    req.write(postData);
    req.end();

  } catch (err) {
    console.error('Error:', err.message);
    process.exit(1);
  }
}

test();