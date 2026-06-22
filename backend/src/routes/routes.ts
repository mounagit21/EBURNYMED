import { Router } from "express";
import * as controller from "../controllers/controller";
import * as authOtpController from "../controllers/authOtpController";
import * as supportController from "../controllers/supportController";
import * as prescriptionController from "../controllers/prescriptionController";
import * as adminController from "../controllers/adminController";
import * as doctorVerificationController from "../controllers/doctorVerificationController";
import { authMiddleware, isAdmin } from "../middleware/auth";
import path from "path";
import fs from "fs";

const router = Router();

// Auth routes (public)
router.post("/auth/register", controller.register);
router.post("/auth/login", controller.login);

// Password reset OTP routes (public)
router.post("/auth/request-reset", authOtpController.requestPasswordReset);
router.post("/auth/verify-reset", authOtpController.verifyResetCode);
router.post("/auth/update-password", authOtpController.updatePassword);

// Protected routes
router.get("/profile", authMiddleware, controller.getProfile);
router.put("/profile", authMiddleware, controller.updateProfile);
router.put("/health-record", authMiddleware, controller.updateHealthRecord);

// Doctors
router.get("/doctors", authMiddleware, controller.getDoctors);
// NOTE: /doctors/patients MUST be before /doctors/:id to avoid route capture
router.get("/doctors/patients", authMiddleware, prescriptionController.getDoctorPatients);
router.get("/doctors/:id", authMiddleware, controller.getDoctorById);
router.get("/doctors/:id/slots", authMiddleware, controller.getAvailableSlots);

// Patients health record (for doctors)
router.get("/patients/:patient_id/health", authMiddleware, controller.getPatientHealthRecord);

// Appointments
router.get("/appointments", authMiddleware, controller.getAppointments);
router.get("/appointments/next", authMiddleware, controller.getNextAppointment);
router.post("/appointments", authMiddleware, controller.createAppointment);
router.put("/appointments/:id/status", authMiddleware, controller.updateAppointmentStatus);

// Messages
router.get("/conversations", authMiddleware, controller.getConversations);
router.get("/messages", authMiddleware, controller.getMessages);
router.post("/messages", authMiddleware, controller.sendMessage);

// Availability
router.get("/availability", authMiddleware, controller.getAvailability);
router.post("/availability", authMiddleware, controller.saveAvailability);

// Patient location
router.put("/patient-location", authMiddleware, controller.updatePatientLocation);

// Doctor location
router.put("/doctor-location", authMiddleware, controller.updateDoctorLocation);
router.get("/doctor-location", authMiddleware, controller.getDoctorLocation);

// Payments
router.get("/payments", authMiddleware, controller.getPayments);

// Push token
router.put("/push-token", authMiddleware, authOtpController.updatePushToken);

// Delete account
router.delete("/profile", authMiddleware, controller.deleteProfile);

// Support
router.post("/support", authMiddleware, supportController.submitSupportTicket);

// Prescriptions (ordonnances)
router.get("/patients/:id/consultations", authMiddleware, prescriptionController.getPatientConsultations);
router.get("/patients/:id/prescriptions", authMiddleware, prescriptionController.getPatientPrescriptions);
router.get("/my-prescriptions", authMiddleware, prescriptionController.getPatientPrescriptionsPatient);
router.post("/prescriptions", authMiddleware, prescriptionController.createPrescription);
router.get("/prescriptions/:id", authMiddleware, prescriptionController.getPrescription);
router.put("/prescriptions/:id/status", authMiddleware, prescriptionController.updatePrescriptionStatus);

// Vérification publique d'ordonnance (sans auth - accessible par QR code)
router.get("/prescriptions/verify/:uniqueId", prescriptionController.verifyPrescription);

// ---- Routes de vérification médecin (protégées) ----
router.get("/doctor/verification-status", authMiddleware, doctorVerificationController.getVerificationStatus);
router.post("/doctor/submit-verification", authMiddleware, doctorVerificationController.submitVerification);

// ---- Routes administrateur (protégées + admin) ----
router.get("/admin/stats", authMiddleware, isAdmin, adminController.getStats);
router.get("/admin/users", authMiddleware, isAdmin, adminController.getUsers);
router.post("/admin/doctors/:id/approve", authMiddleware, isAdmin, adminController.approveDoctor);
router.post("/admin/doctors/:id/reject", authMiddleware, isAdmin, adminController.rejectDoctor);
router.post("/admin/users/:id/freeze", authMiddleware, isAdmin, adminController.freezeUser);
router.post("/admin/users/:id/unfreeze", authMiddleware, isAdmin, adminController.unfreezeUser);
router.delete("/admin/users/:id", authMiddleware, isAdmin, adminController.deleteUser);

export default router;