import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useAuth } from "../contexts/AuthContext";
import ApiService from "../services/api";

const statusColors: Record<string, { bg: string; text: string }> = {
  confirme: { bg: "#D1FAE5", text: "#10B981" },
  en_attente: { bg: "#FEF3C7", text: "#F59E0B" },
  termine: { bg: "#DCFCE7", text: "#16A34A" },
  annule: { bg: "#FEE2E2", text: "#DC2626" },
};

const statusLabels: Record<string, string> = {
  confirme: "Confirmé",
  en_attente: "En attente",
  termine: "Terminé",
  annule: "Annulé",
};

export default function AppointmentsScreen() {
  const { user } = useAuth();
  const navigation = useNavigation<any>();
  const [tab, setTab] = useState<"upcoming" | "past">("upcoming");
  const [appointments, setAppointments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const loadAppointments = async () => {
    try {
      setLoading(true);
      const data = await ApiService.getAppointments();
      setAppointments(data);
    } catch (error) {
      console.error("Error loading appointments:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user) return;
    loadAppointments();
  }, [user]);

  const upcoming = appointments.filter(a => a.status === "confirme" || a.status === "en_attente");
  const past = appointments.filter(a => a.status === "termine" || a.status === "annule");
  const shown = tab === "upcoming" ? upcoming : past;

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Mes rendez-vous</Text>
        <View style={styles.tabs}>
          <TouchableOpacity style={[styles.tab, tab === "upcoming" && styles.tabActive]} onPress={() => setTab("upcoming")}>
            <Text style={[styles.tabText, tab === "upcoming" && styles.tabTextActive]}>À venir</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.tab, tab === "past" && styles.tabActive]} onPress={() => setTab("past")}>
            <Text style={[styles.tabText, tab === "past" && styles.tabTextActive]}>Passés</Text>
          </TouchableOpacity>
        </View>
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#E11D48" />
        </View>
      ) : shown.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>Aucun rendez-vous</Text>
        </View>
      ) : (
        <ScrollView style={styles.list}>
          {shown.map((apt) => (
            <View key={apt.id} style={styles.card}>
              <View style={styles.cardHeader}>
                {apt.doctor_photo ? (
                  <Image source={{ uri: apt.doctor_photo }} style={styles.avatar} />
                ) : (
                  <View style={styles.avatarPlaceholder}>
                    <Text style={styles.avatarText}>{apt.doctor_name?.charAt(0) || "?"}</Text>
                  </View>
                )}
                <View style={styles.info}>
                  <Text style={styles.doctorName}>{apt.doctor_name || "Médecin"}</Text>
                  <Text style={styles.speciality}>{apt.doctor_speciality || ""}</Text>
                </View>
                <View style={[styles.statusBadge, { backgroundColor: statusColors[apt.status]?.bg || "#eee" }]}>
                  <Text style={[styles.statusText, { color: statusColors[apt.status]?.text || "#666" }]}>
                    {statusLabels[apt.status] || apt.status}
                  </Text>
                </View>
              </View>
              {apt.reason && (
                <View style={styles.reasonRow}>
                  <Text style={styles.reasonLabel}>Motif: </Text>
                  <Text style={styles.reasonText}>{apt.reason}</Text>
                </View>
              )}
              <View style={styles.detailsRow}>
                <View style={styles.detailItem}>
                  <Ionicons name="calendar-outline" size={14} color="#666" />
                  <Text style={styles.detail}>{formatDate(apt.date)}</Text>
                </View>
                <View style={styles.detailItem}>
                  <Ionicons name="time-outline" size={14} color="#666" />
                  <Text style={styles.detail}>{apt.time}</Text>
                </View>
                {apt.location && (
                  <View style={styles.detailItem}>
                    <Ionicons name="location-outline" size={14} color="#666" />
                    <Text style={styles.detail}>{apt.location}</Text>
                  </View>
                )}
              </View>
              {(apt.status === "confirme" || apt.status === "en_attente") && (
                <View style={styles.actions}>
                  <TouchableOpacity 
                    style={styles.actionButton}
                    onPress={() => navigation.navigate("Messages", { doctorId: apt.doctor_id, doctorName: apt.doctor_name })}
                  >
                    <Ionicons name="chatbubble-outline" size={16} color="#333" />
                    <Text style={styles.actionButtonText}>Contacter</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.actionButton, styles.cancelButton]}>
                    <Ionicons name="close-circle-outline" size={16} color="#DC2626" />
                    <Text style={[styles.actionButtonText, styles.cancelText]}>Annuler</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f8f9fa" },
  header: { padding: 20, paddingTop: 50, backgroundColor: "#fff" },
  title: { fontSize: 24, fontWeight: "bold", marginBottom: 16, color: "#1a1a1a" },
  tabs: { flexDirection: "row", gap: 8 },
  tab: { flex: 1, padding: 12, borderRadius: 12, backgroundColor: "#f5f5f5", alignItems: "center" },
  tabActive: { backgroundColor: "#E11D48" },
  tabText: { fontSize: 14, color: "#666" },
  tabTextActive: { color: "#fff", fontWeight: "600" },
  loadingContainer: { flex: 1, justifyContent: "center", alignItems: "center" },
  emptyContainer: { flex: 1, justifyContent: "center", alignItems: "center", paddingTop: 50 },
  emptyText: { fontSize: 16, color: "#666" },
  list: { padding: 16 },
  card: { backgroundColor: "#fff", padding: 16, borderRadius: 16, marginBottom: 12 },
  cardHeader: { flexDirection: "row", alignItems: "center" },
  avatar: { width: 50, height: 50, borderRadius: 25 },
  avatarPlaceholder: { width: 50, height: 50, borderRadius: 25, backgroundColor: "#E11D48", justifyContent: "center", alignItems: "center" },
  avatarText: { color: "#fff", fontSize: 20, fontWeight: "bold" },
  info: { flex: 1, marginLeft: 12 },
  doctorName: { fontSize: 16, fontWeight: "600", color: "#1a1a1a" },
  speciality: { fontSize: 14, color: "#E11D48" },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  statusText: { fontSize: 12, fontWeight: "500" },
  reasonRow: { flexDirection: "row", marginTop: 12, padding: 8, backgroundColor: "#f5f5f5", borderRadius: 8 },
  reasonLabel: { fontSize: 12, color: "#666" },
  reasonText: { fontSize: 12, color: "#333", fontWeight: "500" },
  detailsRow: { flexDirection: "row", marginTop: 12, gap: 16 },
  detailItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  detail: { fontSize: 12, color: "#666" },
  actions: { flexDirection: "row", marginTop: 16, gap: 12 },
  actionButton: { flex: 1, padding: 10, borderRadius: 8, borderWidth: 1, borderColor: "#ddd", alignItems: "center", flexDirection: "row", justifyContent: "center", gap: 6 },
  cancelButton: { borderColor: "#FEE2E2" },
  actionButtonText: { fontSize: 14, color: "#333" },
  cancelText: { color: "#DC2626" },
});