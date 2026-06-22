export interface User {
    id: number;
    email: string;
    name: string;
    role: "patient" | "medecin" | "admin";
    phone?: string;
    photo_url?: string;
    speciality?: string;
    verified: boolean;
    weight?: string;
    blood_pressure?: string;
    blood_sugar?: string;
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
//# sourceMappingURL=index.d.ts.map