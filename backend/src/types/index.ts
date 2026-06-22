export interface User {
  id: number;
  email: string;
  name: string;
  role: "patient" | "medecin" | "admin";
  status?: "incomplete" | "pending" | "approved" | "rejected";
  isFrozen?: boolean;
  isDeleted?: boolean;
  phone?: string;
  photo_url?: string;
  speciality?: string;
  verified: boolean;
  licenseNumber?: string;
  cniRectoUrl?: string;
  cniVersoUrl?: string;
  selfieUrl?: string;
  rejectionReason?: string;
  weight?: string;
  blood_pressure?: string;
  blood_sugar?: string;
  address?: string;
  latitude?: number;
  longitude?: number;
}

export interface DoctorProfile {
  id: number;
  user_id: number;
  experience?: string;
  location?: string;
  price?: string;
  about?: string;
  education?: string;
  rating: number;
  reviews_count: number;
}

export interface Appointment {
  id: number;
  patient_id: number;
  doctor_id: number;
  date: string;
  time: string;
  duration: number;
  status: "en_attente" | "confirme" | "termine" | "annule";
  reason?: string;
  location?: string;
}

export interface HealthRecord {
  id: number;
  user_id: number;
  weight?: string;
  blood_pressure?: string;
  blood_sugar?: string;
  recorded_at: Date;
}

export interface Message {
  id: number;
  conversation_id: number;
  sender_id: number;
  text: string;
  read: boolean;
  created_at: Date;
}

export interface AuthRequest extends Express.Request {
  user?: User;
  userId?: number;
}