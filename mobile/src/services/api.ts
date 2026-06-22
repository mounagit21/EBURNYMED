import axios, { AxiosInstance } from "axios";
import { readAsStringAsync, EncodingType } from "expo-file-system/legacy";

const API_URL = "http://192.168.100.4:3000/api";
// Use "http://localhost:3000/api" for iOS simulator or physical device

class ApiService {
  private api: AxiosInstance;
  private token: string | null = null;
  private onUnauthorized: (() => void) | null = null;
  private sessionCleared = false;

  constructor() {
    this.api = axios.create({
      baseURL: API_URL,
      timeout: 10000,
      headers: {
        "Content-Type": "application/json",
      },
    });

    this.api.interceptors.request.use((config) => {
      if (this.token) {
        config.headers.Authorization = `Bearer ${this.token}`;
      }
      return config;
    });

    this.api.interceptors.response.use(
      (response) => response,
      (error) => {
        const status = error.response?.status;
        if (status === 401) {
          const url = error.config?.url ?? "";
          const isAuthRoute =
            url.includes("/auth/login") ||
            url.includes("/auth/register") ||
            url.includes("/auth/request-reset") ||
            url.includes("/auth/verify-reset") ||
            url.includes("/auth/update-password");
          if (!isAuthRoute && !this.sessionCleared) {
            this.sessionCleared = true;
            this.token = null;
            this.onUnauthorized?.();
          }
        } else if (status >= 500) {
          console.log("Server error", status);
        }
        return Promise.reject(error);
      }
    );
  }

  setToken(token: string) {
    this.sessionCleared = false;
    this.token = token;
  }

  clearToken() {
    this.token = null;
  }

  setOnUnauthorized(handler: () => void) {
    this.onUnauthorized = handler;
  }

  // Auth
  async login(email: string, password: string) {
    const response = await this.api.post("/auth/login", { email, password });
    if (response.data.token) {
      this.setToken(response.data.token);
    }
    return response.data;
  }

  async register(data: { email: string; password: string; name: string; role: string; phone?: string; speciality?: string; city?: string; address?: string; hospitalName?: string; doctorCity?: string }) {
    const response = await this.api.post("/auth/register", data);
    if (response.data.token) {
      this.setToken(response.data.token);
    }
    return response.data;
  }

  // Profile
  async getProfile() {
    const response = await this.api.get("/profile");
    return response.data;
  }

  async updateProfile(data: { name?: string; phone?: string; photo_url?: string; email?: string }) {
    const response = await this.api.put("/profile", data);
    return response.data;
  }

  // Health Record
  async updateHealthRecord(data: { weight?: string; blood_pressure?: string; blood_sugar?: string }) {
    const response = await this.api.put("/health-record", data);
    return response.data;
  }

  // Doctors
  async getDoctors(specialty?: string, search?: string) {
    const params = new URLSearchParams();
    if (specialty) params.append("specialty", specialty);
    if (search) params.append("search", search);
    const response = await this.api.get(`/doctors?${params.toString()}`);
    return response.data;
  }

  async getDoctorById(id: string) {
    const response = await this.api.get(`/doctors/${id}`);
    return response.data;
  }

  async getAvailableSlots(doctorId: string, date: string) {
    const response = await this.api.get(`/doctors/${doctorId}/slots?date=${date}`);
    return response.data;
  }

  // Appointments
  async getAppointments() {
    const response = await this.api.get("/appointments");
    return response.data;
  }

  async getNextAppointment() {
    const response = await this.api.get("/appointments/next");
    return response.data;
  }

  async createAppointment(data: { doctor_id: number; date: string; time: string; reason: string; location?: string }) {
    const response = await this.api.post("/appointments", data);
    return response.data;
  }

  async updateAppointmentStatus(id: number, status: string) {
    const response = await this.api.put(`/appointments/${id}/status`, { status });
    return response.data;
  }

  // Messages
  async getConversations() {
    const response = await this.api.get("/conversations");
    return response.data;
  }

  async getMessages(otherId: number) {
    const response = await this.api.get(`/messages?other_id=${otherId}`);
    return response.data;
  }

  async sendMessage(receiverId: number, text: string, type?: string, media_url?: string, file_name?: string, file_type?: string) {
    const response = await this.api.post("/messages", { 
      receiver_id: receiverId, 
      text,
      type: type || "text",
      media_url,
      file_name,
      file_type,
    });
    return response.data;
  }

