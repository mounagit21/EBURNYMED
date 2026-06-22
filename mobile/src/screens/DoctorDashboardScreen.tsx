import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, ActivityIndicator, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useAuth } from "../contexts/AuthContext";
import { useNavigation } from "@react-navigation/native";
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
  weight?: string;
  blood_pressure?: string;
  blood_sugar?: string;
}

export default function DoctorDashboardScreen() {
  const { user, pendingLocation, clearPendingLocation, logout } = useAuth();
  const navigation = useNavigation<any>();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [confirmingId, setConfirmingId] = useState<number | null>(null);

  // Vérifier le statut du médecin au montage
  useEffect(() => {
    if (user?.role === "doctor" && user?.status === "approved") {
      loadAppointments();
    } else {
      setLoading(false);
    }
  }, [user]);

  // Redirection vers localisation si pendingLocation
  useEffect(() => {
    if (user?.role === "doctor" && pendingLocation) {
      clearPendingLocation();
      setTimeout(() => {
        navigation.navigate("DoctorLocation");
      }, 500);
    }
  }, [user, pendingLocation]);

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

  const handleConfirmAppointment = async (appointmentId: number) => {
    try {
      setConfirmingId(appointmentId);
      await ApiService.updateAppointmentStatus(appointmentId, "confirme");
      setAppointments(prev => prev.map(apt => 
        apt.id === appointmentId ? { ...apt, status: "confirme" } : apt
      ));
      Alert.alert("Succès", "Rendez-vous confirmé avec succès.");
    } catch (error) {
      console.error("Error confirming appointment:", error);
      Alert.alert("Erreur", "Impossible de confirmer le rendez-vous.");
    } finally {
      setConfirmingId(null);
    }
  };

  const handleRejectAppointment = async (appointmentId: number) => {
    Alert.alert(
      "Refuser le rendez-vous",
      "Êtes-vous sûr de vouloir refuser ce rendez-vous ?",
      [
        { text: "Annuler", style: "cancel" },
        {
          text: "Refuser",
          style: "destructive",
          onPress: async () => {
            try {
              setConfirmingId(appointmentId);
              await ApiService.updateAppointmentStatus(appointmentId, "annule");
              setAppointments(prev => prev.map(apt => 
                apt.id === appointmentId ? { ...apt, status: "annule" } : apt
              ));
              Alert.alert("Succès", "Rendez-vous refusé.");
            } catch (error) {
              console.error("Error rejecting appointment:", error);
              Alert.alert("Erreur", "Impossible de refuser le rendez-vous.");
            } finally {
              setConfirmingId(null);
            }
          },
        },
      ]
    );
  };

  const handleCompleteAppointment = async (appointmentId: number) => {
    try {
      setConfirmingId(appointmentId);
      await ApiService.updateAppointmentStatus(appointmentId, "termine");
      setAppointments(prev => prev.map(apt => 
        apt.id === appointmentId ? { ...apt, status: "termine" } : apt
      ));
      Alert.alert("Succès", "Consultation terminée.");
    } catch (error) {
      console.error("Error completing appointment:", error);
      Alert.alert("Erreur", "Impossible de terminer la consultation.");
    } finally {
      setConfirmingId(null);
    }
  };

  const handleCancelAppointment = async (appointmentId: number) => {
    Alert.alert(
      "Annuler le rendez-vous",
      "Êtes-vous sûr de vouloir annuler ce rendez-vous confirmé ?",
      [
        { text: "Non", style: "cancel" },
        {
          text: "Oui, annuler",
          style: "destructive",
          onPress: async () => {
            try {
              setConfirmingId(appointmentId);
              await ApiService.updateAppointmentStatus(appointmentId, "annule");
              setAppointments(prev => prev.map(apt => 
                apt.id === appointmentId ? { ...apt, status: "annule" } : apt
              ));
              Alert.alert("Succès", "Rendez-vous annulé.");
            } catch (error) {
              console.error("Error cancelling appointment:", error);
              Alert.alert("Erreur", "Impossible d'annuler le rendez-vous.");
            } finally {
              setConfirmingId(null);
            }
          },
        },
      ]
    );
  };

  const handleViewPatientHealth = (patientId: number, patientName: string | undefined, patientPhoto?: string) => {
    if (patientName) {
      navigation.navigate("PatientHealthRecord", { patientId, patientName, patientPhoto });
    }
  };

  const confirmedCount = appointments.filter(a => a.status === "confirme").length;
  const completedCount = appointments.filter(a => a.status === "termine").length;
  const pendingCount = appointments.filter(a => a.status === "en_attente").length;

  const sortByDate = (list: Appointment[]) =>
    [...list].sort((a, b) => new Date(a.date + " " + a.time).getTime() - new Date(b.date + " " + b.time).getTime());

  const pendingAppointments = sortByDate(appointments.filter(a => a.status === "en_attente")).slice(0, 10);
  const confirmedAppointments = sortByDate(appointments.filter(a => a.status === "confirme")).slice(0, 10);

  // Vérifier le statut pour décider de l'affichage
  const doctorStatus = user?.status || "incomplete";

  // Bloquer toutes les fonctionnalités si pas approved
  const isBlocked = doctorStatus !== "approved";

  return (
    <ScrollView style={styles.container}>
      {/* BANDEAU D'ALERTE SI INCOMPLETE */}
      {doctorStatus === "incomplete" && (
        <LinearGradient colors={["#fef3c7", "#fffbeb"]} style={styles.alertBanner}>
          <View style={styles.alertIconContainer}>
            <Ionicons name="warning" size={28} color="#D97706" />
          </View>
          <Text style={styles.alertTitle}>Action requise : Finalisez votre profil</Text>
          <Text style={styles.alertText}>
            Pour pouvoir recevoir des consultations et apparaître dans la recherche des patients, vous devez soumettre vos justificatifs professionnels.
          </Text>
          <TouchableOpacity
            style={styles.alertButton}
            onPress={() => navigation.navigate("DoctorVerification")}
          >
            <Ionicons name="shield-checkmark" size={18} color="#fff" />
            <Text style={styles.alertButtonText}>Vérifier mon compte</Text>
          </TouchableOpacity>
        </LinearGradient>
      )}

      {/* BANDEAU EN ATTENTE */}
      {doctorStatus === "pending" && (
        <LinearGradient colors={["#dbeafe", "#eff6ff"]} style={styles.waitingBanner}>
          <View style={styles.alertIconContainer}>
            <Ionicons name="time" size={28} color="#2563EB" />
          </View>
          <Text style={styles.waitingTitle}>Vérification en cours</Text>
          <Text style={styles.waitingText}>
            Vos documents ont été soumis. Votre compte est en cours de vérification. Cette opération peut prendre jusqu'à 48h.
          </Text>
        </LinearGradient>
      )}

      {/* BANDEAU REJETÉ */}
      {doctorStatus === "rejected" && (
        <LinearGradient colors={["#fee2e2", "#fef2f2"]} style={styles.rejectedBanner}>
          <View style={styles.alertIconContainer}>
            <Ionicons name="close-circle" size={28} color="#DC2626" />
          </View>
          <Text style={styles.rejectedTitle}>Vérification refusée</Text>
          {user?.rejectionReason && (
            <Text style={styles.rejectedReason}>Motif : {user.rejectionReason}</Text>
          )}
          <Text style={styles.rejectedText}>
            Vos documents n'ont pas été validés. Veuillez soumettre à nouveau vos justificatifs.
          </Text>
          <TouchableOpacity
            style={styles.alertButton}
            onPress={() => navigation.navigate("DoctorVerification")}
          >
            <Ionicons name="refresh" size={18} color="#fff" />
            <Text style={styles.alertButtonText}>Soumettre à nouveau</Text>
          </TouchableOpacity>
        </LinearGradient>
      )}

      {/* BANDEAU COMPTE GELÉ */}
      {user?.isFrozen && (
        <LinearGradient colors={["#e0f2fe", "#f0f9ff"]} style={styles.frozenBanner}>
          <View style={styles.alertIconContainer}>
            <Ionicons name="snow" size={28} color="#0284C7" />
          </View>
          <Text style={styles.frozenTitle}>Compte suspendu</Text>
          <Text style={styles.frozenText}>
            Votre compte a été suspendu. Contactez le support pour plus d'informations.
          </Text>
          <TouchableOpacity style={styles.logoutButton} onPress={logout}>
            <Text style={styles.logoutButtonText}>Déconnexion</Text>
          </TouchableOpacity>
        </LinearGradient>
      )}

      {/* Si le compte est bloqué (incomplete, pending, rejected, frozen), on cache le contenu normal */}
      {isBlocked && !user?.isFrozen && (
        <View style={styles.blockedInfo}>
          <Ionicons name="lock-closed" size={24} color="#94a3b8" />
          <Text style={styles.blockedText}>
            {doctorStatus === "pending"
              ? "Fonctionnalités bloquées en attendant la vérification de votre compte."
              : "Veuillez finaliser votre profil pour accéder aux fonctionnalités."}
          </Text>
        </View>
      )}

      {/* Contenu normal : uniquement si approuvé */}
      {!isBlocked && (
        <>
          <View style={styles.header}>
            <View>
              <Text style={styles.greeting}>Bonjour Dr.,</Text>
              <Text style={styles.name}>{user?.name?.replace("Dr. ", "") || user?.name}</Text>
            </View>
            <View style={styles.headerRight}>
              <TouchableOpacity 
                style={styles.prescriptionHeaderButton}
                onPress={() => navigation.navigate("PatientList")}
              >
                <Ionicons name="document-text" size={18} color="#fff" />
                <Text style={styles.prescriptionHeaderText}>Ordonnances</Text>
              </TouchableOpacity>
              {user?.photo_url ? (
                <Image source={{ uri: user.photo_url }} style={styles.avatar} />
              ) : (
                <View style={styles.avatarPlaceholder}>
                  <Text style={styles.avatarText}>{user?.name?.charAt(0) || "?"}</Text>
                </View>
              )}
            </View>
          </View>

      <View style={styles.statsContainer}>
        <View style={styles.statCard}>
          <View style={[styles.statIconContainer, { backgroundColor: "rgba(16, 185, 129, 0.15)" }]}>
            <Ionicons name="checkmark-circle" size={20} color="#10B981" />
          </View>
          <Text style={styles.statNumber}>{confirmedCount}</Text>
          <Text style={styles.statLabel}>Confirmés</Text>
        </View>
        <View style={styles.statCard}>
          <View style={[styles.statIconContainer, { backgroundColor: "rgba(34, 197, 94, 0.15)" }]}>
            <Ionicons name="medkit" size={20} color="#22C55E" />
          </View>
          <Text style={styles.statNumber}>{completedCount}</Text>
          <Text style={styles.statLabel}>Consultation</Text>
        </View>
        <View style={styles.statCard}>
          <View style={[styles.statIconContainer, { backgroundColor: "rgba(245, 158, 11, 0.15)" }]}>
            <Ionicons name="time" size={20} color="#F59E0B" />
          </View>
          <Text style={styles.statNumber}>{pendingCount}</Text>
          <Text style={styles.statLabel}>En attente</Text>
        </View>
      </View>

      <TouchableOpacity 
        style={styles.availabilityButton}
        onPress={() => navigation.navigate("Availability")}
      >
        <Ionicons name="calendar" size={22} color="#E11D48" />
        <Text style={styles.availabilityButtonText}>Mes disponibilités</Text>
      </TouchableOpacity>

      <TouchableOpacity 
        style={styles.availabilityButton}
        onPress={() => navigation.navigate("DoctorLocation")}
      >
        <Ionicons name="location" size={22} color="#10B981" />
        <Text style={[styles.availabilityButtonText, { color: "#10B981" }]}>Me localiser</Text>
      </TouchableOpacity>

      {/* Section En attente */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>En attente</Text>
          <Text style={styles.badgeCount}>{pendingCount}</Text>
        </View>
        
        {loading ? (
          <ActivityIndicator size="small" color="#E11D48" />
        ) : pendingAppointments.length === 0 ? (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIconContainer}>
              <Ionicons name="time-outline" size={32} color="#F59E0B" />
            </View>
            <Text style={styles.emptyMainText}>Aucune demande en attente</Text>
            <Text style={styles.emptySubText}>Les demandes de rendez-vous apparaîtront ici</Text>
          </View>
        ) : (
          <ScrollView style={styles.appointmentsList} showsVerticalScrollIndicator={false}>
            {pendingAppointments.map((appointment) => (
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
                    <Text style={styles.timeText}>{appointment.time?.substring(0, 5)}</Text>
                    <Text style={styles.dateText}>{new Date(appointment.date).toLocaleDateString("fr-FR")}</Text>
                  </View>
                </View>
                <View style={styles.actionButtons}>
                  <TouchableOpacity 
                    style={[styles.actionButton, styles.rejectButton]} 
                    onPress={() => handleRejectAppointment(appointment.id)}
                    disabled={confirmingId === appointment.id}
                  >
                    {confirmingId === appointment.id ? (
                      <ActivityIndicator size="small" color="#fff" />
                    ) : (
                      <>
                        <Ionicons name="close-circle" size={18} color="#fff" />
                        <Text style={styles.actionButtonText}>Refuser</Text>
                      </>
                    )}
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={[styles.actionButton, styles.confirmButton]} 
                    onPress={() => handleConfirmAppointment(appointment.id)}
                    disabled={confirmingId === appointment.id}
                  >
                    {confirmingId === appointment.id ? (
                      <ActivityIndicator size="small" color="#fff" />
                    ) : (
                      <>
                        <Ionicons name="checkmark-circle" size={18} color="#fff" />
                        <Text style={styles.actionButtonText}>Confirmer</Text>
                      </>
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </ScrollView>
        )}
      </View>

      {/* Section Confirmés */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Confirmés</Text>
          <Text style={styles.badgeCount}>{confirmedCount}</Text>
        </View>
        
        {loading ? (
          <ActivityIndicator size="small" color="#E11D48" />
        ) : confirmedAppointments.length === 0 ? (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIconContainer}>
              <Ionicons name="checkmark-circle-outline" size={32} color="#10B981" />
            </View>
            <Text style={styles.emptyMainText}>Aucun rendez-vous confirmé</Text>
            <Text style={styles.emptySubText}>Les rendez-vous confirmés apparaîtront ici</Text>
          </View>
        ) : (
          <ScrollView style={styles.appointmentsList} showsVerticalScrollIndicator={false}>
            {confirmedAppointments.map((appointment) => (
              <TouchableOpacity 
                key={appointment.id} 
                style={styles.appointmentCard}
                onPress={() => handleViewPatientHealth(appointment.patient_id, appointment.patient_name, appointment.patient_photo)}
              >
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
                    <Text style={styles.timeText}>{appointment.time?.substring(0, 5)}</Text>
                    <Text style={styles.dateText}>{new Date(appointment.date).toLocaleDateString("fr-FR")}</Text>
                  </View>
                </View>
                {(appointment.weight || appointment.blood_pressure || appointment.blood_sugar) && (
                  <View style={styles.healthInfo}>
                    {appointment.weight && (
                      <View style={styles.healthItem}>
                        <Text style={styles.healthLabel}>Poids</Text>
                        <Text style={styles.healthValue}>{appointment.weight}</Text>
                      </View>
                    )}
                    {appointment.blood_pressure && (
                      <View style={styles.healthItem}>
                        <Text style={styles.healthLabel}>Tension</Text>
                        <Text style={styles.healthValue}>{appointment.blood_pressure}</Text>
                      </View>
                    )}
                    {appointment.blood_sugar && (
                      <View style={styles.healthItem}>
                        <Text style={styles.healthLabel}>Glycémie</Text>
                        <Text style={styles.healthValue}>{appointment.blood_sugar}</Text>
                      </View>
                    )}
                  </View>
                )}
                <View style={styles.actionButtons}>
                  <TouchableOpacity 
                    style={[styles.actionButton, styles.completeButton]} 
                    onPress={() => handleCompleteAppointment(appointment.id)}
                    disabled={confirmingId === appointment.id}
                  >
                    {confirmingId === appointment.id ? (
                      <ActivityIndicator size="small" color="#fff" />
                    ) : (
                      <>
                        <Ionicons name="checkmark-done" size={18} color="#fff" />
                        <Text style={styles.actionButtonText}>Terminer</Text>
                      </>
                    )}
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={[styles.actionButton, styles.cancelButton]} 
                    onPress={() => handleCancelAppointment(appointment.id)}
                    disabled={confirmingId === appointment.id}
                  >
                    {confirmingId === appointment.id ? (
                      <ActivityIndicator size="small" color="#fff" />
                    ) : (
                      <>
                        <Ionicons name="close-circle" size={18} color="#fff" />
                        <Text style={styles.actionButtonText}>Annuler</Text>
                      </>
                    )}
                  </TouchableOpacity>
                </View>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}
      </View>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f8f9fa" },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 20, paddingTop: 50, backgroundColor: "#fff" },
  greeting: { fontSize: 14, color: "#666" },
  name: { fontSize: 22, fontWeight: "bold", color: "#1a1a1a" },
  headerRight: { flexDirection: "row", alignItems: "center", gap: 10 },
  prescriptionHeaderButton: { backgroundColor: "#E11D48", paddingHorizontal: 16, height: 40, borderRadius: 20, flexDirection: "row", alignItems: "center", gap: 6 },
  prescriptionHeaderText: { color: "#fff", fontSize: 13, fontWeight: "600" },
  avatar: { width: 50, height: 50, borderRadius: 25 },
  avatarPlaceholder: { width: 50, height: 50, borderRadius: 25, backgroundColor: "#10B981", justifyContent: "center", alignItems: "center" },
  avatarText: { color: "#fff", fontSize: 20, fontWeight: "bold" },
  
  statsContainer: { flexDirection: "row", padding: 20, gap: 8 },
  statCard: { flex: 1, backgroundColor: "#fff", padding: 16, borderRadius: 16, alignItems: "center", borderWidth: 1, borderColor: "#e5e5e5" },
  statIconContainer: { width: 40, height: 40, borderRadius: 20, justifyContent: "center", alignItems: "center", marginBottom: 8 },
  statNumber: { fontSize: 28, fontWeight: "bold", color: "#1a1a1a" },
  statLabel: { fontSize: 13, color: "#666", marginTop: 4, textAlign: "center" },
  
  availabilityButton: { backgroundColor: "#fff", marginHorizontal: 20, marginBottom: 20, padding: 16, borderRadius: 12, alignItems: "center", flexDirection: "row", justifyContent: "center", gap: 8, borderWidth: 1, borderColor: "#e5e5e5" },
  availabilityButtonText: { fontSize: 16, fontWeight: "600", color: "#1a1a1a" },
  actionButtonText: { fontSize: 14, fontWeight: "600", color: "#333" },
  
  section: { padding: 20, paddingTop: 0 },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 16 },
  sectionTitle: { fontSize: 18, fontWeight: "bold", color: "#1a1a1a" },
  seeAllText: { fontSize: 14, color: "#E11D48", fontWeight: "500" },
  badgeCount: { backgroundColor: "#E11D48", color: "#fff", fontSize: 12, fontWeight: "700", paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10, overflow: "hidden" },
  
  emptyCard: { backgroundColor: "#fff", padding: 32, borderRadius: 16, alignItems: "center" },
  emptyIconContainer: { width: 64, height: 64, borderRadius: 32, backgroundColor: "rgba(225, 29, 72, 0.1)", justifyContent: "center", alignItems: "center", marginBottom: 12 },
  emptyMainText: { fontSize: 16, fontWeight: "600", color: "#1a1a1a" },
  emptySubText: { fontSize: 14, color: "#666", marginTop: 4 },
  
  appointmentCard: { backgroundColor: "#fff", padding: 16, borderRadius: 16, marginBottom: 12 },
  appointmentHeader: { flexDirection: "row", alignItems: "center" },
  patientAvatar: { width: 50, height: 50, borderRadius: 25 },
  patientAvatarPlaceholder: { width: 50, height: 50, borderRadius: 25, backgroundColor: "#E11D48", justifyContent: "center", alignItems: "center" },
  patientAvatarText: { color: "#fff", fontSize: 20, fontWeight: "bold" },
  appointmentInfo: { flex: 1, marginLeft: 12 },
  patientName: { fontSize: 16, fontWeight: "600", color: "#1a1a1a" },
  appointmentReason: { fontSize: 14, color: "#666" },
  appointmentTime: { alignItems: "flex-end" },
  timeText: { fontSize: 16, fontWeight: "bold", color: "#1a1a1a" },
  dateText: { fontSize: 12, color: "#666", marginTop: 2 },
  
  healthInfo: { flexDirection: "row", marginTop: 16, paddingTop: 16, borderTopWidth: 1, borderTopColor: "#eee", gap: 12 },
  healthItem: { flex: 1, backgroundColor: "#f5f5f5", padding: 12, borderRadius: 12, alignItems: "center" },
  healthLabel: { fontSize: 12, color: "#666" },
  healthValue: { fontSize: 14, fontWeight: "600", color: "#1a1a1a", marginTop: 4 },
  
  appointmentsList: { maxHeight: 400 },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, marginTop: 4 },
  statusConfirmed: { backgroundColor: "#D1FAE5" },
  statusPending: { backgroundColor: "#FEF3C7" },
  statusCancelled: { backgroundColor: "#FEE2E2" },
  statusCompleted: { backgroundColor: "#DCFCE7" },
  statusConfirmedText: { fontSize: 10, color: "#059669", fontWeight: "600" },
  statusPendingText: { fontSize: 10, color: "#D97706", fontWeight: "600" },
  statusCancelledText: { fontSize: 10, color: "#DC2626", fontWeight: "600" },
  statusCompletedText: { fontSize: 10, color: "#16A34A", fontWeight: "600" },
  confirmButton: { backgroundColor: "#10B981", flex: 1, padding: 12, borderRadius: 10, alignItems: "center", flexDirection: "row", justifyContent: "center", gap: 6 },
  confirmButtonText: { color: "#fff", fontSize: 14, fontWeight: "600" },
  rejectButton: { backgroundColor: "#DC2626" },
  cancelButton: { backgroundColor: "#F59E0B", flex: 1, padding: 12, borderRadius: 10, alignItems: "center", flexDirection: "row", justifyContent: "center", gap: 6 },
  completeButton: { backgroundColor: "#22C55E", flex: 1, padding: 12, borderRadius: 10, alignItems: "center", flexDirection: "row", justifyContent: "center", gap: 6 },
  actionButtons: { flexDirection: "row", gap: 12, marginTop: 12 },
  actionButton: { flex: 1, padding: 12, borderRadius: 10, alignItems: "center", flexDirection: "row", justifyContent: "center", gap: 6 },
  actionButtonText: { color: "#fff", fontSize: 14, fontWeight: "600" },

  // Bandeaux de vérification
  alertBanner: { margin: 16, padding: 20, borderRadius: 16, alignItems: "center" },
  alertIconContainer: { marginBottom: 8 },
  alertTitle: { fontSize: 16, fontWeight: "700", color: "#92400E", textAlign: "center", marginBottom: 8 },
  alertText: { fontSize: 14, color: "#92400E", textAlign: "center", lineHeight: 20, marginBottom: 16 },
  alertButton: { backgroundColor: "#E11D48", paddingHorizontal: 24, paddingVertical: 14, borderRadius: 12, flexDirection: "row", alignItems: "center", gap: 8 },
  alertButtonText: { color: "#fff", fontSize: 15, fontWeight: "700" },

  waitingBanner: { margin: 16, padding: 20, borderRadius: 16, alignItems: "center" },
  waitingTitle: { fontSize: 16, fontWeight: "700", color: "#1E40AF", textAlign: "center", marginBottom: 8 },
  waitingText: { fontSize: 14, color: "#1E40AF", textAlign: "center", lineHeight: 20 },

  rejectedBanner: { margin: 16, padding: 20, borderRadius: 16, alignItems: "center" },
  rejectedTitle: { fontSize: 16, fontWeight: "700", color: "#991B1B", textAlign: "center", marginBottom: 8 },
  rejectedReason: { fontSize: 14, fontWeight: "600", color: "#DC2626", textAlign: "center", marginBottom: 8, backgroundColor: "#fff", padding: 8, borderRadius: 8, overflow: "hidden" },
  rejectedText: { fontSize: 14, color: "#991B1B", textAlign: "center", lineHeight: 20, marginBottom: 16 },

  frozenBanner: { margin: 16, padding: 20, borderRadius: 16, alignItems: "center" },
  frozenTitle: { fontSize: 16, fontWeight: "700", color: "#0369A1", textAlign: "center", marginBottom: 8 },
  frozenText: { fontSize: 14, color: "#0369A1", textAlign: "center", lineHeight: 20, marginBottom: 16 },

  logoutButton: { backgroundColor: "#E11D48", paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12 },
  logoutButtonText: { color: "#fff", fontSize: 15, fontWeight: "700" },

  blockedInfo: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, padding: 20 },
  blockedText: { fontSize: 14, color: "#94a3b8", textAlign: "center", flex: 1 },
});