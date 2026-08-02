require('dotenv').config();
const mongoose = require('mongoose');
const { User, Course } = require('../models');

const COURSES = [
  {
    title: 'Data Analytics',
    slug: 'data-analytics',
    shortDesc: 'Master data analysis, visualisation, and business intelligence tools to transform raw data into actionable insights.',
    description: 'This intensive 2-week live programme covers everything from data cleaning and exploration to advanced visualisation and dashboard creation. You will work with real-world datasets using Excel, SQL, Python, and Power BI — leaving with a portfolio-ready project and the skills employers demand.',
    price: 50000,
    duration: '2 Weeks Live Session',
    icon: '📊',
    color: '#2563EB',
    order: 1,
    highlights: [
      'Excel & Google Sheets Mastery',
      'SQL for Data Querying',
      'Python (Pandas & NumPy)',
      'Power BI Dashboards',
      'Data Storytelling & Reporting',
      'Real-World Capstone Project',
    ],
    curriculum: [
      { week: 1, title: 'Foundations & Tools', topics: ['Data concepts & lifecycle','Excel advanced functions','SQL fundamentals','Data cleaning techniques','Intro to Python & Pandas'] },
      { week: 2, title: 'Analysis & Visualisation', topics: ['Exploratory data analysis','Statistical analysis','Power BI dashboard creation','Data storytelling','Capstone project presentation'] },
    ],
  },
  {
    title: 'AI Automation',
    slug: 'ai-automation',
    shortDesc: 'Learn to build intelligent automation workflows using cutting-edge AI tools — no coding required.',
    description: 'Discover how to automate repetitive business tasks, build AI-powered workflows, and integrate tools like ChatGPT, n8n, Make.com, and Zapier. This course is designed for professionals and entrepreneurs who want to use AI as a superpower to save time and scale their output.',
    price: 50000,
    duration: '2 Weeks Live Session',
    icon: '🤖',
    color: '#7C3AED',
    order: 2,
    highlights: [
      'Prompt Engineering Mastery',
      'n8n & Make.com Workflows',
      'ChatGPT API Integration',
      'Business Process Automation',
      'AI Tool Ecosystem Overview',
      'Build & Deploy Your Own Bot',
    ],
    curriculum: [
      { week: 1, title: 'AI Foundations & Prompt Engineering', topics: ['AI landscape & opportunities','Prompt engineering techniques','ChatGPT & Claude for business','Zapier/Make.com automation','Workflow design principles'] },
      { week: 2, title: 'Advanced Automation & Deployment', topics: ['n8n workflow building','API integrations','AI agents & multi-step automations','Business use cases','Capstone automation project'] },
    ],
  },
  {
    title: 'Web Development & Design',
    slug: 'web-development-design',
    shortDesc: 'Go from zero to building beautiful, responsive websites using HTML, CSS, JavaScript, and modern frameworks.',
    description: 'This hands-on programme takes you through the full spectrum of web development — from structuring pages with HTML to styling with CSS and Tailwind, adding interactivity with JavaScript, and deploying your site live. You will also cover UI/UX principles to ensure your sites look as good as they function.',
    price: 50000,
    duration: '2 Weeks Live Session',
    icon: '💻',
    color: '#059669',
    order: 3,
    highlights: [
      'HTML5 & CSS3 Fundamentals',
      'Responsive Design & Tailwind CSS',
      'JavaScript Interactivity',
      'UI/UX Principles',
      'Git & GitHub Version Control',
      'Deploy Your Live Website',
    ],
    curriculum: [
      { week: 1, title: 'Structure & Styling', topics: ['HTML5 semantics & structure','CSS3 & Flexbox/Grid','Tailwind CSS utility framework','Responsive design principles','UI/UX fundamentals'] },
      { week: 2, title: 'Interactivity & Deployment', topics: ['JavaScript essentials','DOM manipulation','Form validation','Git & GitHub','Deploy with Vercel/Netlify'] },
    ],
  },
  {
    title: 'Graphic Design',
    slug: 'graphic-design',
    shortDesc: 'Create stunning visual content for brands, social media, and marketing using Canva, Adobe tools, and design principles.',
    description: 'Learn the foundations of graphic design and apply them professionally using industry tools. From logo design to social media graphics and brand identity, this course equips you with both the creative eye and the technical skills to produce professional-grade visual content.',
    price: 50000,
    duration: '2 Weeks Live Session',
    icon: '🎨',
    color: '#DC2626',
    order: 4,
    highlights: [
      'Design Principles & Colour Theory',
      'Typography Mastery',
      'Canva Pro Workflow',
      'Adobe Photoshop & Illustrator Basics',
      'Brand Identity Design',
      'Social Media Graphics & Ads',
    ],
    curriculum: [
      { week: 1, title: 'Design Fundamentals', topics: ['Design principles & elements','Colour theory & psychology','Typography essentials','Canva Pro mastery','Logo & brand mark design'] },
      { week: 2, title: 'Applied Design & Branding', topics: ['Adobe tools overview','Social media content design','Marketing material design','Brand identity package','Portfolio project presentation'] },
    ],
  },
  {
    title: 'Content Strategy',
    slug: 'content-strategy',
    shortDesc: 'Build a powerful content engine — learn to plan, create, and distribute content that drives real business growth.',
    description: 'In the digital age, content is king — but strategy is the kingdom. This course teaches you how to develop a content strategy from scratch, create compelling copy for different platforms, leverage SEO, and use analytics to continuously improve your content performance.',
    price: 50000,
    duration: '2 Weeks Live Session',
    icon: '📝',
    color: '#D97706',
    order: 5,
    highlights: [
      'Content Strategy Framework',
      'Copywriting for Digital Platforms',
      'SEO Content Optimisation',
      'Social Media Content Planning',
      'Email Marketing Fundamentals',
      'Content Analytics & Performance',
    ],
    curriculum: [
      { week: 1, title: 'Strategy & Planning', topics: ['Content strategy framework','Audience research & personas','Content calendar creation','Copywriting essentials','SEO fundamentals'] },
      { week: 2, title: 'Execution & Growth', topics: ['Platform-specific content','Email marketing','Content distribution','Analytics & KPIs','Capstone content campaign'] },
    ],
  },
];

async function seed() {
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/elementedge');
  console.log('Connected to MongoDB');

  // Clear existing
  await Course.deleteMany({});
  await User.deleteMany({ email: { $in: ['admin@elementedge.com.ng', 'demo@student.com'] } });

  // Seed courses
  const courses = await Course.insertMany(COURSES);
  console.log(`✅ ${courses.length} courses seeded`);

  // Seed admin
  const admin = await User.create({
    name:     'Element Edge Admin',
    email:    'admin@elementedge.com.ng',
    password: 'Admin@ElementEdge2024',
    role:     'admin',
    isActive: true,
    isEmailVerified: true,
  });
  console.log(`✅ Admin created: admin@elementedge.com.ng / Admin@ElementEdge2024`);

  // Seed demo student
  const student = await User.create({
    name:             'Demo Student',
    email:            'demo@student.com',
    password:         'Demo@1234',
    role:             'student',
    isActive:         true,
    isEmailVerified: true,
    enrolledCourses:  [courses[0]._id, courses[1]._id],
  });
  console.log(`✅ Demo student: demo@student.com / Demo@1234`);

  console.log('\n🎉 Seed complete!');
  process.exit(0);
}

seed().catch(err => { console.error(err); process.exit(1); });
