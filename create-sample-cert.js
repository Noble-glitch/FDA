async function createSampleCertificate() {
  try {
    // Step 1: Login as admin
    console.log('🔐 Logging in...');
    const loginRes = await fetch('http://localhost:5001/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@elementedge.com.ng',
        password: 'Admin@ElementEdge2024'
      })
    });

    if (!loginRes.ok) {
      throw new Error('Login failed: ' + loginRes.status);
    }

    const loginData = await loginRes.json();
    const token = loginData.token;
    console.log('✅ Admin logged in');

    // Step 2: Get students list
    console.log('📚 Fetching students...');
    const studentsRes = await fetch('http://localhost:5001/api/admin/students?limit=100', {
      headers: { Authorization: `Bearer ${token}` }
    });

    if (!studentsRes.ok) {
      throw new Error('Failed to fetch students: ' + studentsRes.status);
    }

    const studentsData = await studentsRes.json();
    const students = studentsData.students || [];
    
    if (!students.length) {
      console.log('❌ No students found in database');
      return;
    }

    // Find demo student
    const student = students.find(s => s.email === 'demo@student.com');
    if (!student) {
      console.log('❌ Demo student not found');
      console.log('Available students:', students.map(s => s.email));
      return;
    }

    console.log('✅ Found student:', student.name);

    // Get first enrolled course
    const course = student.enrolledCourses?.[0];
    if (!course) {
      console.log('❌ Student has no enrolled courses');
      return;
    }

    console.log('✅ Found course:', course.title);

    // Step 3: Create certificate
    console.log('📝 Creating certificate...');
    const certRes = await fetch('http://localhost:5001/api/admin/certificates', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({
        studentId: student._id,
        courseId: course._id,
        title: 'Professional Certificate of Completion',
        description: `This certifies that ${student.name} has successfully completed the ${course.title} course at FirstLine Digital Academy with distinction.`
      })
    });

    if (!certRes.ok) {
      const errData = await certRes.json();
      throw new Error('Certificate creation failed: ' + (errData.error || certRes.status));
    }

    const certData = await certRes.json();
    const certId = certData.certificate._id;

    console.log('\n✅ Certificate created successfully!');
    console.log('═'.repeat(60));
    console.log('📄 Certificate Details:');
    console.log('  ID:', certId);
    console.log('  Student:', student.name);
    console.log('  Email:', student.email);
    console.log('  Course:', course.title);
    console.log('═'.repeat(60));
    console.log('🔗 Verification URL: http://localhost:3001/verify/' + certId);
    console.log('═'.repeat(60));

  } catch (error) {
    console.error('\n❌ Error:', error.message);
    process.exit(1);
  }
}

createSampleCertificate();