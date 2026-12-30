import nodemailer from 'nodemailer';

function createTransporter() {
  const user = process.env.GMAIL_USER?.trim();
  const pass = process.env.GMAIL_APP_PASSWORD?.replace(/\s+/g, '').trim();

  if (!user || !pass) {
    throw new Error('Thiếu cấu hình GMAIL_USER hoặc GMAIL_APP_PASSWORD trong .env.local');
  }

  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user,
      pass,
    },
  });
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export async function sendVatInvoiceEmail(params: {
  toEmail: string;
  entityName: string;
  taxCode: string;
  transactionCode: string;
  packageName: string;
  cycleLabel: string;
  paymentMethod: string;
  originalPrice: number;
  deductedFee: number;
  finalPrice: number;
  issuedAt?: string;
}) {
  const fromEmail = process.env.GMAIL_USER?.trim() || 'noreply@tuyendungviet.vn';
  const transporter = createTransporter();
  const safeEntity = escapeHtml(params.entityName || 'Quý khách hàng');
  const safeTax = escapeHtml(params.taxCode || 'N/A');
  const safeCode = escapeHtml(params.transactionCode);
  const safePkg = escapeHtml(params.packageName);
  const safeCycle = escapeHtml(params.cycleLabel || '30 ngày');
  const safeMethod = escapeHtml((params.paymentMethod || 'VIETQR').toUpperCase());
  const issuedDate = params.issuedAt
    ? new Date(params.issuedAt).toLocaleString('vi-VN')
    : new Date().toLocaleString('vi-VN');
  const invoiceNo = `INV-${safeCode}`;
  const preVat = Math.round(params.finalPrice / 1.1);
  const vatAmount = Math.max(0, params.finalPrice - preVat);

  const htmlContent = `
<!DOCTYPE html>
<html lang="vi">
<head><meta charset="utf-8" /></head>
<body style="margin:0;padding:24px 12px;background:#f8fafc;font-family:'Segoe UI',Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
    <tr><td align="center">
      <table role="presentation" width="100%" style="max-width:600px;background:#ffffff;border-radius:20px;border:1px solid #e2e8f0;overflow:hidden;">
        <tr>
          <td style="background:#e11d48;padding:26px 28px;color:#ffffff;">
            <div style="font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;opacity:0.9;">HÓA ĐƠN GIÁ TRỊ GIA TĂNG ĐIỆN TỬ (VAT)</div>
            <h1 style="margin:6px 0 0;font-size:22px;font-weight:800;">Tuyển Dụng Việt Platform</h1>
            <div style="margin-top:4px;font-size:12px;opacity:0.9;">Số hóa đơn: <strong>${invoiceNo}</strong> · Ngày lập: ${issuedDate}</div>
          </td>
        </tr>
        <tr>
          <td style="padding:26px 28px;">
            <p style="margin:0 0 14px;font-size:14px;">Kính gửi <strong>${safeEntity}</strong>,</p>
            <p style="margin:0 0 18px;font-size:13px;color:#475569;line-height:1.6;">
              Hệ thống Tuyển Dụng Việt xin gửi thông tin hóa đơn điện tử VAT cho giao dịch gói dịch vụ VIP của Quý khách:
            </p>
            <table width="100%" cellspacing="0" cellpadding="8" style="border-collapse:collapse;background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;font-size:13px;">
              <tr><td style="color:#64748b;border-bottom:1px solid #e2e8f0;">Đơn vị / Cá nhân</td><td align="right" style="font-weight:700;border-bottom:1px solid #e2e8f0;">${safeEntity}</td></tr>
              <tr><td style="color:#64748b;border-bottom:1px solid #e2e8f0;">Mã số thuế (MST)</td><td align="right" style="font-family:monospace;font-weight:700;border-bottom:1px solid #e2e8f0;">${safeTax}</td></tr>
              <tr><td style="color:#64748b;border-bottom:1px solid #e2e8f0;">Mã giao dịch</td><td align="right" style="font-family:monospace;font-weight:700;border-bottom:1px solid #e2e8f0;">${safeCode}</td></tr>
              <tr><td style="color:#64748b;border-bottom:1px solid #e2e8f0;">Gói dịch vụ</td><td align="right" style="font-weight:700;border-bottom:1px solid #e2e8f0;">${safePkg} (${safeCycle})</td></tr>
              <tr><td style="color:#64748b;border-bottom:1px solid #e2e8f0;">Phương thức</td><td align="right" style="font-weight:700;border-bottom:1px solid #e2e8f0;">${safeMethod}</td></tr>
              <tr><td style="color:#64748b;border-bottom:1px solid #e2e8f0;">Tiền hàng trước thuế</td><td align="right" style="border-bottom:1px solid #e2e8f0;">${preVat.toLocaleString('vi-VN')}đ</td></tr>
              <tr><td style="color:#64748b;border-bottom:1px solid #e2e8f0;">Thuế GTGT (10%)</td><td align="right" style="border-bottom:1px solid #e2e8f0;">${vatAmount.toLocaleString('vi-VN')}đ</td></tr>
              <tr><td style="font-weight:800;color:#0f172a;">Tổng thanh toán</td><td align="right" style="font-weight:800;font-size:16px;color:#e11d48;">${params.finalPrice.toLocaleString('vi-VN')}đ</td></tr>
            </table>
            <p style="margin:20px 0 0;font-size:12px;color:#64748b;">
              Đây là email xác nhận xuất hóa đơn VAT điện tử tự động từ hệ thống Tuyển Dụng Việt.
            </p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

  await transporter.sendMail({
    from: `"Tuyển Dụng Việt Billing" <${fromEmail}>`,
    to: params.toEmail,
    subject: `[Tuyển Dụng Việt] Hóa đơn VAT điện tử ${invoiceNo} - ${params.packageName}`,
    html: htmlContent,
  });
}

export async function sendOtpEmail(toEmail: string, otpCode: string, companyName?: string) {
  const fromEmail = process.env.GMAIL_USER?.trim() || 'noreply@tuyendungviet.vn';
  const transporter = createTransporter();
  const safeCompany = escapeHtml(companyName?.trim() || 'Quý doanh nghiệp');
  const digits = otpCode.replace(/\D/g, '').padEnd(6, '0').slice(0, 6).split('');

  const digitCellsHtml = digits
    .map(
      (d) => `
      <td align="center" style="padding: 0 4px;">
        <div style="width: 44px; height: 54px; line-height: 54px; border-radius: 12px; background-color: #ffffff; border: 2px solid #fecdd3; color: #ea2b6d; font-family: 'Courier New', monospace; font-size: 26px; font-weight: 800; text-align: center; box-shadow: 0 2px 6px rgba(234, 43, 109, 0.08);">
          ${d}
        </div>
      </td>`
    )
    .join('');

  const htmlContent = `
<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>[Tuyển Dụng Việt] Mã OTP xác thực Nhà tuyển dụng: ${otpCode}</title>
</head>
<body style="margin: 0; padding: 24px 12px; background-color: #fdf2f8; font-family: 'Segoe UI', Arial, sans-serif; color: #1e293b;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width: 580px; background-color: #ffffff; border-radius: 24px; border: 1px solid #ffe4e6; overflow: hidden; box-shadow: 0 10px 30px -5px rgba(225, 29, 72, 0.10);">
          
          <!-- Header Banner -->
          <tr>
            <td align="center" style="background: linear-gradient(135deg, #ea2b6d 0%, #f43f5e 55%, #fb7185 100%); background-color: #ea2b6d; padding: 34px 24px; text-align: center; color: #ffffff;">
              <div style="display: inline-block; padding: 5px 14px; border-radius: 999px; background-color: rgba(255,255,255,0.18); border: 1px solid rgba(255,255,255,0.28); font-size: 11px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; color: #ffffff; margin-bottom: 10px;">
                ● Trung Tâm Xác Thực Doanh Nghiệp
              </div>
              <h1 style="margin: 0; font-size: 26px; font-weight: 800; letter-spacing: -0.3px; color: #ffffff;">
                Tuyển Dụng Việt Platform
              </h1>
              <p style="margin: 6px 0 0; font-size: 13px; color: #ffe4e6; font-weight: 500;">
                Đối tác Tuyển dụng Nhân tài Công nghệ Hàng đầu Việt Nam
              </p>
            </td>
          </tr>

          <!-- Body Content -->
          <tr>
            <td style="padding: 32px 28px 24px;">
              <p style="margin: 0 0 10px; font-size: 15px; line-height: 1.6; color: #334155;">
                Kính gửi: <strong style="color: #0f172a;">${safeCompany}</strong>,
              </p>
              <p style="margin: 0 0 24px; font-size: 14px; line-height: 1.65; color: #475569;">
                Cảm ơn Quý doanh nghiệp đã đăng ký và kết nối với Cổng Tuyển dụng Doanh nghiệp trên nền tảng <strong style="color: #0f172a;">Tuyển Dụng Việt</strong>. Để kích hoạt phiên bảo mật và xác minh tư cách Nhà tuyển dụng, vui lòng sử dụng mã OTP gồm 6 chữ số dưới đây:
              </p>

              <!-- OTP Box -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #fff1f2; border: 2px dashed #f43f5e; border-radius: 18px;">
                <tr>
                  <td align="center" style="padding: 24px 16px;">
                    <div style="display: inline-block; padding: 4px 14px; border-radius: 999px; background-color: #ffffff; border: 1px solid #fecdd3; font-size: 11px; font-weight: 800; letter-spacing: 1px; text-transform: uppercase; color: #ea2b6d; margin-bottom: 16px;">
                      🔒 Mã Xác Thực Bảo Mật (OTP)
                    </div>

                    <!-- 6 Digit Boxes -->
                    <table role="presentation" cellspacing="0" cellpadding="0" border="0" align="center" style="margin: 4px auto 14px;">
                      <tr>
                        ${digitCellsHtml}
                      </tr>
                    </table>

                    <p style="margin: 8px 0 12px; font-size: 12px; color: #64748b;">
                      Mã sao chép nhanh: <strong style="font-family: 'Courier New', monospace; font-size: 15px; color: #ea2b6d; letter-spacing: 2px;">${otpCode}</strong>
                    </p>

                    <div style="display: inline-block; padding: 5px 12px; border-radius: 8px; background-color: #fffbeb; border: 1px solid #fde68a; font-size: 11px; font-weight: 700; color: #b45309;">
                      ⏱ Hiệu lực: 10 phút kể từ thời điểm nhận email
                    </div>
                  </td>
                </tr>
              </table>

              <!-- Security Alert -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-top: 22px; background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 14px;">
                <tr>
                  <td style="padding: 16px 18px; font-size: 12.5px; line-height: 1.6; color: #475569;">
                    <div style="font-weight: 700; color: #0f172a; margin-bottom: 6px;">
                      🛡️ Cảnh báo an toàn thông tin doanh nghiệp:
                    </div>
                    <div>• Mã OTP có hiệu lực chính xác trong <strong style="color: #0f172a;">10 phút</strong> kể từ thời điểm gửi.</div>
                    <div>• Tuyệt đối không cung cấp mã này cho người khác. Nhân viên Tuyển Dụng Việt <strong style="color: #e11d48;">không bao giờ</strong> yêu cầu Quý khách cung cấp mã OTP.</div>
                  </td>
                </tr>
              </table>

              <!-- CTA Button -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-top: 22px;">
                <tr>
                  <td align="center">
                    <a href="${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000'}/nha-tuyen-dung/dang-ky" style="display: inline-block; padding: 14px 30px; background: linear-gradient(135deg, #ea2b6d, #e11d48); background-color: #ea2b6d; color: #ffffff; font-size: 14px; font-weight: 700; text-decoration: none; border-radius: 12px; box-shadow: 0 4px 14px rgba(234, 43, 109, 0.32);">
                      Xác Nhận &amp; Kích Hoạt Tài Khoản →
                    </a>
                  </td>
                </tr>
              </table>

              <!-- Official Signature -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-top: 24px; border-top: 1px solid #f1f5f9; padding-top: 16px;">
                <tr>
                  <td style="font-size: 12px; color: #64748b;">
                    <strong style="color: #1e293b; display: block;">Bộ phận An toàn &amp; Bảo mật Thông tin</strong>
                    <span>Cổng Thông tin Tuyển Dụng Doanh nghiệp Việt Nam</span>
                  </td>
                  <td align="right" style="font-size: 12px; color: #334155;">
                    🎧 Hotline 24/7: <strong style="color: #0f172a;">1900 6868</strong>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td align="center" style="background-color: #fff1f2; border-top: 1px solid #ffe4e6; padding: 18px 24px; text-align: center; font-size: 11.5px; color: #64748b; line-height: 1.6;">
              <div style="font-weight: 700; color: #334155; margin-bottom: 4px;">
                © 2026 Tuyển Dụng Việt Platform. Thông báo bảo mật tự động hệ thống.
              </div>
              <div>
                Tòa nhà Tuyển Dụng Việt Tower, Phố Duy Tân, Cầu Giấy, Hà Nội. Hỗ trợ bảo mật: <a href="mailto:hotro@tuyendungviet.vn" style="color: #ea2b6d; font-weight: 600; text-decoration: none;">hotro@tuyendungviet.vn</a>
              </div>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  await transporter.sendMail({
    from: `"Tuyển Dụng Việt" <${fromEmail}>`,
    to: toEmail,
    subject: `[Tuyển Dụng Việt] Mã OTP xác thực Nhà tuyển dụng: ${otpCode}`,
    text: `Kính gửi ${companyName || 'Quý doanh nghiệp'}, mã OTP xác thực Nhà tuyển dụng của bạn là: ${otpCode}. Mã có hiệu lực trong 10 phút.`,
    html: htmlContent,
  });
}

