// email.js - Email service
const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.SMTP_PORT) || 587,
  secure: false,
  auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
});

const FROM = `"FirstLine Digital Academy" <${process.env.SMTP_USER}>`;

exports.sendWelcomeEmail = async ({ user, courses, isNew, tempPassword }) => {
  const courseList = courses.map(c => `<li>${c.title || c}</li>`).join('');
  const loginInfo = isNew
    ? `<p><strong>Your login credentials:</strong><br>Email: ${user.email}<br>Password: ${tempPassword}<br><em>Please change your password after first login.</em></p>`
    : `<p>These courses have been added to your existing account.</p>`;

  await transporter.sendMail({
    from: FROM, to: user.email,
    subject: '🎉 Welcome to FirstLine Digital Academy — Enrolment Confirmed!',
    html: `
      <div style="font-family:sans-serif;max-width:600px;margin:auto;background:#f9f9f9;padding:32px;border-radius:12px">
        <img src="${process.env.FRONTEND_URL}/logo.png" alt="FirstLine Digital Academy" style="height:50px;margin-bottom:24px"/>
        <h2 style="color:#1a0533">Welcome to FirstLine Digital Academy, ${user.name}! 🚀</h2>
        <p>Your enrolment has been confirmed and your account is now active.</p>
        <p><strong>Your enrolled courses:</strong></p>
        <ul>${courseList}</ul>
        ${loginInfo}
        <a href="${process.env.FRONTEND_URL}/login" style="display:inline-block;background:#2563EB;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:bold;margin-top:16px">Go to Login →</a>
        <hr style="margin:32px 0;border:none;border-top:1px solid #ddd"/>
        <p style="font-size:12px;color:#888">FirstLine Digital Academy | <a href="https://elementedge.com.ng">elementedge.com.ng</a></p>
      </div>
    `
  });
};

exports.sendVerificationEmail = async ({ user, token }) => {
  const verifyUrl = `${process.env.FRONTEND_URL}/verify-email?token=${token}`;
  await transporter.sendMail({
    from: FROM,
    to: user.email,
    subject: 'Verify your FirstLine Digital Academy email address',
    html: `
      <div style="font-family:sans-serif;max-width:600px;margin:auto;background:#f9f9f9;padding:32px;border-radius:12px">
        <img src="${process.env.FRONTEND_URL}/logo.png" alt="FirstLine Digital Academy" style="height:50px;margin-bottom:24px"/>
        <h2 style="color:#1a0533">Verify your email address</h2>
        <p>Hi ${user.name},</p>
        <p>Thanks for signing up at FirstLine Digital Academy. Please verify your email address to activate your account and continue to payment.</p>
        <a href="${verifyUrl}" style="display:inline-block;background:#2563EB;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:bold;margin-top:16px">Verify Email</a>
        <p style="margin-top:24px;color:#555;font-size:14px">If the button does not work, copy and paste this link into your browser:</p>
        <p style="font-size:13px;color:#888;word-break:break-all">${verifyUrl}</p>
        <hr style="margin:32px 0;border:none;border-top:1px solid #ddd"/>
        <p style="font-size:12px;color:#888">If you did not create an account, you can safely ignore this message.</p>
      </div>
    `
  });
};

exports.sendCertificateEmail = async ({ user, course, certId }) => {
  await transporter.sendMail({
    from: FROM, to: user.email,
    subject: `🏆 Your ${course.title} Certificate is Ready!`,
    html: `
      <div style="font-family:sans-serif;max-width:600px;margin:auto;background:#f9f9f9;padding:32px;border-radius:12px">
        <h2 style="color:#1a0533">Congratulations, ${user.name}! 🎓</h2>
        <p>You have successfully completed <strong>${course.title}</strong> at FirstLine Digital Academy.</p>
        <p>Your certificate is now available for download from your dashboard.</p>
        <p style="font-size:12px;color:#888">Certificate ID: ${certId}</p>
        <p style="font-size:12px;color:#888">Verify at: ${process.env.FRONTEND_URL}/verify/${certId}</p>
        <a href="${process.env.FRONTEND_URL}/dashboard/certificates" style="display:inline-block;background:#c9a227;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:bold;margin-top:16px">Download Certificate →</a>
      </div>
    `
  });
};
