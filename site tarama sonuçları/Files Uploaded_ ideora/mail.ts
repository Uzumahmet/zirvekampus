import nodemailer from 'nodemailer';

// Transporter configuration using host-specific settings for Gmail
const transporter = nodemailer.createTransport({
  host: 'smtp.gmail.com',
  port: 465,
  secure: true, // true for port 465 (SSL)
  auth: {
    user: process.env.EMAIL_USER || 'ideora38@gmail.com',
    pass: process.env.EMAIL_PASS || '',
  },
});

function ensureEmailConfigured() {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    throw new Error('EMAIL_USER veya EMAIL_PASS ortam değişkeni tanımlı değil. E-posta gönderimi yapılamaz.');
  }
}

/**
 * Türkçe tarih/saat damgası üretir (Örn: 21.07.2026 19:25:30)
 * Gmail ve diğer e-posta istemcilerinin aynı konu başlığındaki e-postaları
 * tek bir gruplama (thread) altında birleştirmesini önlemek için kullanılır.
 */
function getFormattedTimestamp(): string {
  const now = new Date();
  return new Intl.DateTimeFormat('tr-TR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    timeZone: 'Europe/Istanbul',
  }).format(now);
}

/**
 * Sends a registration verification code email
 */
export async function sendVerificationEmail(email: string, code: string) {
  ensureEmailConfigured();
  const timestamp = getFormattedTimestamp();
  const uniqueId = `${Date.now()}.${Math.random().toString(36).substring(2, 7)}`;

  const mailOptions = {
    from: `"ideora" <${process.env.EMAIL_USER || 'ideora38@gmail.com'}>`,
    to: email,
    subject: `ideora — E-Posta Doğrulama Kodu (${timestamp})`,
    headers: {
      'X-Entity-Ref-ID': uniqueId,
    },
    html: `
    <!DOCTYPE html>
    <html lang="tr">
    <head>
      <meta charset="UTF-8">
      <title>ideora - Hesap Doğrulama Kodu</title>
    </head>
    <body style="margin: 0; padding: 0; background-color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
      <table width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #f8fafc; padding: 40px 20px;">
        <tr>
          <td align="center">
            <table width="100%" style="max-width: 500px; width: 100%; background-color: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1), 0 2px 4px -1px rgba(0,0,0,0.06); border-collapse: collapse;">
              <!-- Header Banner -->
              <tr>
                <td style="background-color: #2563EB; padding: 32px 24px; text-align: center;">
                  <h1 style="color: #ffffff; margin: 0; font-size: 24px; font-weight: 800; letter-spacing: -0.5px;">ideora<span style="color: #7C3AED;">.</span></h1>
                  <p style="color: #fca5a5; margin: 4px 0 0 0; font-size: 13px; font-weight: 500;">Kampüs Topluluk Platformu</p>
                </td>
              </tr>
              <!-- Body Content -->
              <tr>
                <td style="padding: 32px 24px;">
                  <h2 style="color: #0f172a; margin: 0 0 16px 0; font-size: 18px; font-weight: 700;">Hesap Doğrulama</h2>
                  <p style="color: #475569; margin: 0 0 20px 0; font-size: 14px; line-height: 1.6;">Merhaba,</p>
                  <p style="color: #475569; margin: 0 0 24px 0; font-size: 14px; line-height: 1.6;">ideora topluluğuna katılmak için kayıt talebinde bulundunuz. Hesabınızı doğrulamak ve kaydınızı tamamlamak için aşağıdaki 6 haneli doğrulama kodunu kullanın:</p>
                  
                  <!-- Code Box -->
                  <table width="100%" border="0" cellspacing="0" cellpadding="0" style="margin-bottom: 24px;">
                    <tr>
                      <td align="center">
                        <div style="background-color: #f1f5f9; border-radius: 12px; padding: 18px 24px; display: inline-block; border: 1px dashed #cbd5e1;">
                          <span style="font-size: 32px; font-weight: 800; letter-spacing: 6px; color: #2563EB; font-family: monospace; padding-left: 6px;">${code}</span>
                        </div>
                      </td>
                    </tr>
                  </table>
                  
                  <!-- Expiry Alert -->
                  <table width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #F5F3FF; border-left: 4px solid #7C3AED; border-radius: 4px; margin-bottom: 24px; border-collapse: collapse;">
                    <tr>
                      <td style="padding: 12px 16px;">
                        <p style="color: #78350f; margin: 0; font-size: 13px; line-height: 1.5; font-weight: 500;">
                          <strong>⚠️ Önemli:</strong> Bu kod <strong>1 saat</strong> boyunca geçerlidir. Süresi dolduğunda yeni bir kod talep etmeniz gerekecektir.
                        </p>
                      </td>
                    </tr>
                  </table>

                  <p style="color: #475569; margin: 0 0 8px 0; font-size: 13px; line-height: 1.6;">Eğer bu talebi siz gerçekleştirmediyseniz, bu e-postayı dikkate almayabilirsiniz. Hesabınız henüz oluşturulmamıştır.</p>
                  <p style="color: #475569; margin: 24px 0 0 0; font-size: 14px; line-height: 1.6;">Sevgilerle,<br><strong>ideora Ekibi</strong></p>
                </td>
              </tr>
              <!-- Footer -->
              <tr>
                <td style="background-color: #f8fafc; padding: 24px; text-align: center; border-top: 1px solid #e2e8f0;">
                  <p style="color: #64748b; margin: 0 0 6px 0; font-size: 11px; font-weight: 600;">📅 Gönderim Tarihi / Saati: ${timestamp}</p>
                  <p style="color: #94a3b8; margin: 0; font-size: 11px; line-height: 1.5;">Bu e-posta, ideora hesabı doğrulama isteği üzerine otomatik olarak gönderilmiştir. Lütfen yanıtlamayınız.</p>
                  <p style="color: #94a3b8; margin: 8px 0 0 0; font-size: 11px;">© 2026 ideora. Tüm hakları saklıdır.</p>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </body>
    </html>
    `,
  };

  return transporter.sendMail(mailOptions);
}