export async function sendCandidateRegisterOtpEmail(
  toEmail: string,
  otpCode: string,
  fullName?: string
) {
  const fromEmail = process.env.GMAIL_USER?.trim() || 'noreply@tuyendungviet.vn';
  const transporter = createTransporter();
  const safeName = escapeHtml(fullName?.trim() || 'Bạn');

  const registerHtml = `
<!DOCTYPE html>
<html lang="vi">
<head><meta charset="utf-8" /></head>
<body style="margin:0;padding:24px 12px;background-color:#fdf2f8;font-family:'Segoe UI',Arial,sans-serif;color:#1e293b;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:520px;background:#ffffff;border-radius:20px;border:1px solid #ffe4e6;overflow:hidden;">
          <tr>
            <td style="background:#ea2b6d;padding:24px;text-align:center;color:#ffffff;">
              <h1 style="margin:0;font-size:20px;font-weight:800;">Tuyển Dụng Việt</h1>
              <p style="margin:6px 0 0;font-size:12px;color:#ffe4e6;">Xác thực đăng ký tài khoản</p>
            </td>
          </tr>
          <tr>
            <td style="padding:28px 24px;">
              <p style="margin:0 0 12px;font-size:14px;">Xin chào <strong>${safeName}</strong>,</p>
              <p style="margin:0 0 20px;font-size:13px;color:#475569;line-height:1.6;">
                Mã OTP xác thực đăng ký tài khoản của bạn (có hiệu lực trong <strong>10 phút</strong>) là:
              </p>
              <div style="text-align:center;padding:16px;background:#fff1f2;border:2px dashed #fda4af;border-radius:14px;font-family:'Courier New',monospace;font-size:28px;font-weight:800;letter-spacing:8px;color:#be123c;">
                ${escapeHtml(otpCode)}
              </div>
              <p style="margin:20px 0 0;font-size:12px;color:#64748b;">
                Nếu bạn không yêu cầu tạo tài khoản, vui lòng bỏ qua email này.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`.trim();

  await transporter.sendMail({
    from: `"Tuyển Dụng Việt" <${fromEmail}>`,
    to: toEmail,
    subject: `[Tuyển Dụng Việt] Mã OTP xác thực tài khoản: ${otpCode}`,
    text: `Xin chào ${fullName || 'Bạn'}, mã OTP xác thực đăng ký tài khoản Tuyển Dụng Việt của bạn là: ${otpCode} (hiệu lực 10 phút).`,
    html: registerHtml,
  });
}

