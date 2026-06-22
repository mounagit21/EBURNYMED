import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Image, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../contexts/AuthContext";
import { useNavigation } from "@react-navigation/native";
import ApiService from "../services/api";

interface HealthData {
  weight?: string;
  blood_pressure?: string;
  blood_sugar?: string;
  last_updated?: string;
}

interface Consultation {
  id: number;
  date: string;
  time: string;
  status: string;
  reason?: string;
  doctor_name: string;
  doctor_speciality?: string;
  prescriptions?: { id: number; created_at: string; status: string }[];
}

interface Prescription {
  id: number;
  uniqueId: string;
  patientName: string;
  doctor_name: string;
  doctor_speciality?: string;
  date: string;
  medicaments: any;
  status: string;
  qrCode?: string;
}

interface RouteParams {
  patientId: number;
  patientName: string;
  patientPhoto?: string;
  patientAge?: number;
  patientSex?: string;
  fromPrescription?: boolean;
}

export default function PatientHealthRecordScreen({ route }: any) {
  const navigation = useNavigation<any>();
  const { patientId, patientName, patientPhoto, patientAge, patientSex, fromPrescription } = route.params as RouteParams;
  const { user } = useAuth();
  const [healthData, setHealthData] = useState<HealthData | null>(null);
  const [consultations, setConsultations] = useState<Consultation[]>([]);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, [patientId]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [healthRes, consultationsRes, prescriptionsRes] = await Promise.all([
        ApiService.getPatientHealthRecord(patientId),
        ApiService.getPatientConsultations(patientId),
        ApiService.getPatientPrescriptions(patientId),
      ]);

      // healthRes is an array of health records; get latest
      if (Array.isArray(healthRes) && healthRes.length > 0) {
        const latest = healthRes[0];
        setHealthData({
          weight: latest.weight,
          blood_pressure: latest.bloodPressure || latest.blood_pressure,
          blood_sugar: latest.bloodSugar || latest.blood_sugar,
          last_updated: latest.recordedAt || latest.recorded_at,
        });
      } else if (healthRes && !Array.isArray(healthRes)) {
        setHealthData(healthRes);
      } else {
        setHealthData(null);
      }

      setConsultations(consultationsRes || []);
      setPrescriptions(prescriptionsRes || []);
    } catch (error) {
      console.error("Error loading patient data:", error);
    } finally {
      setLoading(false);
    }
  };

  const recordData = [
    { type: "Poids", value: healthData?.weight || "--", icon: "fitness-outline" as const, color: "#D1FAE5" },
    { type: "Tension", value: healthData?.blood_pressure || "--", icon: "heart-outline" as const, color: "#FCE7F3" },
    { type: "Glycémie", value: healthData?.blood_sugar || "--", icon: "water-outline" as const, color: "#DBEAFE" },
  ];

  const getStatusColor = (status: string) => {
    switch (status) {
      case "termine": return "#10B981";
      case "confirme": return "#3B82F6";
      case "en_attente": return "#F59E0B";
      case "annule": return "#DC2626";
      default: return "#666";
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "termine": return "Terminée";
      case "confirme": return "Confirmé";
      case "en_attente": return "En attente";
      case "annule": return "Annulé";
      default: return status;
    }
  };

  const getPrescriptionStatusColor = (status: string) => {
    switch (status) {
      case "Valide": return "#10B981";
      case "Expirée": return "#F59E0B";
      case "Révoquée": return "#DC2626";
      default: return "#666";
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("fr-FR", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  const handleNavigateToPrescriptionForm = () => {
    navigation.navigate("PrescriptionForm", {
      patientId,
      patientName,
      patientAge,
      patientSex,
      patientPhoto,
    });
  };

  const handleViewPrescription = (prescription: Prescription) => {
    navigation.navigate("PrescriptionView", { prescriptionId: prescription.id });
  };

  const handleDownloadPrescription = async (prescription: Prescription) => {
    try {
      const fullPrescription = await ApiService.getPrescription(prescription.id);
      navigation.navigate("PrescriptionView", { prescriptionId: prescription.id });
    } catch (error) {
      Alert.alert("Erreur", "Impossible de charger l'ordonnance");
    }
  };

  const renderConsultationTimeline = () => {
    if (consultations.length === 0) {
      return (
        <View style={styles.emptySection}>
          <Ionicons name="time-outline" size={32} color="#ccc" />
          <Text style={styles.emptyText}>Aucune consultation enregistrée</Text>
        </View>
      );
    }

    return consultations.map((c, index) => (
      <View key={c.id} style={styles.timelineItem}>
        <View style={styles.timelineLine}>
          <View style={[styles.timelineDot, { backgroundColor: getStatusColor(c.status) }]} />
          {index < consultations.length - 1 && <View style={styles.timelineConnector} />}
        </View>
        <View style={styles.timelineContent}>
          <View style={styles.timelineHeader}>
            <Text style={styles.timelineDate}>{formatDate(c.date)} à {c.time}</Text>
            <View style={[styles.statusBadgeSmall, { backgroundColor: getStatusColor(c.status) + "20" }]}>
              <Text style={[styles.statusBadgeText, { color: getStatusColor(c.status) }]}>{getStatusLabel(c.status)}</Text>
            </View>
          </View>
          <Text style={styles.timelineDoctor}>{c.doctor_name}</Text>
          {c.reason && (
            <View style={styles.timelineDetail}>
              <Text style={styles.detailLabel}>Motif:</Text>
              <Text style={styles.detailValue}>{c.reason}</Text>
            </View>
          )}
          {c.prescriptions && c.prescriptions.length > 0 && (
            <View style={styles.timelinePrescriptions}>
              <Ionicons name="document-text" size={14} color="#E11D48" />
              <Text style={styles.prescriptionLinkText}>{c.prescriptions.length} ordonnance(s)</Text>
            </View>
          )}
        </View>
      </View>
    ));
  };

  const renderPrescriptions = () => {
    if (prescriptions.length === 0) {
      return (
        <View style={styles.emptySection}>
          <Ionicons name="document-text-outline" size={32} color="#ccc" />
          <Text style={styles.emptyText}>Aucune ordonnance délivrée</Text>
        </View>
      );
    }

    return prescriptions.map((p) => {
      const meds = Array.isArray(p.medicaments) ? p.medicaments : [];
      const medSummary = meds.slice(0, 2).map((m: any) => m.nom).join(", ") + (meds.length > 2 ? ` +${meds.length - 2}` : "");

      return (
        <View key={p.id} style={styles.prescriptionCard}>
          <View style={styles.prescriptionHeader}>
            <View style={styles.prescriptionDateRow}>
              <Ionicons name="calendar-outline" size={14} color="#666" />
              <Text style={styles.prescriptionDate}>{formatDate(p.date)}</Text>
            </View>
            <View style={[styles.statusBadgeSmall, { backgroundColor: getPrescriptionStatusColor(p.status) + "20" }]}>
              <Text style={[styles.statusBadgeText, { color: getPrescriptionStatusColor(p.status) }]}>{p.status}</Text>
            </View>
          </View>
          <Text style={styles.prescriptionDoctor}>{p.doctor_name}</Text>
          {medSummary ? (
            <Text style={styles.prescriptionMeds}>{medSummary}</Text>
          ) : null}
          <View style={styles.prescriptionActions}>
            <TouchableOpacity
              style={styles.prescriptionActionButton}
              onPress={() => handleViewPrescription(p)}
            >
              <Ionicons name="eye-outline" size={16} color="#E11D48" />
              <Text style={styles.prescriptionActionText}>Voir</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.prescriptionActionButton}
              onPress={() => handleDownloadPrescription(p)}
            >
              <Ionicons name="download-outline" size={16} color="#E11D48" />
              <Text style={styles.prescriptionActionText}>PDF</Text>
            </TouchableOpacity>
          </View>
        </View>
      );
    });
  };

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#1a1a1a" />
          </TouchableOpacity>
          <Text style={styles.title}>Carnet de santé</Text>
          <View style={{ width: 24 }} />
        </View>

        <View style={styles.patientInfo}>
          {patientPhoto ? (
            <Image source={{ uri: patientPhoto }} style={styles.patientAvatar} />
          ) : (
            <View style={styles.patientAvatarPlaceholder}>
              <Text style={styles.patientAvatarText}>{patientName?.charAt(0) || "?"}</Text>
            </View>
          )}
          <Text style={styles.patientName}>{patientName}</Text>
          {(patientAge || patientSex) && (
            <View style={styles.patientMetaRow}>
              {patientSex && (
                <View style={styles.metaBadge}>
                  <Ionicons
                    name={patientSex.toLowerCase() === "homme" ? "man-outline" : "woman-outline"}
                    size={14}
                    color={patientSex.toLowerCase() === "homme" ? "#3B82F6" : "#EC4899"}
                  />
                  <Text style={styles.metaBadgeText}>{patientSex}</Text>
                </View>
              )}
              {patientAge !== undefined && (
                <View style={styles.metaBadge}>
                  <Ionicons name="calendar-outline" size={14} color="#666" />
                  <Text style={styles.metaBadgeText}>{patientAge} ans</Text>
                </View>
              )}
            </View>
          )}
        </View>

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#E11D48" />
          </View>
        ) : (
          <>
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Mesures médicales</Text>
              {healthData ? (
                <>
                  <View style={styles.cardsRow}>
                    {recordData.map((r, i) => (
                      <View key={i} style={[styles.healthCard, { backgroundColor: r.color }]}>
                        <Ionicons name={r.icon} size={22} color="#E11D48" style={styles.cardIcon} />
                        <Text style={styles.healthValue}>{r.value}</Text>
                        <Text style={styles.healthLabel}>{r.type}</Text>
                      </View>
                    ))}
                  </View>
                  {healthData?.last_updated && (
                    <Text style={styles.lastUpdate}>
                      Dernière mise à jour : {new Date(healthData.last_updated).toLocaleDateString("fr-FR")}
                    </Text>
                  )}
                </>
              ) : (
                <View style={styles.emptySection}>
                  <Ionicons name="fitness-outline" size={32} color="#ccc" />
                  <Text style={styles.emptyText}>Aucune donnée médicale</Text>
                  <Text style={styles.emptySubtext}>Le patient n'a pas encore renseigné ses mesures</Text>
                </View>
              )}
            </View>

            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Ionicons name="time-outline" size={20} color="#1a1a1a" />
                <Text style={styles.sectionTitle}>Historique des consultations</Text>
              </View>
              {renderConsultationTimeline()}
            </View>

            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Ionicons name="document-text-outline" size={20} color="#1a1a1a" />
                <Text style={styles.sectionTitle}>Historique des ordonnances</Text>
              </View>
              {renderPrescriptions()}
            </View>

            <View style={styles.bottomPadding} />
          </>
        )}
      </ScrollView>

      {!loading && (
        <View style={styles.bottomBar}>
          <TouchableOpacity style={styles.generateButton} onPress={handleNavigateToPrescriptionForm}>
            <Ionicons name="document-text" size={22} color="#fff" />
            <Text style={styles.generateButtonText}>Générer l'ordonnance</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f8f9fa" },
  scrollContent: { paddingBottom: 100 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 20, paddingTop: 50, backgroundColor: "#fff" },
  backButton: { padding: 4 },
  title: { fontSize: 20, fontWeight: "bold", color: "#1a1a1a" },
  patientInfo: { alignItems: "center", padding: 20, backgroundColor: "#fff", marginBottom: 8 },
  patientAvatar: { width: 80, height: 80, borderRadius: 40, marginBottom: 12 },
  patientAvatarPlaceholder: { width: 80, height: 80, borderRadius: 40, backgroundColor: "#E11D48", justifyContent: "center", alignItems: "center", marginBottom: 12 },
  patientAvatarText: { color: "#fff", fontSize: 32, fontWeight: "bold" },
  patientName: { fontSize: 20, fontWeight: "bold", color: "#1a1a1a" },
  patientMetaRow: { flexDirection: "row", gap: 8, marginTop: 8 },
  metaBadge: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: "#f5f5f5", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  metaBadgeText: { fontSize: 13, color: "#666" },
  section: { padding: 20, paddingBottom: 0 },
  sectionHeader: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 16 },
  sectionTitle: { fontSize: 18, fontWeight: "bold", color: "#1a1a1a" },
  cardsRow: { flexDirection: "row", gap: 12 },
  healthCard: { flex: 1, padding: 16, borderRadius: 16, alignItems: "center" },
  cardIcon: { marginBottom: 8 },
  healthValue: { fontSize: 18, fontWeight: "bold", color: "#1a1a1a" },
  healthLabel: { fontSize: 12, color: "#666", marginTop: 4 },
  lastUpdate: { fontSize: 12, color: "#999", marginTop: 12, textAlign: "center" },
  loadingContainer: { padding: 40, alignItems: "center" },
  emptySection: { backgroundColor: "#fff", padding: 24, borderRadius: 16, alignItems: "center" },
  emptyText: { fontSize: 15, color: "#999", marginTop: 8, textAlign: "center" },
  emptySubtext: { fontSize: 13, color: "#ccc", marginTop: 4, textAlign: "center" },

  // Timeline
  timelineItem: { flexDirection: "row", marginBottom: 8 },
  timelineLine: { width: 24, alignItems: "center" },
  timelineDot: { width: 12, height: 12, borderRadius: 6, marginTop: 4 },
  timelineConnector: { width: 2, flex: 1, backgroundColor: "#e5e5e5", marginTop: 4 },
  timelineContent: { flex: 1, backgroundColor: "#fff", padding: 14, borderRadius: 12, marginLeft: 8, marginBottom: 8 },
  timelineHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 6 },
  timelineDate: { fontSize: 13, fontWeight: "600", color: "#1a1a1a" },
  timelineDoctor: { fontSize: 14, color: "#E11D48", fontWeight: "500", marginBottom: 6 },
  timelineDetail: { marginBottom: 4 },
  detailLabel: { fontSize: 12, color: "#999" },
  detailValue: { fontSize: 13, color: "#1a1a1a", marginTop: 2 },
  timelinePrescriptions: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 6, paddingTop: 6, borderTopWidth: 1, borderTopColor: "#f0f0f0" },
  prescriptionLinkText: { fontSize: 12, color: "#E11D48", fontWeight: "500" },

  // Status badges
  statusBadgeSmall: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  statusBadgeText: { fontSize: 11, fontWeight: "600" },

  // Prescription cards
  prescriptionCard: { backgroundColor: "#fff", padding: 16, borderRadius: 16, marginBottom: 12 },
  prescriptionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 8 },
  prescriptionDateRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  prescriptionDate: { fontSize: 13, color: "#666" },
  prescriptionDoctor: { fontSize: 14, fontWeight: "600", color: "#1a1a1a", marginBottom: 4 },
  prescriptionMeds: { fontSize: 13, color: "#666", marginBottom: 12 },
  prescriptionActions: { flexDirection: "row", gap: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: "#f0f0f0" },
  prescriptionActionButton: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 8, backgroundColor: "#FEE2E2" },
  prescriptionActionText: { fontSize: 13, fontWeight: "600", color: "#E11D48" },

  // Bottom bar
  bottomBar: { position: "absolute", bottom: 0, left: 0, right: 0, padding: 20, paddingBottom: 30, backgroundColor: "#fff", borderTopWidth: 1, borderTopColor: "#eee" },
  generateButton: { backgroundColor: "#E11D48", padding: 18, borderRadius: 14, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10 },
  generateButtonText: { color: "#fff", fontSize: 16, fontWeight: "700" },
  bottomPadding: { height: 100 },
});