/**
 * Sends a password reset link email
 */
export async function sendResetLinkEmail(email: string, link: string) {
  ensureEmailConfigured();
  const timestamp = getFormattedTimestamp();
  const uniqueId = `${Date.now()}.${Math.random().toString(36).substring(2, 7)}`;

  const mailOptions = {
    from: `"ideora" <${process.env.EMAIL_USER || 'ideora38@gmail.com'}>`,
    to: email,
    subject: `ideora — Şifre Sıfırlama Bağlantısı (${timestamp})`,
    headers: {
      'X-Entity-Ref-ID': uniqueId,
    },
    html: `
    <!DOCTYPE html>
    <html lang="tr">
    <head>
      <meta charset="UTF-8">
      <title>ideora - Şifre Sıfırlama Bağlantısı</title>
    </head>
    <body style="margin: 0; padding: 0; background-color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
      <table width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #f8fafc; padding: 40px 20px;">
        <tr>
          <td align="center">
            <table width="100%" style="max-width: 500px; width: 100%; background-color: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1), 0 2px 4px -1px rgba(0,0,0,0.06); border-collapse: collapse;">
              <!-- Header Banner -->
              <tr>
                <td style="background-color: #2563EB; padding: 32px 24px; text-align: center;">
                  <h1 style="color: #ffffff; margin: 0; font-size: 24px; font-weight: 800; letter-spacing: -0.5px;">ideora<span style="color: #7C3AED;">.</span></h1>
                  <p style="color: #fca5a5; margin: 4px 0 0 0; font-size: 13px; font-weight: 500;">Kampüs Topluluk Platformu</p>
                </td>
              </tr>
              <!-- Body Content -->
              <tr>
                <td style="padding: 32px 24px;">
                  <h2 style="color: #0f172a; margin: 0 0 16px 0; font-size: 18px; font-weight: 700;">Şifre Sıfırlama Talebi</h2>
                  <p style="color: #475569; margin: 0 0 20px 0; font-size: 14px; line-height: 1.6;">Merhaba,</p>
                  <p style="color: #475569; margin: 0 0 24px 0; font-size: 14px; line-height: 1.6;">ideora hesabınızın şifresini sıfırlamak için bir talepte bulundunuz. Aşağıdaki butona tıklayarak yeni şifrenizi belirleyebilirsiniz:</p>
                  
                  <!-- Button Link -->
                  <table width="100%" border="0" cellspacing="0" cellpadding="0" style="margin-bottom: 24px;">
                    <tr>
                      <td align="center">
                        <a href="${link}" target="_blank" style="background-color: #2563EB; color: #ffffff; padding: 14px 28px; border-radius: 9999px; text-decoration: none; font-size: 14px; font-weight: 700; display: inline-block; box-shadow: 0 4px 6px -1px rgba(37,99,235,0.2);">
                          Şifremi Sıfırla →
                        </a>
                      </td>
                    </tr>
                  </table>
                  
                  <!-- Expiry Alert -->
                  <table width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #F5F3FF; border-left: 4px solid #7C3AED; border-radius: 4px; margin-bottom: 24px; border-collapse: collapse;">
                    <tr>
                      <td style="padding: 12px 16px;">
                        <p style="color: #78350f; margin: 0; font-size: 13px; line-height: 1.5; font-weight: 500;">
                          <strong>⚠️ Önemli:</strong> Bu bağlantı <strong>1 saat</strong> boyunca geçerlidir. Süresi dolduğunda yeni bir sıfırlama bağlantısı talep etmeniz gerekecektir.
                        </p>
                      </td>
                    </tr>
                  </table>

                  <p style="color: #475569; margin: 0 0 8px 0; font-size: 13px; line-height: 1.6;">Eğer şifre sıfırlama talebinde bulunmadıysanız, bu e-postayı dikkate almayabilirsiniz. Şifreniz güvende kalacaktır.</p>
                  <p style="color: #475569; margin: 24px 0 0 0; font-size: 14px; line-height: 1.6;">Sevgilerle,<br><strong>ideora Ekibi</strong></p>
                </td>
              </tr>
              <!-- Footer -->
              <tr>
                <td style="background-color: #f8fafc; padding: 24px; text-align: center; border-top: 1px solid #e2e8f0;">
                  <p style="color: #64748b; margin: 0 0 6px 0; font-size: 11px; font-weight: 600;">📅 Gönderim Tarihi / Saati: ${timestamp}</p>
                  <p style="color: #94a3b8; margin: 0; font-size: 11px; line-height: 1.5;">Bu e-posta, ideora şifre sıfırlama isteği üzerine otomatik olarak gönderilmiştir. Lütfen yanıtlamayınız.</p>
                  <p style="color: #94a3b8; margin: 8px 0 0 0; font-size: 11px;">© 2026 ideora. Tüm hakları saklıdır.</p>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </body>
    </html>
    `,
  };

  return transporter.sendMail(mailOptions);
}

