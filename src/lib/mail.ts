// Outgoing email over SMTP (nodemailer). Without SMTP settings outside
// production, codes are printed to the server console instead of sent.
import nodemailer, { type Transporter } from "nodemailer";

export class MailError extends Error {}

let transporter: Transporter | null = null;

function getTransporter(): Transporter | null {
  const host = process.env.SMTP_HOST;
  if (!host) return null;
  transporter ??= nodemailer.createTransport({
    host,
    port: Number(process.env.SMTP_PORT || 587),
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
  });
  return transporter;
}

const SUBJECT: Record<string, string> = {
  VERIFY_EMAIL: "Mã xác minh tài khoản EngWeb",
  RESET_PASSWORD: "Mã đặt lại mật khẩu EngWeb",
};

const ACTION: Record<string, string> = {
  VERIFY_EMAIL: "xác minh email và hoàn tất đăng ký",
  RESET_PASSWORD: "đặt lại mật khẩu",
};

export async function sendOtpMail(to: string, code: string, purpose: string) {
  const t = getTransporter();
  if (!t) {
    if (process.env.NODE_ENV === "production") throw new MailError("SMTP is not configured");
    console.info(`[mail:dev] ${purpose} code for ${to}: ${code}`);
    return;
  }

  const text = [
    "Xin chào,",
    "",
    `Mã của bạn để ${ACTION[purpose]} là: ${code}`,
    "Mã có hiệu lực trong 10 phút và chỉ dùng được một lần.",
    "",
    "Không chia sẻ mã này với bất kỳ ai. Nếu bạn không yêu cầu, hãy bỏ qua email này.",
  ].join("\n");
  const html = `<p>Xin chào,</p>
<p>Mã của bạn để ${ACTION[purpose]} là:</p>
<p style="font-size:28px;font-weight:700;letter-spacing:6px">${code}</p>
<p>Mã có hiệu lực trong 10 phút và chỉ dùng được một lần.</p>
<p style="color:#b91c1c">Không chia sẻ mã này với bất kỳ ai. Nếu bạn không yêu cầu, hãy bỏ qua email này.</p>`;

  try {
    await t.sendMail({ from: process.env.MAIL_FROM || process.env.SMTP_USER, to, subject: SUBJECT[purpose], text, html });
  } catch (err) {
    console.error("sendOtpMail failed", err);
    throw new MailError("send failed");
  }
}
