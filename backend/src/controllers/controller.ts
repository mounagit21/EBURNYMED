import { Router } from "express";
import prisma from "../config/prisma";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { sendChatNotification } from "../services/notificationService";
import { JWT_SECRET } from "../config/env";
import { geocodeAddress, haversineDistance } from "../services/geocodingService";

const generateToken = (user: any) => {
  return jwt.sign({ id: user.id, email: user.email, name: user.name, role: user.role }, JWT_SECRET, { expiresIn: "7d" });
};

export const register = async (req: any, res: any) => {
  try {
    const { email, password, name, role, phone, speciality, city, commune, quartier, address } = req.body;
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) return res.status(400).json({ error: "Email déjà utilisé" });

    const data: any = {
      email,
      password: await bcrypt.hash(password, 10),
      name,
      role: role || "patient",
      phone,
      speciality,
      verified: role !== "medecin",
      status: role === "medecin" ? "incomplete" : "approved",
    };

    if (role === "patient") {
      data.city = city;
      data.commune = commune;
      data.quartier = quartier;
      data.address = address;
      if (address) {
        const coords = await geocodeAddress(address);
        if (coords) {
          data.latitude = coords.latitude;
          data.longitude = coords.longitude;
        }
      }
    }

    if (role === "medecin") {
      data.hospitalName = req.body.hospitalName;
      data.doctorCity = req.body.doctorCity;
      const fullAddress = [req.body.hospitalName, req.body.doctorCity].filter(Boolean).join(", ");
      data.address = fullAddress;
      if (fullAddress) {
        const coords = await geocodeAddress(fullAddress);
        if (coords) {
          data.hospitalLatitude = coords.latitude;
          data.hospitalLongitude = coords.longitude;
        }
      }
    }

    const user = await prisma.user.create({ data });

    if (role === "medecin") {
      await prisma.doctorProfile.create({ data: { userId: user.id } });
    }

    const token = generateToken(user);
    res.status(201).json({ user: { id: user.id, email: user.email, name: user.name, role: user.role, status: user.status }, token });
  } catch (error: any) {
    console.error("Register error:", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
};

export const login = async (req: any, res: any) => {
  try {
    const { email, password } = req.body;
    const user: any = await prisma.user.findUnique({ where: { email } });
    if (!user) return res.status(401).json({ error: "Email ou mot de passe incorrect" });

    if (user.isDeleted) {
      return res.status(401).json({ error: "Ce compte n'existe pas." });
    }

    if (user.isFrozen) {
      return res.status(403).json({ error: "Votre compte a été suspendu. Contactez le support." });
    }

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) return res.status(401).json({ error: "Email ou mot de passe incorrect" });

    const token = generateToken(user);
    const { password: _, ...userWithoutPassword } = user;
    res.json({ user: userWithoutPassword, token });
  } catch (error: any) {
    console.error("Login error:", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
};

export const getProfile = async (req: any, res: any) => {
  try {
    const user: any = await prisma.user.findUnique({
      where: { id: req.userId },
      select: {
        id: true, email: true, name: true, role: true, status: true, isFrozen: true, isDeleted: true,
        phone: true, photoUrl: true, speciality: true, verified: true,
        licenseNumber: true, cniRectoUrl: true, cniVersoUrl: true, selfieUrl: true, rejectionReason: true,
        city: true, commune: true, quartier: true, address: true, latitude: true, longitude: true,
      },
    });
    if (!user || user.isDeleted) return res.status(404).json({ error: "Utilisateur non trouvé" });

    if (user.role === "patient") {
      const health = await prisma.healthRecord.findFirst({ where: { userId: user.id }, orderBy: { recordedAt: "desc" } });
      if (health) {
        user.weight = health.weight;
        user.blood_pressure = health.bloodPressure;
        user.blood_sugar = health.bloodSugar;
      }
    }

    res.json(user);
  } catch (error: any) {
    console.error("GetProfile error:", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
};

export const updateProfile = async (req: any, res: any) => {
  try {
    const current = await prisma.user.findUnique({ where: { id: req.userId } });
    if (!current || current.isDeleted) return res.status(404).json({ error: "Utilisateur non trouvé" });

    const { name, phone, photo_url, photoUrl, email } = req.body;
    const data: any = { name, phone, photoUrl: photo_url || photoUrl };
    if (email) {
      const existing = await prisma.user.findUnique({ where: { email } });
      if (existing && existing.id !== req.userId) {
        return res.status(400).json({ error: "Cet email est déjà utilisé" });
      }
      data.email = email;
    }
    const user = await prisma.user.update({
      where: { id: req.userId },
      data,
      select: {
        id: true, email: true, name: true, role: true, status: true, isFrozen: true,
        phone: true, photoUrl: true, verified: true,
        licenseNumber: true, rejectionReason: true,
      },
    });
    res.json(user);
  } catch (error: any) {
    console.error("UpdateProfile error:", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
};

export const updateHealthRecord = async (req: any, res: any) => {
  try {
    const { weight, blood_pressure, bloodPressure, blood_sugar, bloodSugar } = req.body;
    const userId = req.userId;
    
    const latestRecord = await prisma.healthRecord.findFirst({
      where: { userId },
      orderBy: { recordedAt: "desc" },
    });

    let record;
    if (latestRecord) {
      record = await prisma.healthRecord.update({
        where: { id: latestRecord.id },
        data: { 
          weight: weight || latestRecord.weight,
          bloodPressure: (blood_pressure || bloodPressure) || latestRecord.bloodPressure,
          bloodSugar: (blood_sugar || bloodSugar) || latestRecord.bloodSugar,
        },
      });
    } else {
      record = await prisma.healthRecord.create({
        data: { 
          userId, 
          weight, 
          bloodPressure: blood_pressure || bloodPressure, 
          bloodSugar: blood_sugar || bloodSugar,
        },
      });
    }
    res.json(record);
  } catch (error: any) {
    console.error("UpdateHealthRecord error:", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
};

export const getDoctors = async (req: any, res: any) => {
  try {
    const { specialty, search } = req.query;
    const where: any = { role: "medecin", isDeleted: false, status: "approved" };

    if (specialty) {
      where.speciality = { contains: specialty, mode: "insensitive" };
    } else if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { speciality: { contains: search, mode: "insensitive" } },
      ];
    }

    const users = await prisma.user.findMany({
      where,
      include: { doctorProfile: true, doctorAvailability: true },
    });

    // Get requesting user's coordinates for distance calculation
    const currentUser = await prisma.user.findUnique({ where: { id: req.userId } });

    const doctors = users.map(u => {
      const av = u.doctorAvailability?.[0];
      let distance: number | null = null;
      const docLat = u.hospitalLatitude ?? u.latitude;
      const docLng = u.hospitalLongitude ?? u.longitude;
      if (currentUser?.latitude != null && currentUser?.longitude != null && docLat != null && docLng != null) {
        distance = haversineDistance(currentUser.latitude, currentUser.longitude, docLat, docLng);
      }
      return {
        id: u.id, name: u.name, photo_url: u.photoUrl, speciality: u.speciality,
        experience: u.doctorProfile?.experience, location: u.doctorProfile?.location,
        price: av?.price || u.doctorProfile?.price || 5000,
        rating: u.doctorProfile?.rating, reviews_count: u.doctorProfile?.reviewsCount,
        hospital_name: u.hospitalName, address: u.address, doctor_city: u.doctorCity,
        latitude: docLat,
        longitude: docLng,
        distance,
      };
    });

    // Sort by distance if patient has coordinates
    if (currentUser?.latitude != null && currentUser?.longitude != null) {
      doctors.sort((a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity));
    }

    res.json(doctors);
  } catch (error: any) {
    console.error("GetDoctors error:", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
};

export const getDoctorById = async (req: any, res: any) => {
  try {
    const { id } = req.params;
    const user: any = await prisma.user.findUnique({
      where: { id: parseInt(id), role: "medecin", isDeleted: false, status: "approved" },
      include: { doctorProfile: true },
    });
    if (!user) return res.status(404).json({ error: "Médecin non trouvé" });

    // Calculate distance from current user
    const currentUser = await prisma.user.findUnique({ where: { id: req.userId } });
    let distance: number | null = null;
    const docLat = user.hospitalLatitude ?? user.latitude;
    const docLng = user.hospitalLongitude ?? user.longitude;
    if (currentUser?.latitude != null && currentUser?.longitude != null && docLat != null && docLng != null) {
      distance = haversineDistance(currentUser.latitude, currentUser.longitude, docLat, docLng);
    }

    res.json({
      id: user.id, name: user.name, photo_url: user.photoUrl, speciality: user.speciality,
      phone: user.phone, verified: user.verified, experience: user.doctorProfile?.experience,
      location: user.doctorProfile?.location, price: user.doctorProfile?.price,
      about: user.doctorProfile?.about, education: user.doctorProfile?.education,
      rating: user.doctorProfile?.rating, reviews_count: user.doctorProfile?.reviewsCount,
      hospital_name: user.hospitalName, address: user.address, doctor_city: user.doctorCity,
      latitude: user.hospitalLatitude ?? user.latitude,
      longitude: user.hospitalLongitude ?? user.longitude,
      distance,
    });
  } catch (error: any) {
    console.error("GetDoctorById error:", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
};

export const getAppointments = async (req: any, res: any) => {
  try {
    const userId = req.userId;
    const user: any = await prisma.user.findUnique({ where: { id: userId } });

    let appointments: any[];
    if (user.role === "patient") {
      appointments = await prisma.appointment.findMany({
        where: { patientId: userId },
        include: { doctor: { select: { name: true, photoUrl: true, speciality: true } } },
        orderBy: [{ date: "desc" }, { time: "desc" }],
      });
      appointments = appointments.map(a => ({
        id: a.id, patient_id: a.patientId, doctor_id: a.doctorId,
        date: a.date.toISOString().split("T")[0], time: a.time, duration: a.duration,
        status: a.status, reason: a.reason, location: a.location,
        doctor_name: a.doctor?.name, doctor_photo: a.doctor?.photoUrl, doctor_speciality: a.doctor?.speciality,
      }));
    } else if (user.role === "medecin") {
      appointments = await prisma.appointment.findMany({
        where: { doctorId: userId },
        include: { patient: { select: { name: true, photoUrl: true } } },
        orderBy: [{ date: "desc" }, { time: "desc" }],
      });
      appointments = appointments.map(a => ({
        id: a.id, patient_id: a.patientId, doctor_id: a.doctorId,
        date: a.date.toISOString().split("T")[0], time: a.time, duration: a.duration,
        status: a.status, reason: a.reason, location: a.location,
        patient_name: a.patient?.name, patient_photo: a.patient?.photoUrl,
      }));
    } else {
      return res.status(403).json({ error: "Accès refusé" });
    }

    res.json(appointments);
  } catch (error: any) {
    console.error("GetAppointments error:", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
};

export const getNextAppointment = async (req: any, res: any) => {
  try {
    const userId = req.userId;
    const user: any = await prisma.user.findUnique({ where: { id: userId } });

    if (user.role !== "patient") {
      return res.status(403).json({ error: "Accès refusé" });
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const appointment = await prisma.appointment.findFirst({
      where: { 
        patientId: userId,
        date: { gte: today },
        status: { in: ["confirme", "en_attente"] }
      },
      include: { doctor: { select: { name: true, photoUrl: true, speciality: true } } },
      orderBy: [{ date: "asc" }, { time: "asc" }],
    });

    if (!appointment) {
      return res.json(null);
    }

    res.json({
      id: appointment.id,
      date: appointment.date.toISOString().split("T")[0],
      time: appointment.time,
      status: appointment.status,
      reason: appointment.reason,
      location: appointment.location,
      doctor_name: appointment.doctor?.name,
      doctor_photo: appointment.doctor?.photoUrl,
      doctor_speciality: appointment.doctor?.speciality,
    });
  } catch (error: any) {
    console.error("GetNextAppointment error:", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
};

export const createAppointment = async (req: any, res: any) => {
  try {
    const { doctor_id, date, time, reason, location } = req.body;
    const patientId = req.userId;

    const existing = await prisma.appointment.findFirst({
      where: { doctorId: doctor_id, date: new Date(date), time, status: { not: "annule" } },
    });
    if (existing) return res.status(400).json({ error: "Créneau déjà pris" });

    const appointment = await prisma.appointment.create({
      data: { patientId, doctorId: doctor_id, date: new Date(date), time, reason, location },
    });

    res.status(201).json(appointment);
  } catch (error: any) {
    console.error("CreateAppointment error:", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
};

export const updateAppointmentStatus = async (req: any, res: any) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const userId = req.userId;
    const user: any = await prisma.user.findUnique({ where: { id: userId } });

    let appointment: any;
    if (user.role === "patient") {
      appointment = await prisma.appointment.update({ where: { id: parseInt(id), patientId: userId }, data: { status } });
    } else if (user.role === "medecin") {
      appointment = await prisma.appointment.update({ where: { id: parseInt(id), doctorId: userId }, data: { status } });
    } else {
      return res.status(403).json({ error: "Accès refusé" });
    }

    if (!appointment) return res.status(404).json({ error: "Rendez-vous non trouvé" });
    res.json(appointment);
  } catch (error: any) {
    console.error("UpdateAppointmentStatus error:", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
};

export const getAvailableSlots = async (req: any, res: any) => {
  try {
    const { id } = req.params;
    const { date } = req.query;
    
    const requestedDate = new Date(date as string);
    const jsDayOfWeek = requestedDate.getDay();
    const mobileDay = (jsDayOfWeek + 6) % 7;
    
    const DAY_START = "07:00";
    const DAY_END = "19:00";
    
    const toMinutes = (t: string): number => {
      const [h, m] = t.split(":").map(Number);
      return h * 60 + m;
    };
    
    const formatTime = (minutes: number): string => {
      return `${Math.floor(minutes / 60).toString().padStart(2, '0')}:${(minutes % 60).toString().padStart(2, '0')}`;
    };
    
    const generateAllDaySlots = (): string[] => {
      const slots: string[] = [];
      let current = toMinutes(DAY_START);
      const end = toMinutes(DAY_END);
      while (current + 30 <= end) {
        slots.push(formatTime(current));
        current += 30;
      }
      return slots;
    };
    
    const allDaySlots = generateAllDaySlots();
    
    // Vérifier que le médecin existe et est approuvé
    const doctor = await prisma.user.findUnique({
      where: { id: parseInt(id as string), role: "medecin", isDeleted: false, status: "approved" },
    });
    if (!doctor) {
      return res.status(404).json({ error: "Médecin non trouvé" });
    }

    // Get doctor's availability for this day
    const availability = await prisma.doctorAvailability.findFirst({
      where: { userId: parseInt(id as string), day: mobileDay },
    });
    
    // Get taken appointments for this date (used for both cases)
    const taken = await prisma.appointment.findMany({
      where: { doctorId: parseInt(id as string), date: requestedDate, status: { not: "annule" } },
      select: { time: true },
    });
    const takenTimes = new Set(taken.map(t => t.time.substring(0, 5)));
    
    // If no availability or not available for this day
    if (!availability || !availability.isAvailable) {
      const slots = allDaySlots.map(time => ({ time, status: "outside" }));
      return res.json({ date, work_start: null, work_end: null, pause_start: null, pause_end: null, slots });
    }
    
    // Doctor is available — build slots with statuses
    const workStart = toMinutes(availability.startTime);
    const workEnd = toMinutes(availability.endTime);
    const pauseStart = availability.pauseStart ? toMinutes(availability.pauseStart) : null;
    const pauseEnd = availability.pauseEnd ? toMinutes(availability.pauseEnd) : null;
    
    const slots = allDaySlots.map(time => {
      const minutes = toMinutes(time);
      
      if (minutes < workStart || minutes >= workEnd) {
        return { time, status: "outside" };
      }
      if (pauseStart !== null && pauseEnd !== null && minutes >= pauseStart && minutes < pauseEnd) {
        return { time, status: "pause" };
      }
      if (takenTimes.has(time)) {
        return { time, status: "taken" };
      }
      return { time, status: "available" };
    });
    
    res.json({
      date,
      work_start: availability.startTime,
      work_end: availability.endTime,
      pause_start: availability.pauseStart || null,
      pause_end: availability.pauseEnd || null,
      slots
    });
  } catch (error: any) {
    console.error("GetAvailableSlots error:", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
};

export const getConversations = async (req: any, res: any) => {
  try {
    const userId = req.userId;
    const conversations = await prisma.conversation.findMany({
      where: { OR: [{ participant1Id: userId }, { participant2Id: userId }] },
      include: { messages: { orderBy: { createdAt: "desc" }, take: 1 } },
    });

    const result = await Promise.all(conversations.map(async (c: any) => {
      const otherId = c.participant1Id === userId ? c.participant2Id : c.participant1Id;
      const other = await prisma.user.findUnique({ where: { id: otherId }, select: { name: true, photoUrl: true, role: true } });
      return {
        id: c.id, other_id: otherId, other_name: other?.name, other_photo: other?.photoUrl, other_role: other?.role,
        last_message: c.messages[0]?.text, last_time: c.messages[0]?.createdAt,
      };
    }));

    res.json(result);
  } catch (error: any) {
    console.error("GetConversations error:", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
};

export const getMessages = async (req: any, res: any) => {
  try {
    const userId = req.userId;
    const { other_id } = req.query;

    let conversation = await prisma.conversation.findFirst({
      where: { OR: [{ participant1Id: userId, participant2Id: parseInt(other_id as string) }, { participant1Id: parseInt(other_id as string), participant2Id: userId }] },
    });

    if (!conversation) return res.json([]);

    const messages = await prisma.message.findMany({
      where: { conversationId: conversation.id },
      include: { sender: { select: { name: true, photoUrl: true } } },
      orderBy: { createdAt: "asc" },
    });

    res.json(messages.map(m => ({
      id: m.id, sender_id: m.senderId, text: m.text, read: m.read, created_at: m.createdAt,
      sender_name: m.sender?.name, sender_photo: m.sender?.photoUrl,
      type: m.type, media_url: m.mediaUrl, file_name: m.fileName, file_type: m.fileType,
    })));
  } catch (error: any) {
    console.error("GetMessages error:", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
};

export const sendMessage = async (req: any, res: any) => {
  try {
    const senderId = req.userId;
    const { receiver_id, text, type, media_url, file_name, file_type } = req.body;

    let conversation = await prisma.conversation.findFirst({
      where: { OR: [{ participant1Id: senderId, participant2Id: receiver_id }, { participant1Id: receiver_id, participant2Id: senderId }] },
    });

    if (!conversation) {
      conversation = await prisma.conversation.create({
        data: { participant1Id: senderId, participant2Id: receiver_id },
      });
    }

    const sender = await prisma.user.findUnique({
      where: { id: senderId },
      select: { name: true },
    });

    const message = await prisma.message.create({
      data: { 
        conversationId: conversation.id, 
        senderId, 
        receiverId: receiver_id, 
        text,
        type: type || "text",
        mediaUrl: media_url,
        fileName: file_name,
        fileType: file_type,
      },
    });

    sendChatNotification(receiver_id, sender?.name || " quelqu'un", text);

    res.status(201).json(message);
  } catch (error: any) {
    console.error("SendMessage error:", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
};

export const getPatientHealthRecord = async (req: any, res: any) => {
  try {
    const { patient_id } = req.params;
    const user: any = await prisma.user.findUnique({ where: { id: req.userId } });
    if (user?.role !== "medecin") return res.status(403).json({ error: "Accès refusé" });

    const records = await prisma.healthRecord.findMany({
      where: { userId: parseInt(patient_id) },
      orderBy: { recordedAt: "desc" },
    });

    res.json(records);
  } catch (error: any) {
    console.error("GetPatientHealthRecord error:", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
};

export const getAvailability = async (req: any, res: any) => {
  try {
    const userId = req.userId;
    const availability = await prisma.doctorAvailability.findMany({
      where: { userId },
      orderBy: { day: "asc" },
    });

    if (availability.length === 0) {
      return res.json([]);
    }

    const daysMap: Record<string, string> = {
      "0": "Dimanche", "1": "Lundi", "2": "Mardi", "3": "Mercredi",
      "4": "Jeudi", "5": "Vendredi", "6": "Samedi"
    };

    const result = availability.map((a: any) => ({
      day: daysMap[a.day] || a.day,
      startTime: a.startTime,
      endTime: a.endTime,
      pauseStart: a.pauseStart,
      pauseEnd: a.pauseEnd,
      isAvailable: a.isAvailable,
      price: a.price || 5000,
    }));

    // Also get user doctor location
    const user = await prisma.user.findUnique({ where: { id: userId } });
    res.json({ availability: result, price: result[0]?.price || 5000, location: user ? {
      hospitalName: user.hospitalName,
      address: user.address,
      city: user.doctorCity,
    } : null });
  } catch (error: any) {
    console.error("GetAvailability error:", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
};

export const saveAvailability = async (req: any, res: any) => {
  try {
    const userId = req.userId;
    const { data } = req.body;

    const daysMap: Record<string, number> = {
      "Lundi": 1, "Mardi": 2, "Mercredi": 3, "Jeudi": 4,
      "Vendredi": 5, "Samedi": 6, "Dimanche": 0
    };

    const { price } = req.body;
    const consultPrice = price || 5000;

    for (const item of data) {
      const dayNum = daysMap[item.day];
      if (dayNum === undefined) continue;

      const existing = await prisma.doctorAvailability.findUnique({
        where: { userId_day: { userId, day: dayNum } },
      });

      if (existing) {
        await prisma.doctorAvailability.update({
          where: { id: existing.id },
          data: {
            startTime: item.start_time || "09:00",
            endTime: item.end_time || "17:00",
            pauseStart: item.pause_start || "13:00",
            pauseEnd: item.pause_end || "14:00",
            isAvailable: item.is_available ?? true,
            price: consultPrice,
          },
        });
      } else {
        await prisma.doctorAvailability.create({
          data: {
            userId,
            day: dayNum,
            startTime: item.start_time || "09:00",
            endTime: item.end_time || "17:00",
            pauseStart: item.pause_start || "13:00",
            pauseEnd: item.pause_end || "14:00",
            isAvailable: item.is_available ?? true,
            price: consultPrice,
          },
        });
      }
    }

    res.json({ success: true });
  } catch (error: any) {
    console.error("SaveAvailability error:", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
};

export const updatePatientLocation = async (req: any, res: any) => {
  try {
    const userId = req.userId;
    const { city, commune, quartier, address } = req.body;
    const data: any = { city, commune, quartier, address };
    if (address) {
      const coords = await geocodeAddress(address);
      if (coords) {
        data.latitude = coords.latitude;
        data.longitude = coords.longitude;
      }
    }
    await prisma.user.update({
      where: { id: userId },
      data,
    });
    res.json({ success: true });
  } catch (error: any) {
    console.error("UpdatePatientLocation error:", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
};
export const updateDoctorLocation = async (req: any, res: any) => {
  try {
    const userId = req.userId;
    const { hospitalName, address, doctorCity } = req.body;
    const data: any = { hospitalName, doctorCity };
    const fullAddress = [hospitalName, doctorCity].filter(Boolean).join(", ");
    data.address = fullAddress || address;
    if (fullAddress) {
      const coords = await geocodeAddress(fullAddress);
      if (coords) {
        data.hospitalLatitude = coords.latitude;
        data.hospitalLongitude = coords.longitude;
      }
    }
    await prisma.user.update({
      where: { id: userId },
      data,
    });
    res.json({ success: true });
  } catch (error: any) {
    console.error("UpdateDoctorLocation error:", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
};

export const getDoctorLocation = async (req: any, res: any) => {
  try {
    const userId = req.userId;
    const user = await prisma.user.findUnique({ where: { id: userId } });
    res.json({
      hospitalName: user?.hospitalName,
      address: user?.address,
      commune: user?.doctorCity,
      latitude: user?.hospitalLatitude ?? user?.latitude,
      longitude: user?.hospitalLongitude ?? user?.longitude,
    });
  } catch (error: any) {
    console.error("GetDoctorLocation error:", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
};

export const getPayments = async (req: any, res: any) => {
  try {
    const userId = req.userId;
    const user = await prisma.user.findUnique({ where: { id: userId } });
    
    if (user?.role === "patient") {
      const appointments = await prisma.appointment.findMany({
        where: { patientId: userId, status: "termine" },
        include: { doctor: { select: { name: true } } },
        orderBy: { date: "desc" },
      });
      
      const doctorAvailabilities = await prisma.doctorAvailability.findMany({
        where: { userId: { in: appointments.map(a => a.doctorId) } },
      });
      const priceMap = Object.fromEntries(doctorAvailabilities.map(a => [a.userId, a.price]));
      
      const result = appointments.map(a => ({
        id: a.id,
        doctorName: a.doctor.name,
        date: a.date,
        time: a.time,
        amount: priceMap[a.doctorId] || 5000,
      }));
      res.json(result);
    } else if (user?.role === "medecin") {
      const appointments = await prisma.appointment.findMany({
        where: { doctorId: userId, status: "termine" },
        include: { patient: { select: { name: true } } },
        orderBy: { date: "desc" },
      });
      
      const result = appointments.map(a => ({
        id: a.id,
        patientName: a.patient.name,
        date: a.date,
        time: a.time,
        amount: 5000,
      }));
      res.json(result);
    } else {
      res.json([]);
    }
  } catch (error: any) {
    console.error("GetPayments error:", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
};

export const deleteProfile = async (req: any, res: any) => {
  try {
    const userId = req.userId;
    await prisma.user.update({
      where: { id: userId },
      data: { isDeleted: true },
    });
    res.json({ success: true });
  } catch (error: any) {
    console.error("DeleteProfile error:", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
};

export default {
  register, login, getProfile, updateProfile, updateHealthRecord,
  getDoctors, getDoctorById, getAppointments, createAppointment,
  updateAppointmentStatus, getAvailableSlots, getConversations,
  getMessages, sendMessage, getPatientHealthRecord,
  getAvailability, saveAvailability,
  updatePatientLocation, updateDoctorLocation, getDoctorLocation, getPayments,
  deleteProfile,
};