/**
 * Sends an announcement email to all users
 */
export async function sendAnnouncementEmail(emails: string[], subject: string, content: string) {
  ensureEmailConfigured();
  const timestamp = getFormattedTimestamp();
  const uniqueId = `${Date.now()}.${Math.random().toString(36).substring(2, 7)}`;

  const mailOptions = {
    from: `"ideora Duyuru" <${process.env.EMAIL_USER || 'ideora38@gmail.com'}>`,
    bcc: emails, // Hide recipient emails for privacy
    subject: `ideora — ${subject} (${timestamp})`,
    headers: {
      'X-Entity-Ref-ID': uniqueId,
    },
    html: `
    <!DOCTYPE html>
    <html lang="tr">
    <head>
      <meta charset="UTF-8">
      <title>ideora - Duyuru</title>
    </head>
    <body style="margin: 0; padding: 0; background-color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
      <table width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #f8fafc; padding: 40px 20px;">
        <tr>
          <td align="center">
            <table width="100%" style="max-width: 600px; width: 100%; background-color: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1), 0 2px 4px -1px rgba(0,0,0,0.06); border-collapse: collapse;">
              <!-- Header Banner -->
              <tr>
                <td style="background-color: #2563EB; padding: 32px 24px; text-align: center;">
                  <h1 style="color: #ffffff; margin: 0; font-size: 24px; font-weight: 800; letter-spacing: -0.5px;">ideora<span style="color: #7C3AED;">.</span></h1>
                  <p style="color: #fca5a5; margin: 4px 0 0 0; font-size: 13px; font-weight: 500;">Kampüs Topluluk Platformu</p>
                </td>
              </tr>
              <!-- Body Content -->
              <tr>
                <td style="padding: 32px 24px;">
                  <h2 style="color: #0f172a; margin: 0 0 16px 0; font-size: 20px; font-weight: 700; text-align: center; border-bottom: 2px solid #f1f5f9; padding-bottom: 12px;">${subject}</h2>
                  <div style="color: #334155; margin: 20px 0; font-size: 15px; line-height: 1.6; white-space: pre-wrap;">${content}</div>
                  <p style="color: #475569; margin: 32px 0 0 0; font-size: 14px; line-height: 1.6; border-top: 1px solid #e2e8f0; padding-top: 16px;">Sevgilerle,<br><strong>ideora Yönetimi</strong></p>
                </td>
              </tr>
              <!-- Footer -->
              <tr>
                <td style="background-color: #f8fafc; padding: 24px; text-align: center; border-top: 1px solid #e2e8f0;">
                  <p style="color: #64748b; margin: 0 0 6px 0; font-size: 11px; font-weight: 600;">📅 Gönderim Tarihi / Saati: ${timestamp}</p>
                  <p style="color: #94a3b8; margin: 0; font-size: 11px; line-height: 1.5;">Bu e-posta, ideora üyelerine bilgilendirme amaçlı gönderilmiştir.</p>
                  <p style="color: #94a3b8; margin: 8px 0 0 0; font-size: 11px;">© 2026 ideora. Tüm hakları saklıdır.</p>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </body>
    </html>
    `,
  };

  return transporter.sendMail(mailOptions);
}

