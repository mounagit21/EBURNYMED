import prisma from "../config/prisma";

// GET /admin/users - Liste tous les utilisateurs avec filtres
export const getUsers = async (req: any, res: any) => {
  try {
    const { role, status, page = "1", limit = "20" } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const where: any = { isDeleted: false };
    if (role) where.role = role;
    if (status) where.status = status;

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip,
        take: parseInt(limit),
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          status: true,
          isFrozen: true,
          phone: true,
          speciality: true,
          verified: true,
          createdAt: true,
          licenseNumber: true,
          cniRectoUrl: true,
          cniVersoUrl: true,
          selfieUrl: true,
          rejectionReason: true,
        },
      }),
      prisma.user.count({ where }),
    ]);

    res.json({ users, total, page: parseInt(page), totalPages: Math.ceil(total / parseInt(limit)) });
  } catch (error: any) {
    console.error("GetUsers error:", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
};

// GET /admin/stats - Statistiques du dashboard
export const getStats = async (req: any, res: any) => {
  try {
    const [
      totalPatients,
      totalDoctors,
      pendingDoctors,
      frozenAccounts,
      registrationsByDay,
    ] = await Promise.all([
      prisma.user.count({ where: { role: "patient", isDeleted: false } }),
      prisma.user.count({ where: { role: "medecin", isDeleted: false } }),
      prisma.user.count({ where: { role: "medecin", status: "pending", isDeleted: false } }),
      prisma.user.count({ where: { isFrozen: true, isDeleted: false } }),
      prisma.user.findMany({
        where: { isDeleted: false, createdAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } },
        select: { createdAt: true, role: true },
        orderBy: { createdAt: "asc" },
      }),
    ]);

    // Grouper les inscriptions par jour
    const registrationsByDate: Record<string, { patients: number; doctors: number }> = {};
    for (const r of registrationsByDay) {
      const dateKey = r.createdAt.toISOString().split("T")[0];
      if (!registrationsByDate[dateKey]) registrationsByDate[dateKey] = { patients: 0, doctors: 0 };
      if (r.role === "patient") registrationsByDate[dateKey].patients++;
      else registrationsByDate[dateKey].doctors++;
    }

    res.json({
      totalPatients,
      totalDoctors,
      pendingDoctors,
      frozenAccounts,
      registrationsByDate,
    });
  } catch (error: any) {
    console.error("GetStats error:", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
};

// POST /admin/doctors/:id/approve - Approuver un médecin
export const approveDoctor = async (req: any, res: any) => {
  try {
    const { id } = req.params;
    const doctor = await prisma.user.findUnique({ where: { id: parseInt(id) } });
    if (!doctor || doctor.role !== "medecin") {
      return res.status(404).json({ error: "Médecin non trouvé" });
    }

    const updated = await prisma.user.update({
      where: { id: parseInt(id) },
      data: {
        status: "approved",
        verified: true,
        rejectionReason: null,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        verified: true,
      },
    });

    res.json({ message: "Médecin approuvé avec succès", user: updated });
  } catch (error: any) {
    console.error("ApproveDoctor error:", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
};


// POST /admin/doctors/:id/reject - Rejeter un médecin avec motif
export const rejectDoctor = async (req: any, res: any) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    if (!reason || reason.trim() === "") {
      return res.status(400).json({ error: "Le motif du rejet est obligatoire." });
    }

    const doctor = await prisma.user.findUnique({ where: { id: parseInt(id) } });
    if (!doctor || doctor.role !== "medecin") {
      return res.status(404).json({ error: "Médecin non trouvé" });
    }

    const updated = await prisma.user.update({
      where: { id: parseInt(id) },
      data: {
        status: "rejected",
        verified: false,
        rejectionReason: reason,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        rejectionReason: true,
      },
    });

    res.json({ message: "Médecin rejeté", user: updated });
  } catch (error: any) {
    console.error("RejectDoctor error:", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
};

// POST /admin/users/:id/freeze - Geler un compte
export const freezeUser = async (req: any, res: any) => {
  try {
    const { id } = req.params;
    const user = await prisma.user.findUnique({ where: { id: parseInt(id) } });
    if (!user || user.isDeleted) {
      return res.status(404).json({ error: "Utilisateur non trouvé" });
    }

    const updated = await prisma.user.update({
      where: { id: parseInt(id) },
      data: { isFrozen: true },
      select: { id: true, name: true, email: true, isFrozen: true },
    });

    res.json({ message: "Compte gelé avec succès", user: updated });
  } catch (error: any) {
    console.error("FreezeUser error:", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
};

// POST /admin/users/:id/unfreeze - Dégeler un compte
export const unfreezeUser = async (req: any, res: any) => {
  try {
    const { id } = req.params;
    const user = await prisma.user.findUnique({ where: { id: parseInt(id) } });
    if (!user || user.isDeleted) {
      return res.status(404).json({ error: "Utilisateur non trouvé" });
    }

    const updated = await prisma.user.update({
      where: { id: parseInt(id) },
      data: { isFrozen: false },
      select: { id: true, name: true, email: true, isFrozen: true },
    });

    res.json({ message: "Compte dégelé avec succès", user: updated });
  } catch (error: any) {
    console.error("UnfreezeUser error:", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
};

// DELETE /admin/users/:id - Soft delete
export const deleteUser = async (req: any, res: any) => {
  try {
    const { id } = req.params;
    const user = await prisma.user.findUnique({ where: { id: parseInt(id) } });
    if (!user || user.isDeleted) {
      return res.status(404).json({ error: "Utilisateur non trouvé" });
    }

    const updated = await prisma.user.update({
      where: { id: parseInt(id) },
      data: { isDeleted: true },
      select: { id: true, name: true, email: true, isDeleted: true },
    });

    res.json({ message: "Compte supprimé avec succès", user: updated });
  } catch (error: any) {
    console.error("DeleteUser error:", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
};
