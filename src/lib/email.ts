import nodemailer from "nodemailer";

function createTransport() {
  return nodemailer.createTransport({
    host:   process.env.EMAIL_SERVER_HOST   ?? "smtp.gmail.com",
    port:   Number(process.env.EMAIL_SERVER_PORT ?? 587),
    secure: Number(process.env.EMAIL_SERVER_PORT ?? 587) === 465,
    auth: {
      user: process.env.EMAIL_SERVER_USER ?? "",
      pass: process.env.EMAIL_SERVER_PASS ?? "",
    },
  });
}

export interface ReminderEmailPayload {
  to:              string;
  businessName:    string;
  licenseName:     string;
  daysUntilExpiry: number;
  expiryDate:      Date;
  officialPortal:  string | null;
  issuingAuthority: string | null;
}

export async function sendReminderEmail(p: ReminderEmailPayload) {
  const from = process.env.EMAIL_FROM ?? "noreply@legitize.app";
  const transport = createTransport();

  const urgencyLabel =
    p.daysUntilExpiry < 0   ? "has expired" :
    p.daysUntilExpiry === 0 ? "expires today" :
    p.daysUntilExpiry === 1 ? "expires tomorrow" :
                              `expires in ${p.daysUntilExpiry} days`;

  // Escape user-provided values before interpolating them into HTML.
  const esc = (v: string) =>
    v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  p = {
    ...p,
    businessName: esc(p.businessName),
    licenseName: esc(p.licenseName),
    issuingAuthority: p.issuingAuthority ? esc(p.issuingAuthority) : null,
    officialPortal: p.officialPortal && /^https?:\/\//i.test(p.officialPortal) ? esc(p.officialPortal) : null,
  };

  const subject = `[Legitize] ${p.licenseName} ${urgencyLabel} — ${p.businessName}`.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'");

  const renewalBlock = p.officialPortal
    ? `<p style="margin:16px 0 0">
         <a href="${p.officialPortal}"
            style="display:inline-block;padding:10px 20px;background:#4f6dff;color:#fff;text-decoration:none;border-radius:6px;font-weight:600;font-size:14px">
           Renew now &rarr;
         </a>
       </p>
       <p style="margin:8px 0 0;font-size:12px;color:#8893a8">
         Official portal: <a href="${p.officialPortal}" style="color:#8893a8">${p.officialPortal}</a>
       </p>`
    : "";

  const html = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f1f5f9;font-family:Inter,system-ui,sans-serif">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 16px">
    <tr><td align="center">
      <table width="100%" style="max-width:560px;background:#080c14;border-radius:12px;overflow:hidden;border:1px solid rgba(255,255,255,0.08)">
        <!-- Header -->
        <tr><td style="padding:28px 32px 20px;border-bottom:1px solid rgba(255,255,255,0.06)">
          <span style="font-size:16px;font-weight:800;color:#e8ecf4;letter-spacing:-0.02em">Legitize</span>
        </td></tr>
        <!-- Body -->
        <tr><td style="padding:28px 32px 32px">
          <p style="margin:0 0 20px;font-size:13px;font-weight:600;letter-spacing:0.08em;text-transform:uppercase;color:#48536a">
            License Renewal Reminder
          </p>
          <h1 style="margin:0 0 8px;font-size:22px;font-weight:800;color:#e8ecf4;letter-spacing:-0.02em;line-height:1.2">
            ${p.licenseName}
          </h1>
          <p style="margin:0 0 20px;font-size:14px;color:#8893a8">${p.businessName}</p>

          <table width="100%" cellpadding="0" cellspacing="0"
            style="background:#111828;border:1px solid rgba(255,255,255,0.055);border-radius:8px;padding:16px 20px;margin-bottom:20px">
            <tr>
              <td style="font-size:13px;color:#8893a8;padding-bottom:6px">Status</td>
              <td align="right">
                <span style="display:inline-block;padding:3px 8px;border-radius:3px;font-size:11px;font-weight:600;letter-spacing:0.04em;
                  background:${p.daysUntilExpiry < 0 ? "rgba(239,68,68,0.12)" : p.daysUntilExpiry <= 30 ? "rgba(245,158,11,0.12)" : "rgba(79,109,255,0.12)"};
                  color:${p.daysUntilExpiry < 0 ? "#ef4444" : p.daysUntilExpiry <= 30 ? "#f59e0b" : "#4f6dff"}">
                  ${urgencyLabel.toUpperCase()}
                </span>
              </td>
            </tr>
            <tr>
              <td style="font-size:13px;color:#8893a8;padding-top:8px">Expiry date</td>
              <td align="right" style="font-size:13px;color:#e8ecf4;font-weight:600;padding-top:8px">
                ${p.expiryDate.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}
              </td>
            </tr>
            ${p.issuingAuthority ? `
            <tr>
              <td style="font-size:13px;color:#8893a8;padding-top:8px">Issued by</td>
              <td align="right" style="font-size:13px;color:#e8ecf4;padding-top:8px">${p.issuingAuthority}</td>
            </tr>` : ""}
          </table>

          ${renewalBlock}

          <p style="margin:24px 0 0;font-size:12px;color:#48536a;line-height:1.6">
            This is an automated reminder from Legitize. To manage your reminder settings or unsubscribe,
            sign in to your dashboard at <a href="${process.env.NEXTAUTH_URL ?? "https://legitize.app"}/dashboard" style="color:#4f6dff">legitize.app</a>.
          </p>
        </td></tr>
        <!-- Footer -->
        <tr><td style="padding:16px 32px;border-top:1px solid rgba(255,255,255,0.06)">
          <p style="margin:0;font-size:11px;color:#48536a">
            Legitize &mdash; Not legal advice &mdash; &copy; ${new Date().getFullYear()}
          </p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

  await transport.sendMail({ from, to: p.to, subject, html });
}
