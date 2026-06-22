"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getPayments = exports.getDoctorLocation = exports.updateDoctorLocation = exports.updatePatientLocation = exports.saveAvailability = exports.getAvailability = exports.getPatientHealthRecord = exports.sendMessage = exports.getMessages = exports.getConversations = exports.getAvailableSlots = exports.updateAppointmentStatus = exports.createAppointment = exports.getNextAppointment = exports.getAppointments = exports.getDoctorById = exports.getDoctors = exports.updateHealthRecord = exports.updateProfile = exports.getProfile = exports.login = exports.register = void 0;
const prisma_1 = __importDefault(require("../config/prisma"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const JWT_SECRET = process.env.JWT_SECRET || "eburny_med_secret_key_2024";
const generateToken = (user) => {
    return jsonwebtoken_1.default.sign({ id: user.id, email: user.email, name: user.name, role: user.role }, JWT_SECRET, { expiresIn: "7d" });
};
const register = async (req, res) => {
    try {
        const { email, password, name, role, phone, speciality, city, commune, quartier } = req.body;
        const existing = await prisma_1.default.user.findUnique({ where: { email } });
        if (existing)
            return res.status(400).json({ error: "Email déjà utilisé" });
        const hashedPassword = await bcryptjs_1.default.hash(password, 10);
        const user = await prisma_1.default.user.create({
            data: {
                email,
                password: hashedPassword,
                name,
                role: role || "patient",
                phone,
                speciality,
                verified: role !== "medecin",
                city: role === "patient" ? city : undefined,
                commune: role === "patient" ? commune : undefined,
                quartier: role === "patient" ? quartier : undefined,
            },
        });
        if (role === "medecin") {
            await prisma_1.default.doctorProfile.create({ data: { userId: user.id } });
        }
        const token = generateToken(user);
        res.status(201).json({ user: { id: user.id, email: user.email, name: user.name, role: user.role }, token });
    }
    catch (error) {
        console.error("Register error:", error);
        res.status(500).json({ error: "Erreur serveur" });
    }
};
exports.register = register;
const login = async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = await prisma_1.default.user.findUnique({ where: { email } });
        if (!user)
            return res.status(401).json({ error: "Email ou mot de passe incorrect" });
        const validPassword = await bcryptjs_1.default.compare(password, user.password);
        if (!validPassword)
            return res.status(401).json({ error: "Email ou mot de passe incorrect" });
        const token = generateToken(user);
        const { password: _, ...userWithoutPassword } = user;
        res.json({ user: userWithoutPassword, token });
    }
    catch (error) {
        console.error("Login error:", error);
        res.status(500).json({ error: "Erreur serveur" });
    }
};
exports.login = login;
const getProfile = async (req, res) => {
    try {
        const user = await prisma_1.default.user.findUnique({
            where: { id: req.userId },
            select: { id: true, email: true, name: true, role: true, phone: true, photoUrl: true, speciality: true, verified: true, city: true, commune: true, quartier: true },
        });
        if (!user)
            return res.status(404).json({ error: "Utilisateur non trouvé" });
        if (user.role === "patient") {
            const health = await prisma_1.default.healthRecord.findFirst({ where: { userId: user.id }, orderBy: { recordedAt: "desc" } });
            if (health) {
                user.weight = health.weight;
                user.blood_pressure = health.bloodPressure;
                user.blood_sugar = health.bloodSugar;
            }
        }
        res.json(user);
    }
    catch (error) {
        console.error("GetProfile error:", error);
        res.status(500).json({ error: "Erreur serveur" });
    }
};
exports.getProfile = getProfile;
const updateProfile = async (req, res) => {
    try {
        const { name, phone, photo_url, photoUrl } = req.body;
        const user = await prisma_1.default.user.update({
            where: { id: req.userId },
            data: { name, phone, photoUrl: photo_url || photoUrl },
            select: { id: true, email: true, name: true, role: true, phone: true, photoUrl: true, verified: true },
        });
        res.json(user);
    }
    catch (error) {
        console.error("UpdateProfile error:", error);
        res.status(500).json({ error: "Erreur serveur" });
    }
};
exports.updateProfile = updateProfile;
const updateHealthRecord = async (req, res) => {
    try {
        const { weight, blood_pressure, bloodPressure, blood_sugar, bloodSugar } = req.body;
        const userId = req.userId;
        const latestRecord = await prisma_1.default.healthRecord.findFirst({
            where: { userId },
            orderBy: { recordedAt: "desc" },
        });
        let record;
        if (latestRecord) {
            record = await prisma_1.default.healthRecord.update({
                where: { id: latestRecord.id },
                data: {
                    weight: weight || latestRecord.weight,
                    bloodPressure: (blood_pressure || bloodPressure) || latestRecord.bloodPressure,
                    bloodSugar: (blood_sugar || bloodSugar) || latestRecord.bloodSugar,
                },
            });
        }
        else {
            record = await prisma_1.default.healthRecord.create({
                data: {
                    userId,
                    weight,
                    bloodPressure: blood_pressure || bloodPressure,
                    bloodSugar: blood_sugar || bloodSugar,
                },
            });
        }
        res.json(record);
    }
    catch (error) {
        console.error("UpdateHealthRecord error:", error);
        res.status(500).json({ error: "Erreur serveur" });
    }
};
exports.updateHealthRecord = updateHealthRecord;
const getDoctors = async (req, res) => {
    try {
        const { specialty, search } = req.query;
        const where = { role: "medecin" };
        if (specialty) {
            where.speciality = { contains: specialty, mode: "insensitive" };
        }
        else if (search) {
            where.OR = [
                { name: { contains: search, mode: "insensitive" } },
                { speciality: { contains: search, mode: "insensitive" } },
            ];
        }
        const users = await prisma_1.default.user.findMany({
            where,
            include: { doctorProfile: true, doctorAvailability: true },
        });
        const doctors = users.map(u => {
            const av = u.doctorAvailability?.[0];
            return {
                id: u.id, name: u.name, photo_url: u.photoUrl, speciality: u.speciality,
                experience: u.doctorProfile?.experience, location: u.doctorProfile?.location,
                price: av?.price || u.doctorProfile?.price || 5000,
                rating: u.doctorProfile?.rating, reviews_count: u.doctorProfile?.reviewsCount,
                hospital_name: u.hospitalName, address: u.address, doctor_city: u.doctorCity,
            };
        });
        res.json(doctors);
    }
    catch (error) {
        console.error("GetDoctors error:", error);
        res.status(500).json({ error: "Erreur serveur" });
    }
};
exports.getDoctors = getDoctors;
const getDoctorById = async (req, res) => {
    try {
        const { id } = req.params;
        const user = await prisma_1.default.user.findUnique({
            where: { id: parseInt(id), role: "medecin" },
            include: { doctorProfile: true },
        });
        if (!user)
            return res.status(404).json({ error: "Médecin non trouvé" });
        res.json({
            id: user.id, name: user.name, photo_url: user.photoUrl, speciality: user.speciality,
            phone: user.phone, verified: user.verified, experience: user.doctorProfile?.experience,
            location: user.doctorProfile?.location, price: user.doctorProfile?.price,
            about: user.doctorProfile?.about, education: user.doctorProfile?.education,
            rating: user.doctorProfile?.rating, reviews_count: user.doctorProfile?.reviewsCount,
            hospital_name: user.hospitalName, address: user.address, doctor_city: user.doctorCity,
        });
    }
    catch (error) {
        console.error("GetDoctorById error:", error);
        res.status(500).json({ error: "Erreur serveur" });
    }
};
exports.getDoctorById = getDoctorById;
const getAppointments = async (req, res) => {
    try {
        const userId = req.userId;
        const user = await prisma_1.default.user.findUnique({ where: { id: userId } });
        let appointments;
        if (user.role === "patient") {
            appointments = await prisma_1.default.appointment.findMany({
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
        }
        else if (user.role === "medecin") {
            appointments = await prisma_1.default.appointment.findMany({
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
        }
        else {
            return res.status(403).json({ error: "Accès refusé" });
        }
        res.json(appointments);
    }
    catch (error) {
        console.error("GetAppointments error:", error);
        res.status(500).json({ error: "Erreur serveur" });
    }
};
exports.getAppointments = getAppointments;
const getNextAppointment = async (req, res) => {
    try {
        const userId = req.userId;
        const user = await prisma_1.default.user.findUnique({ where: { id: userId } });
        if (user.role !== "patient") {
            return res.status(403).json({ error: "Accès refusé" });
        }
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const appointment = await prisma_1.default.appointment.findFirst({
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
    }
    catch (error) {
        console.error("GetNextAppointment error:", error);
        res.status(500).json({ error: "Erreur serveur" });
    }
};
exports.getNextAppointment = getNextAppointment;
const createAppointment = async (req, res) => {
    try {
        const { doctor_id, date, time, reason, location } = req.body;
        const patientId = req.userId;
        const existing = await prisma_1.default.appointment.findFirst({
            where: { doctorId: doctor_id, date: new Date(date), time, status: { not: "annule" } },
        });
        if (existing)
            return res.status(400).json({ error: "Créneau déjà pris" });
        const appointment = await prisma_1.default.appointment.create({
            data: { patientId, doctorId: doctor_id, date: new Date(date), time, reason, location },
        });
        res.status(201).json(appointment);
    }
    catch (error) {
        console.error("CreateAppointment error:", error);
        res.status(500).json({ error: "Erreur serveur" });
    }
};
exports.createAppointment = createAppointment;
const updateAppointmentStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;
        const userId = req.userId;
        const user = await prisma_1.default.user.findUnique({ where: { id: userId } });
        let appointment;
        if (user.role === "patient") {
            appointment = await prisma_1.default.appointment.update({ where: { id: parseInt(id), patientId: userId }, data: { status } });
        }
        else if (user.role === "medecin") {
            appointment = await prisma_1.default.appointment.update({ where: { id: parseInt(id), doctorId: userId }, data: { status } });
        }
        else {
            return res.status(403).json({ error: "Accès refusé" });
        }
        if (!appointment)
            return res.status(404).json({ error: "Rendez-vous non trouvé" });
        res.json(appointment);
    }
    catch (error) {
        console.error("UpdateAppointmentStatus error:", error);
        res.status(500).json({ error: "Erreur serveur" });
    }
};
exports.updateAppointmentStatus = updateAppointmentStatus;
const getAvailableSlots = async (req, res) => {
    try {
        const { id } = req.params;
        const { date } = req.query;
        const requestedDate = new Date(date);
        const jsDayOfWeek = requestedDate.getDay(); // 0 = Sunday, 1 = Monday, etc.
        // Convert JS day (0=Sun) to mobile day (0=Lun) for database lookup
        // Mobile uses: 0=Lundi, 1=Mardi, 2=Mercredi, 3=Jeudi, 4=Vendredi, 5=Samedi, 6=Dimanche
        const mobileDay = (jsDayOfWeek + 6) % 7;
        // Get doctor's availability for this day
        const availability = await prisma_1.default.doctorAvailability.findFirst({
            where: { userId: parseInt(id), day: mobileDay },
        });
        // If no availability or not available for this day
        if (!availability || !availability.isAvailable) {
            return res.json({ date, available_slots: [], taken_slots: [] });
        }
        // Generate slots based on doctor's working hours (30 min slots)
        const generateSlots = (start, end, pauseStart, pauseEnd) => {
            const slots = [];
            const [startH, startM] = start.split(":").map(Number);
            const [endH, endM] = end.split(":").map(Number);
            let currentMinutes = startH * 60 + startM;
            const endMinutes = endH * 60 + endM;
            const pauseStartMinutes = pauseStart ? (parseInt(pauseStart.split(":")[0]) * 60 + parseInt(pauseStart.split(":")[1])) : null;
            const pauseEndMinutes = pauseEnd ? (parseInt(pauseEnd.split(":")[0]) * 60 + parseInt(pauseEnd.split(":")[1])) : null;
            while (currentMinutes + 30 <= endMinutes) {
                const timeStr = `${Math.floor(currentMinutes / 60).toString().padStart(2, '0')}:${(currentMinutes % 60).toString().padStart(2, '0')}`;
                // Skip pause time
                if (pauseStartMinutes !== null && pauseEndMinutes !== null) {
                    if (currentMinutes >= pauseStartMinutes && currentMinutes < pauseEndMinutes) {
                        currentMinutes += 30;
                        continue;
                    }
                }
                slots.push(timeStr);
                currentMinutes += 30;
            }
            return slots;
        };
        const allSlots = generateSlots(availability.startTime, availability.endTime, availability.pauseStart || undefined, availability.pauseEnd || undefined);
        // Get taken appointments for this date
        const taken = await prisma_1.default.appointment.findMany({
            where: { doctorId: parseInt(id), date: requestedDate, status: { not: "annule" } },
            select: { time: true },
        });
        const takenTimes = taken.map(t => t.time.substring(0, 5));
        const available = allSlots.filter(slot => !takenTimes.includes(slot));
        res.json({ date, available_slots: available, taken_slots: takenTimes });
    }
    catch (error) {
        console.error("GetAvailableSlots error:", error);
        res.status(500).json({ error: "Erreur serveur" });
    }
};
exports.getAvailableSlots = getAvailableSlots;
const getConversations = async (req, res) => {
    try {
        const userId = req.userId;
        const conversations = await prisma_1.default.conversation.findMany({
            where: { OR: [{ participant1Id: userId }, { participant2Id: userId }] },
            include: { messages: { orderBy: { createdAt: "desc" }, take: 1 } },
        });
        const result = await Promise.all(conversations.map(async (c) => {
            const otherId = c.participant1Id === userId ? c.participant2Id : c.participant1Id;
            const other = await prisma_1.default.user.findUnique({ where: { id: otherId }, select: { name: true, photoUrl: true, role: true } });
            return {
                id: c.id, other_id: otherId, other_name: other?.name, other_photo: other?.photoUrl, other_role: other?.role,
                last_message: c.messages[0]?.text, last_time: c.messages[0]?.createdAt,
            };
        }));
        res.json(result);
    }
    catch (error) {
        console.error("GetConversations error:", error);
        res.status(500).json({ error: "Erreur serveur" });
    }
};
exports.getConversations = getConversations;
const getMessages = async (req, res) => {
    try {
        const userId = req.userId;
        const { other_id } = req.query;
        let conversation = await prisma_1.default.conversation.findFirst({
            where: { OR: [{ participant1Id: userId, participant2Id: parseInt(other_id) }, { participant1Id: parseInt(other_id), participant2Id: userId }] },
        });
        if (!conversation)
            return res.json([]);
        const messages = await prisma_1.default.message.findMany({
            where: { conversationId: conversation.id },
            include: { sender: { select: { name: true, photoUrl: true } } },
            orderBy: { createdAt: "asc" },
        });
        res.json(messages.map(m => ({
            id: m.id, sender_id: m.senderId, text: m.text, read: m.read, created_at: m.createdAt,
            sender_name: m.sender?.name, sender_photo: m.sender?.photoUrl,
            type: m.type, media_url: m.mediaUrl, file_name: m.fileName, file_type: m.fileType,
        })));
    }
    catch (error) {
        console.error("GetMessages error:", error);
        res.status(500).json({ error: "Erreur serveur" });
    }
};
exports.getMessages = getMessages;
const sendMessage = async (req, res) => {
    try {
        const senderId = req.userId;
        const { receiver_id, text, type, media_url, file_name, file_type } = req.body;
        let conversation = await prisma_1.default.conversation.findFirst({
            where: { OR: [{ participant1Id: senderId, participant2Id: receiver_id }, { participant1Id: receiver_id, participant2Id: senderId }] },
        });
        if (!conversation) {
            conversation = await prisma_1.default.conversation.create({
                data: { participant1Id: senderId, participant2Id: receiver_id },
            });
        }
        const message = await prisma_1.default.message.create({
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
        res.status(201).json(message);
    }
    catch (error) {
        console.error("SendMessage error:", error);
        res.status(500).json({ error: "Erreur serveur" });
    }
};
exports.sendMessage = sendMessage;
const getPatientHealthRecord = async (req, res) => {
    try {
        const { patient_id } = req.params;
        const user = await prisma_1.default.user.findUnique({ where: { id: req.userId } });
        if (user?.role !== "medecin")
            return res.status(403).json({ error: "Accès refusé" });
        const records = await prisma_1.default.healthRecord.findMany({
            where: { userId: parseInt(patient_id) },
            orderBy: { recordedAt: "desc" },
        });
        res.json(records);
    }
    catch (error) {
        console.error("GetPatientHealthRecord error:", error);
        res.status(500).json({ error: "Erreur serveur" });
    }
};
exports.getPatientHealthRecord = getPatientHealthRecord;
const getAvailability = async (req, res) => {
    try {
        const userId = req.userId;
        const availability = await prisma_1.default.doctorAvailability.findMany({
            where: { userId },
            orderBy: { day: "asc" },
        });
        if (availability.length === 0) {
            return res.json([]);
        }
        const daysMap = {
            "0": "Dimanche", "1": "Lundi", "2": "Mardi", "3": "Mercredi",
            "4": "Jeudi", "5": "Vendredi", "6": "Samedi"
        };
        const result = availability.map((a) => ({
            day: daysMap[a.day] || a.day,
            startTime: a.startTime,
            endTime: a.endTime,
            pauseStart: a.pauseStart,
            pauseEnd: a.pauseEnd,
            isAvailable: a.isAvailable,
            price: a.price || 5000,
        }));
        // Also get user doctor location
        const user = await prisma_1.default.user.findUnique({ where: { id: userId } });
        res.json({ availability: result, price: result[0]?.price || 5000, location: user ? {
                hospitalName: user.hospitalName,
                address: user.address,
                city: user.doctorCity,
            } : null });
    }
    catch (error) {
        console.error("GetAvailability error:", error);
        res.status(500).json({ error: "Erreur serveur" });
    }
};
exports.getAvailability = getAvailability;
const saveAvailability = async (req, res) => {
    try {
        const userId = req.userId;
        const { data } = req.body;
        const daysMap = {
            "Lundi": 1, "Mardi": 2, "Mercredi": 3, "Jeudi": 4,
            "Vendredi": 5, "Samedi": 6, "Dimanche": 0
        };
        const { price } = req.body;
        const consultPrice = price || 5000;
        for (const item of data) {
            const dayNum = daysMap[item.day];
            if (dayNum === undefined)
                continue;
            const existing = await prisma_1.default.doctorAvailability.findUnique({
                where: { userId_day: { userId, day: dayNum } },
            });
            if (existing) {
                await prisma_1.default.doctorAvailability.update({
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
            }
            else {
                await prisma_1.default.doctorAvailability.create({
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
    }
    catch (error) {
        console.error("SaveAvailability error:", error);
        res.status(500).json({ error: "Erreur serveur" });
    }
};
exports.saveAvailability = saveAvailability;
const updatePatientLocation = async (req, res) => {
    try {
        const userId = req.userId;
        const { city, commune, quartier } = req.body;
        await prisma_1.default.user.update({
            where: { id: userId },
            data: { city, commune, quartier },
        });
        res.json({ success: true });
    }
    catch (error) {
        console.error("UpdatePatientLocation error:", error);
        res.status(500).json({ error: "Erreur serveur" });
    }
};
exports.updatePatientLocation = updatePatientLocation;
const updateDoctorLocation = async (req, res) => {
    try {
        const userId = req.userId;
        const { hospitalName, address, doctorCity } = req.body;
        await prisma_1.default.user.update({
            where: { id: userId },
            data: { hospitalName, address, doctorCity },
        });
        res.json({ success: true });
    }
    catch (error) {
        console.error("UpdateDoctorLocation error:", error);
        res.status(500).json({ error: "Erreur serveur" });
    }
};
exports.updateDoctorLocation = updateDoctorLocation;
const getDoctorLocation = async (req, res) => {
    try {
        const userId = req.userId;
        const user = await prisma_1.default.user.findUnique({ where: { id: userId } });
        res.json({
            hospitalName: user?.hospitalName,
            address: user?.address,
            commune: user?.doctorCity,
        });
    }
    catch (error) {
        console.error("GetDoctorLocation error:", error);
        res.status(500).json({ error: "Erreur serveur" });
    }
};
exports.getDoctorLocation = getDoctorLocation;
const getPayments = async (req, res) => {
    try {
        const userId = req.userId;
        const user = await prisma_1.default.user.findUnique({ where: { id: userId } });
        if (user?.role === "patient") {
            const appointments = await prisma_1.default.appointment.findMany({
                where: { patientId: userId, status: "termine" },
                include: { doctor: { select: { name: true } } },
                orderBy: { date: "desc" },
            });
            const doctorAvailabilities = await prisma_1.default.doctorAvailability.findMany({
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
        }
        else if (user?.role === "medecin") {
            const appointments = await prisma_1.default.appointment.findMany({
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
        }
        else {
            res.json([]);
        }
    }
    catch (error) {
        console.error("GetPayments error:", error);
        res.status(500).json({ error: "Erreur serveur" });
    }
};
exports.getPayments = getPayments;
exports.default = {
    register: exports.register, login: exports.login, getProfile: exports.getProfile, updateProfile: exports.updateProfile, updateHealthRecord: exports.updateHealthRecord,
    getDoctors: exports.getDoctors, getDoctorById: exports.getDoctorById, getAppointments: exports.getAppointments, createAppointment: exports.createAppointment,
    updateAppointmentStatus: exports.updateAppointmentStatus, getAvailableSlots: exports.getAvailableSlots, getConversations: exports.getConversations,
    getMessages: exports.getMessages, sendMessage: exports.sendMessage, getPatientHealthRecord: exports.getPatientHealthRecord,
    getAvailability: exports.getAvailability, saveAvailability: exports.saveAvailability,
    updatePatientLocation: exports.updatePatientLocation, updateDoctorLocation: exports.updateDoctorLocation, getDoctorLocation: exports.getDoctorLocation, getPayments: exports.getPayments,
};
//# sourceMappingURL=controller.js.map