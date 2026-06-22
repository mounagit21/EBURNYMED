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

export default function DoctorAgendaScreen() {
  const { user } = useAuth();
  const navigation = useNavigation<any>();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<"en_attente" | "confirme" | "termine">("en_attente");

  useEffect(() => {
    if (!user) return;
    loadAppointments();
  }, [user]);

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

  const handleConfirm = async (id: number) => {
    try {
      setUpdatingId(id);
      await ApiService.updateAppointmentStatus(id, "confirme");
      setAppointments(prev => prev.map(a => a.id === id ? { ...a, status: "confirme" } : a));
      Alert.alert("Succès", "Rendez-vous confirmé.");
    } catch (error) {
      Alert.alert("Erreur", "Impossible de confirmer.");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleComplete = async (id: number) => {
    try {
      setUpdatingId(id);
      await ApiService.updateAppointmentStatus(id, "termine");
      setAppointments(prev => prev.map(a => a.id === id ? { ...a, status: "termine" } : a));
      Alert.alert("Succès", "Consultation terminée.");
    } catch (error) {
      Alert.alert("Erreur", "Impossible de terminer.");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleCancel = async (id: number) => {
    Alert.alert("Annuler", "Voulez-vous annuler ce rendez-vous ?", [
      { text: "Non", style: "cancel" },
      {
        text: "Oui",
        style: "destructive",
        onPress: async () => {
          try {
            setUpdatingId(id);
            await ApiService.updateAppointmentStatus(id, "annule");
            setAppointments(prev => prev.filter(a => a.id !== id));
            Alert.alert("Succès", "Rendez-vous annulé.");
          } catch (error) {
            Alert.alert("Erreur", "Impossible d'annuler.");
          } finally {
            setUpdatingId(null);
          }
        },
      },
    ]);
  };

  const filteredAppointments = appointments.filter(a => a.status === activeTab && a.status !== "annule");

  const tabs = [
    { key: "en_attente", label: "En attente", count: appointments.filter(a => a.status === "en_attente").length },
    { key: "confirme", label: "Confirmé", count: appointments.filter(a => a.status === "confirme").length },
    { key: "termine", label: "Terminé", count: appointments.filter(a => a.status === "termine").length },
  ] as const;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Agenda</Text>
        <TouchableOpacity 
          style={styles.historyButton}
          onPress={() => navigation.navigate("AgendaHistory")}
        >
          <Ionicons name="time-outline" size={20} color="#E11D48" />
          <Text style={styles.historyButtonText}>Historique</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.tabsContainer}>
        {tabs.map(tab => (
          <TouchableOpacity
            key={tab.key}
            style={[styles.tab, activeTab === tab.key && styles.tabActive]}
            onPress={() => setActiveTab(tab.key as any)}
          >
            <Text style={[styles.tabText, activeTab === tab.key && styles.tabTextActive]}>
              {tab.label}
            </Text>
            <View style={[styles.tabBadge, activeTab === tab.key && styles.tabBadgeActive]}>
              <Text style={[styles.tabBadgeText, activeTab === tab.key && styles.tabBadgeTextActive]}>
                {tab.count}
              </Text>
            </View>
          </TouchableOpacity>
        ))}
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#E11D48" />
        </View>
      ) : filteredAppointments.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="calendar-outline" size={48} color="#ccc" />
          <Text style={styles.emptyText}>Aucun rendez-vous</Text>
        </View>
      ) : (
        <ScrollView style={styles.list}>
          {filteredAppointments.map(apt => (
            <View key={apt.id} style={styles.appointmentCard}>
              <View style={styles.appointmentHeader}>
                {apt.patient_photo ? (
                  <Image source={{ uri: apt.patient_photo }} style={styles.patientAvatar} />
                ) : (
                  <View style={styles.patientAvatarPlaceholder}>
                    <Text style={styles.patientAvatarText}>{apt.patient_name?.charAt(0) || "?"}</Text>
                  </View>
                )}
                <View style={styles.appointmentInfo}>
                  <Text style={styles.patientName}>{apt.patient_name || "Patient"}</Text>
                  <Text style={styles.appointmentReason}>{apt.reason || "Consultation"}</Text>
                  <Text style={styles.appointmentDate}>
                    {new Date(apt.date).toLocaleDateString("fr-FR")} à {apt.time?.substring(0, 5)}
                  </Text>
                </View>
              </View>
              
              {apt.status === "en_attente" && (
                <View style={styles.actionsRow}>
                  <TouchableOpacity 
                    style={[styles.actionButton, styles.rejectButton]}
                    onPress={() => handleCancel(apt.id)}
                    disabled={updatingId === apt.id}
                  >
                    <Ionicons name="close" size={18} color="#fff" />
                    <Text style={styles.actionButtonText}>Refuser</Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={[styles.actionButton, styles.confirmButton]}
                    onPress={() => handleConfirm(apt.id)}
                    disabled={updatingId === apt.id}
                  >
                    <Ionicons name="checkmark" size={18} color="#fff" />
                    <Text style={styles.actionButtonText}>Confirmer</Text>
                  </TouchableOpacity>
                </View>
              )}
              
              {apt.status === "confirme" && (
                <View style={styles.actionsRow}>
                  <TouchableOpacity 
                    style={[styles.actionButton, styles.cancelButton]}
                    onPress={() => handleCancel(apt.id)}
                    disabled={updatingId === apt.id}
                  >
                    <Ionicons name="close" size={18} color="#fff" />
                    <Text style={styles.actionButtonText}>Annuler</Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={[styles.actionButton, styles.completeButton]}
                    onPress={() => handleComplete(apt.id)}
                    disabled={updatingId === apt.id}
                  >
                    <Ionicons name="checkmark-done" size={18} color="#fff" />
                    <Text style={styles.actionButtonText}>Terminer</Text>
                  </TouchableOpacity>
                </View>
              )}
              
              {apt.status === "termine" && (
                <View style={styles.statusBadge}>
                  <Ionicons name="checkmark-done" size={14} color="#16A34A" />
                  <Text style={styles.statusBadgeText}>Terminé</Text>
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
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 20, paddingTop: 50, backgroundColor: "#fff" },
  title: { fontSize: 24, fontWeight: "bold", color: "#1a1a1a" },
  historyButton: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: "#FEE2E2", borderRadius: 20 },
  historyButtonText: { fontSize: 14, color: "#E11D48", fontWeight: "500" },
  tabsContainer: { flexDirection: "row", backgroundColor: "#fff", paddingHorizontal: 20, paddingBottom: 16, gap: 8 },
  tab: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 10, borderRadius: 10, backgroundColor: "#f5f5f5" },
  tabActive: { backgroundColor: "#E11D48" },
  tabText: { fontSize: 13, color: "#666", fontWeight: "500" },
  tabTextActive: { color: "#fff" },
  tabBadge: { backgroundColor: "#fff", paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 },
  tabBadgeActive: { backgroundColor: "rgba(255,255,255,0.3)" },
  tabBadgeText: { fontSize: 12, color: "#666", fontWeight: "600" },
  tabBadgeTextActive: { color: "#fff" },
  loadingContainer: { flex: 1, justifyContent: "center", alignItems: "center" },
  emptyContainer: { flex: 1, justifyContent: "center", alignItems: "center", paddingTop: 50 },
  emptyText: { fontSize: 16, color: "#999", marginTop: 12 },
  list: { padding: 20 },
  appointmentCard: { backgroundColor: "#fff", padding: 16, borderRadius: 16, marginBottom: 12, borderWidth: 1, borderColor: "#e5e5e5" },
  appointmentHeader: { flexDirection: "row", alignItems: "center" },
  patientAvatar: { width: 50, height: 50, borderRadius: 25 },
  patientAvatarPlaceholder: { width: 50, height: 50, borderRadius: 25, backgroundColor: "#E11D48", justifyContent: "center", alignItems: "center" },
  patientAvatarText: { color: "#fff", fontSize: 20, fontWeight: "bold" },
  appointmentInfo: { flex: 1, marginLeft: 12 },
  patientName: { fontSize: 16, fontWeight: "600", color: "#1a1a1a" },
  appointmentReason: { fontSize: 14, color: "#666" },
  appointmentDate: { fontSize: 12, color: "#999", marginTop: 4 },
  actionsRow: { flexDirection: "row", gap: 12, marginTop: 12 },
  actionButton: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, padding: 12, borderRadius: 10 },
  actionButtonText: { fontSize: 14, fontWeight: "600", color: "#fff" },
  confirmButton: { backgroundColor: "#10B981" },
  rejectButton: { backgroundColor: "#DC2626" },
  cancelButton: { backgroundColor: "#F59E0B" },
  completeButton: { backgroundColor: "#22C55E" },
  statusBadge: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: "#DCFCE7", paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, alignSelf: "flex-start", marginTop: 12 },
  statusBadgeText: { fontSize: 12, color: "#16A34A", fontWeight: "600" },
});