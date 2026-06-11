import { createTransport } from "nodemailer";
import { MAIL_PASS, MAIL_USER } from "../../config/config.service.js";
import type { Attachment } from "nodemailer/lib/mailer/index.js";

const transporter = createTransport({
  service: "gmail",
  auth: {
    user: MAIL_USER,
    pass: MAIL_PASS,
  },
});

async function sendEmail({
  to,
  subject,
  text,
  html,
  attachments,
}: {
  to: string | string[];
  subject: string;
  text?: string;
  html?: string;
  attachments?: Attachment[];
}) {
  const info = await transporter.sendMail({
    from: `Route <${MAIL_USER}>`,
    to,
    subject,
    text,
    html,
    attachments,
  });
}

export default sendEmail;
