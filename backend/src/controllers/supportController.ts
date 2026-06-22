import prisma from "../config/prisma";
import { sendSupportEmail } from "../services/emailService";

export const submitSupportTicket = async (req: any, res: any) => {
  try {
    const userId = req.userId;
    const { message } = req.body;

    if (!message || message.trim().length === 0) {
      return res.status(400).json({ error: "Message requis" });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { name: true, email: true },
    });

    if (!user) {
      return res.status(404).json({ error: "Utilisateur non trouvé" });
    }

    const sent = await sendSupportEmail(user.name, user.email, message);

    if (!sent) {
      return res.status(500).json({ error: "Erreur lors de l'envoi du ticket" });
    }

    res.json({ message: "Ticket envoyé avec succès" });
  } catch (error: any) {
    console.error("SubmitSupportTicket error:", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
};

export default { submitSupportTicket };