export interface InterviewScheduleInput {
  date: string;
  time: string;
  mode: 'online' | 'offline';
  locationOrLink: string;
  note?: string;
}

export async function sendInterviewInviteEmail(
  toEmail: string,
  candidateName: string,
  jobTitle: string,
  schedule: InterviewScheduleInput
) {
  const fromEmail = process.env.GMAIL_USER?.trim() || 'noreply@tuyendungviet.vn';
  const transporter = createTransporter();
  const safeName = escapeHtml(candidateName || 'Ứng viên');
  const safeJob = escapeHtml(jobTitle || 'Vị trí ứng tuyển');
  const safeDate = escapeHtml(schedule.date);
  const safeTime = escapeHtml(schedule.time);
  const modeLabel = schedule.mode === 'online' ? 'Phỏng vấn Online' : 'Phỏng vấn Trực tiếp tại văn phòng';
  const safeLocation = escapeHtml(schedule.locationOrLink || 'Sẽ trao đổi qua điện thoại');
  const safeNote = schedule.note?.trim() ? escapeHtml(schedule.note.trim()) : '';

  const html = `
<!DOCTYPE html>
<html lang="vi">
<head><meta charset="utf-8" /></head>
<body style="margin:0;padding:24px 12px;background-color:#fdf2f8;font-family:'Segoe UI',Arial,sans-serif;color:#1e293b;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:560px;background:#ffffff;border-radius:20px;border:1px solid #ffe4e6;overflow:hidden;">
          <tr>
            <td style="background:#ea2b6d;padding:24px;text-align:center;color:#ffffff;">
              <h1 style="margin:0;font-size:20px;font-weight:800;">Thư Mời Phỏng Vấn</h1>
              <p style="margin:6px 0 0;font-size:12px;color:#ffe4e6;">Tuyển Dụng Việt</p>
            </td>
          </tr>
          <tr>
            <td style="padding:26px 24px;">
              <p style="margin:0 0 12px;font-size:14px;">Xin chào <strong>${safeName}</strong>,</p>
              <p style="margin:0 0 16px;font-size:13px;color:#475569;line-height:1.6;">
                Chúc mừng bạn! Hồ sơ ứng tuyển của bạn cho vị trí <strong>${safeJob}</strong> đã được Nhà tuyển dụng chấp nhận vào vòng phỏng vấn.
              </p>
              <div style="padding:16px;background:#fff1f2;border:1px solid #fecdd3;border-radius:14px;font-size:13px;line-height:1.7;">
                <div><strong>📅 Ngày phỏng vấn:</strong> ${safeDate}</div>
                <div><strong>⏰ Giờ phỏng vấn:</strong> ${safeTime}</div>
                <div><strong>💻 Hình thức:</strong> ${modeLabel}</div>
                <div><strong>📍 Địa điểm / Link:</strong> ${safeLocation}</div>
                ${safeNote ? `<div><strong>📝 Ghi chú:</strong> ${safeNote}</div>` : ''}
              </div>
              <p style="margin:18px 0 0;font-size:12px;color:#64748b;">
                Vui lòng chuẩn bị trước 10 phút và kiểm tra thông báo trên cổng Ứng viên của Tuyển Dụng Việt.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`.trim();

  await transporter.sendMail({
    from: `"Tuyển Dụng Việt" <${fromEmail}>`,
    to: toEmail,
    subject: `[Thư mời phỏng vấn] ${jobTitle} - ${schedule.date} ${schedule.time}`,
    text: `Xin chào ${candidateName}, bạn được mời phỏng vấn vị trí ${jobTitle} vào lúc ${schedule.time} ngày ${schedule.date} (${modeLabel}: ${schedule.locationOrLink}).`,
    html,
  });
}
