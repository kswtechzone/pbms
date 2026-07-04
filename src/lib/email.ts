import nodemailer from "nodemailer"

const smtpHost = process.env.SMTP_HOST
const smtpPort = process.env.SMTP_PORT ? Number(process.env.SMTP_PORT) : 587
const smtpUser = process.env.SMTP_USER
const smtpPass = process.env.SMTP_PASS
const smtpFrom = process.env.SMTP_FROM || "noreply@kswms.app"

function getTransporter() {
  if (!smtpHost || !smtpUser || !smtpPass) return null
  return nodemailer.createTransport({
    host: smtpHost,
    port: smtpPort,
    secure: smtpPort === 465,
    auth: { user: smtpUser, pass: smtpPass },
  })
}

export async function sendOtpEmail(email: string, name: string, otp: string): Promise<boolean> {
  const transporter = getTransporter()

  if (!transporter) {
    console.log(`[DEV] OTP for ${name} <${email}>: ${otp}`)
    return true
  }

  try {
    await transporter.sendMail({
      from: smtpFrom,
      to: email,
      subject: "Your KSWMS verification code",
      html: `
        <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto;">
          <h2 style="color: #4f46e5;">KSWMS</h2>
          <p>Hi ${name},</p>
          <p>Your verification code is:</p>
          <div style="font-size: 32px; font-weight: bold; letter-spacing: 8px; text-align: center;
                      padding: 16px; background: #f4f4f5; border-radius: 8px; margin: 16px 0;">
            ${otp}
          </div>
          <p style="color: #71717a;">This code expires in 10 minutes. If you didn't request this, ignore this email.</p>
          <hr style="border: none; border-top: 1px solid #e4e4e7;" />
          <p style="color: #a1a1aa; font-size: 12px;">KSWMS — Salon Management System</p>
        </div>
      `,
    })
    return true
  } catch (err) {
    console.error("Failed to send email:", err)
    return false
  }
}
