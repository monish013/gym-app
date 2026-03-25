const nodemailer = require('nodemailer');

const createTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: parseInt(process.env.EMAIL_PORT) || 587,
    secure: false,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS
    }
  });
};

const sendOTPEmail = async ({ to, name, otp, isResend = false }) => {
  const transporter = createTransporter();
  const expiresMinutes = process.env.OTP_EXPIRES_MINUTES || 10;

  const mailOptions = {
    from: process.env.EMAIL_FROM,
    to,
    subject: `${isResend ? 'Resent: ' : ''}Your GymApp Verification Code - ${otp}`,
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Email Verification</title>
      </head>
      <body style="margin:0;padding:0;background-color:#0a0a0a;font-family:'Segoe UI',Arial,sans-serif;">
        <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#0a0a0a;padding:40px 20px;">
          <tr>
            <td align="center">
              <table width="560" cellpadding="0" cellspacing="0" style="background-color:#111111;border-radius:16px;overflow:hidden;border:1px solid #222;">
                <!-- Header -->
                <tr>
                  <td style="background:linear-gradient(135deg,#e8ff00,#b8cc00);padding:32px;text-align:center;">
                    <h1 style="margin:0;color:#0a0a0a;font-size:28px;font-weight:900;letter-spacing:-1px;">💪GymApp</h1>
                    <p style="margin:6px 0 0;color:#333;font-size:13px;letter-spacing:2px;text-transform:uppercase;">Verification Required</p>
                  </td>
                </tr>
                <!-- Body -->
                <tr>
                  <td style="padding:40px 36px;">
                    <p style="color:#aaa;font-size:16px;margin:0 0 8px;">Hey <strong style="color:#fff;">${name}</strong>,</p>
                    <p style="color:#666;font-size:15px;margin:0 0 32px;line-height:1.6;">
                      ${isResend ? 'You requested a new OTP. Here\'s your fresh verification code:' : 'Welcome to GymApp! Use the code below to verify your account:'}
                    </p>

                    <!-- OTP Box -->
                    <div style="background:#1a1a1a;border:2px solid #e8ff00;border-radius:12px;padding:28px;text-align:center;margin-bottom:32px;">
                      <p style="margin:0 0 8px;color:#666;font-size:12px;letter-spacing:3px;text-transform:uppercase;">Your Verification Code</p>
                      <span style="font-size:48px;font-weight:900;color:#e8ff00;letter-spacing:12px;font-family:'Courier New',monospace;">${otp}</span>
                      <p style="margin:12px 0 0;color:#555;font-size:12px;">Expires in ${expiresMinutes} minutes</p>
                    </div>

                    <p style="color:#555;font-size:13px;line-height:1.6;margin:0;">
                      If you didn't create an account with GymApp, you can safely ignore this email.
                      Never share this code with anyone.
                    </p>
                  </td>
                </tr>
                <!-- Footer -->
                <tr>
                  <td style="background:#0d0d0d;padding:20px 36px;border-top:1px solid #222;">
                    <p style="margin:0;color:#444;font-size:12px;text-align:center;">
                      © ${new Date().getFullYear()} GymApp. All rights reserved.
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `
  };

  await transporter.sendMail(mailOptions);
};

module.exports = { sendOTPEmail };
