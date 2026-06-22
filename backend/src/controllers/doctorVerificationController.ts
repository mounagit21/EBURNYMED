import prisma from "../config/prisma";

// POST /doctor/submit-verification - Soumettre les justificatifs
export const submitVerification = async (req: any, res: any) => {
  try {
    const userId = req.userId;
    const { licenseNumber, cniRectoUrl, cniVersoUrl, selfieUrl } = req.body;

    if (!licenseNumber || !cniRectoUrl || !cniVersoUrl || !selfieUrl) {
      return res.status(400).json({
        error: "Tous les champs sont obligatoires : numéro d'ordre, CNI recto, CNI verso, selfie.",
      });
    }

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user || user.role !== "medecin") {
      return res.status(403).json({ error: "Accès réservé aux médecins." });
    }

    if (user.isFrozen) {
      return res.status(403).json({ error: "Votre compte a été suspendu. Contactez le support." });
    }

    const updated = await prisma.user.update({
      where: { id: userId },
      data: {
        licenseNumber,
        cniRectoUrl,
        cniVersoUrl,
        selfieUrl,
        status: "pending",
        rejectionReason: null,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        licenseNumber: true,
        cniRectoUrl: true,
        cniVersoUrl: true,
        selfieUrl: true,
      },
    });

    res.json({
      message: "Vos documents ont été soumis. Votre compte est en cours de vérification.",
      user: updated,
    });
  } catch (error: any) {
    console.error("SubmitVerification error:", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
};

// GET /doctor/verification-status - Voir le statut de vérification
export const getVerificationStatus = async (req: any, res: any) => {
  try {
    const userId = req.userId;
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        role: true,
        status: true,
        isFrozen: true,
        isDeleted: true,
        verified: true,
        licenseNumber: true,
        cniRectoUrl: true,
        cniVersoUrl: true,
        selfieUrl: true,
        rejectionReason: true,
      },
    });

    if (!user || user.role !== "medecin") {
      return res.status(403).json({ error: "Accès réservé aux médecins." });
    }

    res.json(user);
  } catch (error: any) {
    console.error("GetVerificationStatus error:", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
};