  async uploadMedia(uri: string, type: string): Promise<{ url: string }> {
    try {
      let uploadUri = uri;
      
      if (uri.startsWith("file://") || uri.startsWith("/")) {
        const base64 = await readAsStringAsync(uri, {
          encoding: EncodingType.Base64,
        });
        let mimeType = "application/octet-stream";
        if (type === "video") mimeType = "video/mp4";
        else if (type === "document") mimeType = "application/pdf";
        else if (type === "voice" || type === "audio") mimeType = "audio/x-m4a";
        else mimeType = "image/jpeg";
        
        uploadUri = `data:${mimeType};base64,${base64}`;
      }
      
      const response = await this.api.post("/upload", { uri: uploadUri, type }, {
        headers: { "Content-Type": "application/json" },
        timeout: 60000,
      });
      return response.data;
    } catch (error: any) {
      console.error("Upload error:", error.message);
      console.error("Upload error response:", error.response?.data);
      throw new Error(error.response?.data?.error || "Erreur d'upload");
    }
  }

  // Patient health (for doctors)
  async getPatientHealthRecord(patientId: number) {
    const response = await this.api.get(`/patients/${patientId}/health`);
    return response.data;
  }

  // Availability
  async getAvailability() {
    const response = await this.api.get("/availability");
    return response.data;
  }

  async saveAvailability(data: any[], price: number = 5000) {
    const response = await this.api.post("/availability", { data, price });
    return response.data;
  }

  async updatePatientLocation(city: string, commune: string, quartier: string, address?: string) {
    const response = await this.api.put("/patient-location", { city, commune, quartier, address });
    return response.data;
  }

  async updateDoctorLocation(hospitalName: string, address: string, doctorCity: string) {
    const response = await this.api.put("/doctor-location", { hospitalName, address, doctorCity });
    return response.data;
  }

  async getDoctorLocation() {
    const response = await this.api.get("/doctor-location");
    return response.data;
  }

  async getPayments() {
    const response = await this.api.get("/payments");
    return response.data;
  }

  async requestPasswordReset(email: string) {
    const response = await this.api.post("/auth/request-reset", { email });
    return response.data;
  }

  async verifyResetCode(email: string, code: string) {
    const response = await this.api.post("/auth/verify-reset", { email, code });
    return response.data;
  }

  async updatePassword(email: string, code: string, newPassword: string) {
    const response = await this.api.post("/auth/update-password", { email, code, newPassword });
    return response.data;
  }

  async updatePushToken(pushToken: string) {
    const response = await this.api.put("/push-token", { pushToken });
    return response.data;
  }

  async submitSupportTicket(message: string) {
    const response = await this.api.post("/support", { message });
    return response.data;
  }

  async deleteAccount() {
    const response = await this.api.delete("/profile");
    return response.data;
  }

  // Prescriptions (Ordonnances)
  async getDoctorPatients() {
    const response = await this.api.get("/doctors/patients");
    return response.data;
  }

  async getPatientConsultations(patientId: number) {
    const response = await this.api.get(`/patients/${patientId}/consultations`);
    return response.data;
  }

  async getPatientPrescriptions(patientId: number) {
    const response = await this.api.get(`/patients/${patientId}/prescriptions`);
    return response.data;
  }

  async getMyPrescriptions() {
    const response = await this.api.get("/my-prescriptions");
    return response.data;
  }

  async createPrescription(data: {
    patientId: number;
    patientName: string;
    patientAge?: number;
    patientSex?: string;
    appointmentId?: number;
    medicaments: Array<{
      nom: string;
      dosage: string;
      posologie: string;
      duree: string;
    }>;
    recommendations?: string;
    observations?: string;
  }) {
    const response = await this.api.post("/prescriptions", data);
    return response.data;
  }

  async getPrescription(id: number) {
    const response = await this.api.get(`/prescriptions/${id}`);
    return response.data;
  }

  async updatePrescriptionStatus(id: number, status: string) {
    const response = await this.api.put(`/prescriptions/${id}/status`, { status });
    return response.data;
  }

  async verifyPrescription(uniqueId: string) {
    const response = await this.api.get(`/prescriptions/verify/${uniqueId}`);
    return response.data;
  }

  // Vérification médecin
  async getVerificationStatus() {
    const response = await this.api.get("/doctor/verification-status");
    return response.data;
  }

  async submitVerification(data: { licenseNumber: string; cniRectoUrl: string; cniVersoUrl: string; selfieUrl: string }) {
    const response = await this.api.post("/doctor/submit-verification", data);
    return response.data;
  }
}

export default new ApiService();