export interface BanNotificationParams {
  email: string;
  status: 'suspended' | 'banned';
  reason: string;
  description?: string | null;
  durationText?: string;
  bannedUntil?: string | null;
}

/**
 * Sends a ban or suspension notification email to a user
 */
export async function sendBanNotificationEmail(params: BanNotificationParams) {
  ensureEmailConfigured();
  const timestamp = getFormattedTimestamp();
  const uniqueId = `${Date.now()}.${Math.random().toString(36).substring(2, 7)}`;

  const isBanned = params.status === 'banned';
  const statusTitle = isBanned ? 'Hesabınız Kalıcı Olarak Banlandı' : 'Hesabınız Askıya Alındı';
  const subjectText = isBanned
    ? `ideora — Hesabınız Kalıcı Olarak Banlandı (${timestamp})`
    : `ideora — Hesabınız Askıya Alındı (${timestamp})`;

  const reasonMap: Record<string, string> = {
    uygunsuz_icerik: 'Uygunsuz İçerik',
    hakaret_taciz: 'Hakaret / Taciz',
    spam: 'Spam',
    telif_ihlali: 'Telif İhlali',
    diger: 'Diğer',
  };
  const displayReason = reasonMap[params.reason] || params.reason;

  const mailOptions = {
    from: `"ideora Güvenlik" <${process.env.EMAIL_USER || 'ideora38@gmail.com'}>`,
    to: params.email,
    subject: subjectText,
    headers: {
      'X-Entity-Ref-ID': uniqueId,
    },
    html: `
    <!DOCTYPE html>
    <html lang="tr">
    <head>
      <meta charset="UTF-8">
      <title>ideora - ${statusTitle}</title>
    </head>
    <body style="margin: 0; padding: 0; background-color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
      <table width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #f8fafc; padding: 40px 20px;">
        <tr>
          <td align="center">
            <table width="100%" style="max-width: 500px; width: 100%; background-color: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1), 0 2px 4px -1px rgba(0,0,0,0.06); border-collapse: collapse;">
              <!-- Header Banner -->
              <tr>
                <td style="background-color: ${isBanned ? '#DC2626' : '#EA580C'}; padding: 32px 24px; text-align: center;">
                  <h1 style="color: #ffffff; margin: 0; font-size: 24px; font-weight: 800; letter-spacing: -0.5px;">ideora<span style="color: #FDE047;">.</span></h1>
                  <p style="color: #FEF2F2; margin: 4px 0 0 0; font-size: 13px; font-weight: 500;">Kampüs Topluluk Platformu Güvenlik Bildirimi</p>
                </td>
              </tr>
              <!-- Body Content -->
              <tr>
                <td style="padding: 32px 24px;">
                  <h2 style="color: #0f172a; margin: 0 0 16px 0; font-size: 18px; font-weight: 700;">${statusTitle}</h2>
                  <p style="color: #475569; margin: 0 0 20px 0; font-size: 14px; line-height: 1.6;">Merhaba,</p>
                  <p style="color: #475569; margin: 0 0 24px 0; font-size: 14px; line-height: 1.6;">
                    ideora topluluk kurallarının ihlali sebebiyle hesabınız üzerinde kısıtlama uygulanmıştır.
                  </p>
                  
                  <!-- Details Box -->
                  <table width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #f8fafc; border-radius: 12px; padding: 16px; margin-bottom: 24px; border: 1px solid #e2e8f0; border-collapse: collapse;">
                    <tr>
                      <td style="padding: 6px 12px;">
                        <span style="color: #64748b; font-size: 13px; font-weight: 600;">İşlem Durumu:</span>
                        <strong style="color: ${isBanned ? '#DC2626' : '#EA580C'}; font-size: 13px; margin-left: 8px;">${isBanned ? 'Kalıcı Ban' : 'Geçici Askıya Alma'}</strong>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding: 6px 12px;">
                        <span style="color: #64748b; font-size: 13px; font-weight: 600;">Gerekçe / Sebep:</span>
                        <strong style="color: #0f172a; font-size: 13px; margin-left: 8px;">${displayReason}</strong>
                      </td>
                    </tr>
                    ${params.description ? `
                    <tr>
                      <td style="padding: 6px 12px;">
                        <span style="color: #64748b; font-size: 13px; font-weight: 600;">Açıklama:</span>
                        <span style="color: #334155; font-size: 13px; margin-left: 8px;">${params.description}</span>
                      </td>
                    </tr>
                    ` : ''}
                    ${params.durationText ? `
                    <tr>
                      <td style="padding: 6px 12px;">
                        <span style="color: #64748b; font-size: 13px; font-weight: 600;">Cezalandırma Süresi:</span>
                        <strong style="color: #0f172a; font-size: 13px; margin-left: 8px;">${params.durationText}</strong>
                      </td>
                    </tr>
                    ` : ''}
                  </table>
                  
                  <!-- Appeal Box -->
                  <table width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #FEF2F2; border-left: 4px solid #EF4444; border-radius: 4px; margin-bottom: 24px; border-collapse: collapse;">
                    <tr>
                      <td style="padding: 14px 16px;">
                        <p style="color: #991B1B; margin: 0 0 6px 0; font-size: 13px; font-weight: 700;">
                          ✉️ Karara İtiraz Etmek İçin:
                        </p>
                        <p style="color: #7F1D1D; margin: 0; font-size: 13px; line-height: 1.5;">
                          Bu kararın bir hata sonucu alındığını düşünüyorsanız, kullanıcı adınız ve detaylı açıklamanız ile birlikte <a href="mailto:ideorasocial@gmail.com" style="color: #DC2626; font-weight: 700; text-decoration: underline;">ideorasocial@gmail.com</a> adresine e-posta göndererek itiraz edebilirsiniz.
                        </p>
                      </td>
                    </tr>
                  </table>

                  <p style="color: #475569; margin: 24px 0 0 0; font-size: 14px; line-height: 1.6;">Saygılarımızla,<br><strong>ideora Güvenlik Ekibi</strong></p>
                </td>
              </tr>
              <!-- Footer -->
              <tr>
                <td style="background-color: #f8fafc; padding: 24px; text-align: center; border-top: 1px solid #e2e8f0;">
                  <p style="color: #64748b; margin: 0 0 6px 0; font-size: 11px; font-weight: 600;">📅 Gönderim Tarihi / Saati: ${timestamp}</p>
                  <p style="color: #94a3b8; margin: 0; font-size: 11px; line-height: 1.5;">Bu e-posta, hesabınızla ilgili bir güvenlik uyarısı nedeniyle otomatik olarak gönderilmiştir.</p>
                  <p style="color: #94a3b8; margin: 8px 0 0 0; font-size: 11px;">© 2026 ideora. Tüm hakları saklıdır.</p>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </body>
    </html>
    `,
  };

  return transporter.sendMail(mailOptions);
}

