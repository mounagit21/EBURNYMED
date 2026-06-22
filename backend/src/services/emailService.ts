import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER || "eburnymed@gmail.com",
    pass: process.env.EMAIL_PASS || "your_app_password",
  },
});

export const sendEmail = async (to: string, subject: string, html: string) => {
  try {
    await transporter.sendMail({
      from: `"Eburny MED" <${process.env.EMAIL_USER || "eburnymed@gmail.com"}>`,
      to,
      subject,
      html,
    });
    console.log(`Email sent to ${to}`);
    return true;
  } catch (error: any) {
    console.error("Email error:", error.message);
    return false;
  }
};

export const sendOTPEmail = async (to: string, code: string) => {
  const subject = "Code de réinitialisation - Eburny MED";
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto; padding: 20px;">
      <div style="background: linear-gradient(135deg, #E11D48, #F472B6); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
        <h1 style="color: white; margin: 0;">Eburny MED</h1>
      </div>
      <div style="background: #fff; padding: 30px; border-radius: 0 0 10px 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
        <h2 style="color: #333; margin-top: 0;">Réinitialisation de mot de passe</h2>
        <p style="color: #666; line-height: 1.6;">Bonjour,</p>
        <p style="color: #666; line-height: 1.6;">Vous avez demandé une réinitialisation de mot de passe. Voici votre code de vérification :</p>
        <div style="background: #F3F4F6; padding: 20px; text-align: center; border-radius: 8px; margin: 20px 0;">
          <span style="font-size: 32px; font-weight: bold; color: #E11D48; letter-spacing: 8px;">${code}</span>
        </div>
        <p style="color: #666; line-height: 1.6;">Ce code expire dans <strong>10 minutes</strong>.</p>
        <p style="color: #666; line-height: 1.6;">Si vous n'avez pas demandé cette réinitialisation, ignorez cet e-mail.</p>
      </div>
    </div>
  `;
  return sendEmail(to, subject, html);
};

export const sendSupportEmail = async (userName: string, userEmail: string, message: string) => {
  const subject = `Nouveau Ticket Support - ${userName}`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="background: linear-gradient(135deg, #E11D48, #F472B6); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
        <h1 style="color: white; margin: 0;">Eburny MED - Nouveau Ticket</h1>
      </div>
      <div style="background: #fff; padding: 30px; border-radius: 0 0 10px 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
        <h2 style="color: #333; margin-top: 0;">Ticket de Support</h2>
        <table style="width: 100%; border-collapse: collapse;">
          <tr>
            <td style="padding: 10px; border-bottom: 1px solid #eee; font-weight: bold; color: #666;">Utilisateur :</td>
            <td style="padding: 10px; border-bottom: 1px solid #eee; color: #333;">${userName}</td>
          </tr>
          <tr>
            <td style="padding: 10px; border-bottom: 1px solid #eee; font-weight: bold; color: #666;">Email :</td>
            <td style="padding: 10px; border-bottom: 1px solid #eee; color: #333;">${userEmail}</td>
          </tr>
        </table>
        <h3 style="color: #666; margin-top: 20px;">Message :</h3>
        <div style="background: #F9FAFB; padding: 15px; border-radius: 8px; border-left: 4px solid #E11D48;">
          <p style="color: #333; margin: 0; white-space: pre-wrap;">${message}</p>
        </div>
      </div>
    </div>
  `;
  return sendEmail(process.env.SUPPORT_EMAIL || "vickymouna19@gmail.com", subject, html);
};
