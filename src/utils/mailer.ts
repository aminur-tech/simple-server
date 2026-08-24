import nodemailer from "nodemailer";
import { env } from "../config/env";

const hasSmtpConfig = Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS);

const transporter = hasSmtpConfig
  ? nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
    })
  : null;

async function sendMail(to: string, subject: string, html: string) {
  if (!transporter) {
    // No SMTP configured (e.g. local dev) - log instead of failing the request.
    console.log(`[mailer] SMTP not configured. Would send to ${to}: ${subject}\n${html}`);
    return { simulated: true };
  }
  return transporter.sendMail({ from: env.SMTP_FROM, to, subject, html });
}

export async function sendVerificationCodeEmail(email: string, code: string) {
  return sendMail(
    email,
    "আপনার ভেরিফিকেশন কোড - Shopno Fashion",
    `<p>আপনার অর্ডার নিশ্চিত করতে এই কোডটি ব্যবহার করুন:</p>
     <h2 style="letter-spacing:4px">${code}</h2>
     <p>কোডটি ১০ মিনিটের জন্য বৈধ থাকবে।</p>`
  );
}

const STATUS_LABELS_BN: Record<string, string> = {
  PENDING: "অপেক্ষমান",
  CONFIRMED: "নিশ্চিত হয়েছে",
  PROCESSING: "প্রসেসিং চলছে",
  SHIPPED: "পাঠানো হয়েছে",
  DELIVERED: "ডেলিভারি হয়েছে",
  CANCELLED: "বাতিল হয়েছে",
};

export async function sendOrderStatusEmail(
  email: string,
  orderNumber: string,
  status: string
) {
  const label = STATUS_LABELS_BN[status] ?? status;
  return sendMail(
    email,
    `অর্ডার আপডেট - ${orderNumber}`,
    `<p>আপনার অর্ডার <b>${orderNumber}</b> এর বর্তমান অবস্থা: <b>${label}</b></p>
     <p>ট্র্যাকিং পেজ থেকে বিস্তারিত দেখুন।</p>`
  );
}
