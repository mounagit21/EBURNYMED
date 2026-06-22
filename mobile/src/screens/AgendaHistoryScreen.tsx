import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, ActivityIndicator, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useAuth } from "../contexts/AuthContext";
import ApiService from "../services/api";

interface Appointment {
  id: number;
  patient_id: number;
  patient_name?: string;
  patient_photo?: string;
  date: string;
  time: string;
  reason?: string;
  status: string;
}

export default function AgendaHistoryScreen() {
  const navigation = useNavigation();
  const { user } = useAuth();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    loadAppointments();
  }, [user]);

  const loadAppointments = async () => {
    try {
      setLoading(true);
      const data = await ApiService.getAppointments();
      const terminated = data.filter((a: Appointment) => a.status === "termine");
      setAppointments(terminated);
    } catch (error) {
      console.error("Error loading appointments:", error);
    } finally {
      setLoading(false);
    }
  };

  const completedAppointments = appointments.filter(a => a.status === "termine");

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#1a1a1a" />
        </TouchableOpacity>
        <Text style={styles.title}>Historique</Text>
        <View style={{ width: 24 }} />
      </View>

      <Text style={styles.subtitle}>Tous vos rendez-vous terminés</Text>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#E11D48" />
        </View>
      ) : completedAppointments.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="calendar-outline" size={48} color="#ccc" />
          <Text style={styles.emptyText}>Aucun rendez-vous terminé</Text>
        </View>
      ) : (
        completedAppointments.map((appointment) => (
          <View key={appointment.id} style={styles.appointmentCard}>
            <View style={styles.appointmentHeader}>
              {appointment.patient_photo ? (
                <Image source={{ uri: appointment.patient_photo }} style={styles.patientAvatar} />
              ) : (
                <View style={styles.patientAvatarPlaceholder}>
                  <Text style={styles.patientAvatarText}>{appointment.patient_name?.charAt(0) || "?"}</Text>
                </View>
              )}
              <View style={styles.appointmentInfo}>
                <Text style={styles.patientName}>{appointment.patient_name || "Patient"}</Text>
                <Text style={styles.appointmentReason}>{appointment.reason || "Consultation"}</Text>
              </View>
              <View style={styles.appointmentTime}>
                <Text style={styles.dateText}>{new Date(appointment.date).toLocaleDateString("fr-FR")}</Text>
                <Text style={styles.timeText}>{appointment.time?.substring(0, 5)}</Text>
              </View>
            </View>
            <View style={styles.statusBadge}>
              <Text style={styles.statusText}>Terminé</Text>
            </View>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f8f9fa" },
  loadingContainer: { flex: 1, justifyContent: "center", alignItems: "center", padding: 40 },
  emptyContainer: { flex: 1, justifyContent: "center", alignItems: "center", padding: 40 },
  emptyText: { fontSize: 16, color: "#999", marginTop: 12 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 20, paddingTop: 50, backgroundColor: "#fff" },
  backButton: { padding: 4 },
  title: { fontSize: 20, fontWeight: "bold", color: "#1a1a1a" },
  subtitle: { fontSize: 14, color: "#666", padding: 20, paddingBottom: 16 },
  appointmentCard: { backgroundColor: "#fff", marginHorizontal: 20, marginBottom: 12, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: "#e5e5e5" },
  appointmentHeader: { flexDirection: "row", alignItems: "center" },
  patientAvatar: { width: 50, height: 50, borderRadius: 25 },
  patientAvatarPlaceholder: { width: 50, height: 50, borderRadius: 25, backgroundColor: "#E11D48", justifyContent: "center", alignItems: "center" },
  patientAvatarText: { color: "#fff", fontSize: 20, fontWeight: "bold" },
  appointmentInfo: { flex: 1, marginLeft: 12 },
  patientName: { fontSize: 16, fontWeight: "600", color: "#1a1a1a" },
  appointmentReason: { fontSize: 14, color: "#666" },
  appointmentTime: { alignItems: "flex-end" },
  dateText: { fontSize: 12, color: "#666" },
  timeText: { fontSize: 14, fontWeight: "600", color: "#1a1a1a" },
  statusBadge: { backgroundColor: "#DCFCE7", paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, alignSelf: "flex-start", marginTop: 12 },
  statusText: { fontSize: 12, color: "#16A34A", fontWeight: "600" },
});