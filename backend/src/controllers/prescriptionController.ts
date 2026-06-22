import prisma from "../config/prisma";

export const getDoctorPatients = async (req: any, res: any) => {
  try {
    const userId = req.userId;
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (user?.role !== "medecin") return res.status(403).json({ error: "Accès refusé" });

    const appointments = await prisma.appointment.findMany({
      where: { doctorId: userId, status: { not: "annule" } },
      include: {
        patient: {
          select: {
            id: true, name: true, photoUrl: true, sex: true, dateOfBirth: true,
          },
        },
      },
      orderBy: { date: "desc" },
    });

    const seen = new Set<number>();
    const patients = appointments
      .filter((a) => {
        if (seen.has(a.patient.id)) return false;
        seen.add(a.patient.id);
        return true;
      })
      .map((a) => {
        const p = a.patient;
        const age = p.dateOfBirth
          ? Math.floor((Date.now() - new Date(p.dateOfBirth).getTime()) / (365.25 * 24 * 60 * 60 * 1000))
          : undefined;
        return {
          id: p.id,
          name: p.name,
          photo_url: p.photoUrl,
          sex: p.sex,
          age,
        };
      });

    res.json(patients);
  } catch (error: any) {
    console.error("GetDoctorPatients error:", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
};

export const getPatientConsultations = async (req: any, res: any) => {
  try {
    const patientId = parseInt(req.params.id);
    const doctorId = req.userId;
    const user = await prisma.user.findUnique({ where: { id: doctorId } });
    if (user?.role !== "medecin") return res.status(403).json({ error: "Accès refusé" });

    const appointments = await prisma.appointment.findMany({
      where: { patientId, doctorId },
      include: {
        doctor: { select: { name: true, speciality: true } },
        prescriptions: { select: { id: true, createdAt: true, status: true } },
      },
      orderBy: [{ date: "desc" }, { time: "desc" }],
    });

    const consultations = appointments.map((a) => ({
      id: a.id,
      date: a.date,
      time: a.time.substring(0, 5),
      status: a.status,
      reason: a.reason,
      doctor_name: a.doctor.name,
      doctor_speciality: a.doctor.speciality,
      prescriptions: a.prescriptions.map((p) => ({
        id: p.id,
        created_at: p.createdAt,
        status: p.status,
      })),
    }));

    res.json(consultations);
  } catch (error: any) {
    console.error("GetPatientConsultations error:", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
};

export const getPatientPrescriptions = async (req: any, res: any) => {
  try {
    const patientId = parseInt(req.params.id);
    const doctorId = req.userId;
    const user = await prisma.user.findUnique({ where: { id: doctorId } });
    if (user?.role !== "medecin") return res.status(403).json({ error: "Accès refusé" });

    const prescriptions = await prisma.prescription.findMany({
      where: { patientId },
      include: {
        doctor: { select: { name: true, speciality: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    const result = prescriptions.map((p) => ({
      id: p.id,
      uniqueId: p.uniqueId,
      patientName: p.patientName,
      doctor_name: p.doctor.name,
      doctor_speciality: p.doctor.speciality,
      date: p.createdAt,
      medicaments: p.medicaments,
      status: p.status,
      qrCode: p.qrCode,
    }));

    res.json(result);
  } catch (error: any) {
    console.error("GetPatientPrescriptions error:", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
};

export const getPatientPrescriptionsPatient = async (req: any, res: any) => {
  try {
    const patientId = req.userId;
    const user = await prisma.user.findUnique({ where: { id: patientId } });
    if (user?.role !== "patient") return res.status(403).json({ error: "Accès refusé" });

    const prescriptions = await prisma.prescription.findMany({
      where: { patientId },
      include: {
        doctor: { select: { name: true, speciality: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    const result = prescriptions.map((p) => ({
      id: p.id,
      uniqueId: p.uniqueId,
      patientName: p.patientName,
      doctor_name: p.doctor.name,
      doctor_speciality: p.doctor.speciality,
      date: p.createdAt,
      medicaments: p.medicaments,
      status: p.status,
      qrCode: p.qrCode,
    }));

    res.json(result);
  } catch (error: any) {
    console.error("GetPatientPrescriptionsPatient error:", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
};

export const createPrescription = async (req: any, res: any) => {
  try {
    const doctorId = req.userId;
    const doctor = await prisma.user.findUnique({ where: { id: doctorId } });
    if (doctor?.role !== "medecin") return res.status(403).json({ error: "Accès refusé" });

    const {
      patientId,
      patientName,
      patientAge,
      patientSex,
      appointmentId,
      medicaments,
      recommendations,
      observations,
    } = req.body;

    if (!patientId || !patientName || !medicaments) {
      return res.status(400).json({ error: "Champs obligatoires manquants" });
    }

    const now = new Date();
    const uniqueId = `RX-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}-${String(now.getHours()).padStart(2, "0")}${String(now.getMinutes()).padStart(2, "0")}${String(now.getSeconds()).padStart(2, "0")}-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;

    // Générer le contenu du QR code
    const baseUrl = process.env.BASE_URL || "http://192.168.100.4:3000";
    const qrData = `${baseUrl}/verify-prescription/${uniqueId}`;

    const prescription = await prisma.prescription.create({
      data: {
        uniqueId,
        patientId,
        doctorId,
        appointmentId: appointmentId || null,
        patientName,
        patientAge: patientAge || null,
        patientSex: patientSex || null,
        doctorName: doctor.name,
        doctorSpeciality: doctor.speciality || null,
        doctorOrderNumber: null,
        medicaments: medicaments || [],
        recommendations: recommendations || null,
        observations: observations || null,
        status: "Valide",
        qrCode: qrData,
      },
    });

    res.status(201).json({
      id: prescription.id,
      uniqueId: prescription.uniqueId,
      patientName: prescription.patientName,
      doctorName: prescription.doctorName,
      doctorSpeciality: prescription.doctorSpeciality,
      date: prescription.createdAt,
      medicaments: prescription.medicaments,
      recommendations: prescription.recommendations,
      observations: prescription.observations,
      status: prescription.status,
      qrCode: prescription.qrCode,
    });
  } catch (error: any) {
    console.error("CreatePrescription error:", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
};

export const getPrescription = async (req: any, res: any) => {
  try {
    const id = parseInt(req.params.id);
    const prescription = await prisma.prescription.findUnique({
      where: { id },
      include: {
        doctor: { select: { name: true, speciality: true, phone: true } },
        patient: { select: { name: true, phone: true } },
      },
    });

    if (!prescription) return res.status(404).json({ error: "Ordonnance non trouvée" });

    res.json({
      id: prescription.id,
      uniqueId: prescription.uniqueId,
      patientName: prescription.patientName,
      patientAge: prescription.patientAge,
      patientSex: prescription.patientSex,
      doctorName: prescription.doctorName,
      doctorSpeciality: prescription.doctorSpeciality,
      doctorPhone: prescription.doctor.phone,
      date: prescription.createdAt,
      medicaments: prescription.medicaments,
      recommendations: prescription.recommendations,
      observations: prescription.observations,
      status: prescription.status,
      qrCode: prescription.qrCode,
    });
  } catch (error: any) {
    console.error("GetPrescription error:", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
};

export const verifyPrescription = async (req: any, res: any) => {
  try {
    const { uniqueId } = req.params;
    const prescription = await prisma.prescription.findUnique({
      where: { uniqueId },
      include: {
        doctor: { select: { name: true, speciality: true } },
        patient: { select: { name: true } },
      },
    });

    if (!prescription) {
      return res.json({
        valid: false,
        message: "Ordonnance non valide",
        status: "invalide",
      });
    }

    const isExpired = prescription.status === "Expirée";
    const isRevoked = prescription.status === "Révoquée";
    const isValid = prescription.status === "Valide";

    let badge = "";
    let message = "";
    if (isValid) {
      badge = "success";
      message = "Ordonnance authentique et vérifiée";
    } else if (isExpired) {
      badge = "warning";
      message = "Ordonnance expirée";
    } else if (isRevoked) {
      badge = "error";
      message = "Ordonnance révoquée";
    }

    res.json({
      valid: isValid,
      message,
      badge,
      status: prescription.status,
      prescription: {
        uniqueId: prescription.uniqueId,
        patientName: prescription.patientName,
        doctorName: prescription.doctorName,
        doctorSpeciality: prescription.doctorSpeciality,
        date: prescription.createdAt,
        status: prescription.status,
      },
    });
  } catch (error: any) {
    console.error("VerifyPrescription error:", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
};

export const updatePrescriptionStatus = async (req: any, res: any) => {
  try {
    const id = parseInt(req.params.id);
    const doctorId = req.userId;
    const { status } = req.body;

    const prescription = await prisma.prescription.findUnique({ where: { id } });
    if (!prescription) return res.status(404).json({ error: "Ordonnance non trouvée" });
    if (prescription.doctorId !== doctorId) return res.status(403).json({ error: "Accès refusé" });

    const validStatuses = ["Valide", "Expirée", "Révoquée"];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: "Statut invalide" });
    }

    const updated = await prisma.prescription.update({
      where: { id },
      data: { status },
    });

    res.json({ id: updated.id, status: updated.status });
  } catch (error: any) {
    console.error("UpdatePrescriptionStatus error:", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
};
