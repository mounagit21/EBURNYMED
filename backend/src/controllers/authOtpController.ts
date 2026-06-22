import { Router } from "express";
import prisma from "../config/prisma";
import bcrypt from "bcryptjs";
import { sendOTPEmail } from "../services/emailService";
import { authMiddleware } from "../middleware/auth";

const router = Router();

const generateOTP = (): string => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

export const requestPasswordReset = async (req: any, res: any) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ error: "Email requis" });
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return res.status(404).json({ error: "Utilisateur non trouvé" });
    }

    const otp = generateOTP();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        resetCode: otp,
        resetCodeExpires: expiresAt,
      },
    });

    const sent = await sendOTPEmail(email, otp);
    if (!sent) {
      return res.status(500).json({ error: "Erreur lors de l'envoi de l'email" });
    }

    res.json({ message: "Code envoyé à votre email", email });
  } catch (error: any) {
    console.error("RequestPasswordReset error:", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
};

export const verifyResetCode = async (req: any, res: any) => {
  try {
    const { email, code } = req.body;

    if (!email || !code) {
      return res.status(400).json({ error: "Email et code requis" });
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return res.status(404).json({ error: "Utilisateur non trouvé" });
    }

    if (!user.resetCode || !user.resetCodeExpires) {
      return res.status(400).json({ error: "Aucune demande de réinitialisation" });
    }

    if (user.resetCode !== code) {
      return res.status(400).json({ error: "Code invalide" });
    }

    if (new Date() > user.resetCodeExpires) {
      return res.status(400).json({ error: "Code expiré" });
    }

    res.json({ message: "Code vérifié", valid: true });
  } catch (error: any) {
    console.error("VerifyResetCode error:", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
};

export const updatePassword = async (req: any, res: any) => {
  try {
    const { email, code, newPassword } = req.body;

    if (!email || !code || !newPassword) {
      return res.status(400).json({ error: "Tous les champs sont requis" });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ error: "Mot de passe trop court (min 6 caractères)" });
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return res.status(404).json({ error: "Utilisateur non trouvé" });
    }

    if (!user.resetCode || !user.resetCodeExpires) {
      return res.status(400).json({ error: "Aucune demande de réinitialisation" });
    }

    if (user.resetCode !== code) {
      return res.status(400).json({ error: "Code invalide" });
    }

    if (new Date() > user.resetCodeExpires) {
      return res.status(400).json({ error: "Code expiré" });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        password: hashedPassword,
        resetCode: null,
        resetCodeExpires: null,
      },
    });

    res.json({ message: "Mot de passe mis à jour" });
  } catch (error: any) {
    console.error("UpdatePassword error:", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
};

export const updatePushToken = async (req: any, res: any) => {
  try {
    const { pushToken } = req.body;
    const userId = req.userId;

    if (!pushToken) {
      return res.status(400).json({ error: "Token requis" });
    }

    await prisma.user.update({
      where: { id: userId },
      data: { pushToken },
    });

    res.json({ message: "Token mis à jour" });
  } catch (error: any) {
    console.error("UpdatePushToken error:", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
};

export default {
  requestPasswordReset,
  verifyResetCode,
  updatePassword,
  updatePushToken,
};
