import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Alert, Image } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import ApiService from "../services/api";

interface Prescription {
  id: number;
  uniqueId: string;
  patientName: string;
  doctor_name: string;
  doctor_speciality?: string;
  date: string;
  medicaments: Array<{ nom: string; dosage: string; posologie: string; duree: string }>;
  status: string;
  qrCode?: string;
}

export default function MyPrescriptionsScreen() {
  const navigation = useNavigation<any>();
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadPrescriptions();
  }, []);

  const loadPrescriptions = async () => {
    try {
      setLoading(true);
      const data = await ApiService.getMyPrescriptions();
      setPrescriptions(data || []);
    } catch (error) {
      console.error("Error loading prescriptions:", error);
      Alert.alert("Erreur", "Impossible de charger les ordonnances");
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("fr-FR", {
      day: "numeric", month: "long", year: "numeric",
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "Valide": return "#10B981";
      case "Expirée": return "#F59E0B";
      case "Révoquée": return "#DC2626";
      default: return "#666";
    }
  };

  const getStatusBg = (status: string) => {
    switch (status) {
      case "Valide": return "#D1FAE5";
      case "Expirée": return "#FEF3C7";
      case "Révoquée": return "#FEE2E2";
      default: return "#f5f5f5";
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#1a1a1a" />
        </TouchableOpacity>
        <Text style={styles.title}>Mes ordonnances</Text>
        <View style={{ width: 24 }} />
      </View>

      {loading ? (
        <View style={styles.centerContent}>
          <ActivityIndicator size="large" color="#E11D48" />
        </View>
      ) : prescriptions.length === 0 ? (
        <View style={styles.centerContent}>
          <View style={styles.emptyIcon}>
            <Ionicons name="document-text-outline" size={48} color="#ccc" />
          </View>
          <Text style={styles.emptyText}>Aucune ordonnance pour le moment</Text>
          <Text style={styles.emptySubtext}>Vos ordonnances apparaîtront ici</Text>
        </View>
      ) : (
        <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
          {prescriptions.map((p) => (
            <TouchableOpacity
              key={p.id}
              style={styles.card}
              onPress={() => navigation.navigate("PrescriptionView", { prescriptionId: p.id })}
            >
              <View style={styles.cardHeader}>
                <View style={styles.cardHeaderLeft}>
                  <Text style={styles.cardDate}>{formatDate(p.date)}</Text>
                  <Text style={styles.cardDoctor}>Dr. {p.doctor_name}</Text>
                </View>
                <View style={[styles.statusBadge, { backgroundColor: getStatusBg(p.status) }]}>
                  <Text style={[styles.statusText, { color: getStatusColor(p.status) }]}>{p.status}</Text>
                </View>
              </View>

              <Text style={styles.medSummary} numberOfLines={1}>
                {p.medicaments?.map((m) => m.nom).join(", ") || "Aucun médicament"}
              </Text>

              <View style={styles.cardFooter}>
                {p.qrCode ? (
                  <Image
                    source={{ uri: `https://api.qrserver.com/v1/create-qr-code/?size=60x60&data=${encodeURIComponent(p.qrCode)}` }}
                    style={styles.qrImage}
                  />
                ) : (
                  <View style={styles.qrPlaceholder}>
                    <Ionicons name="qr-code" size={30} color="#ccc" />
                  </View>
                )}
                <View style={styles.cardActions}>
                  <TouchableOpacity
                    style={styles.actionBtn}
                    onPress={() => navigation.navigate("PrescriptionView", { prescriptionId: p.id })}
                  >
                    <Ionicons name="eye-outline" size={18} color="#E11D48" />
                    <Text style={styles.actionBtnText}>Voir</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.actionBtn}
                    onPress={() => navigation.navigate("PrescriptionView", { prescriptionId: p.id })}
                  >
                    <Ionicons name="download-outline" size={18} color="#10B981" />
                    <Text style={[styles.actionBtnText, { color: "#10B981" }]}>PDF</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.actionBtn}
                    onPress={() => navigation.navigate("PrescriptionView", { prescriptionId: p.id })}
                  >
                    <Ionicons name="share-social-outline" size={18} color="#3B82F6" />
                    <Text style={[styles.actionBtnText, { color: "#3B82F6" }]}>Partager</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f8f9fa" },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 20, paddingTop: 50, backgroundColor: "#fff" },
  backButton: { padding: 4 },
  title: { fontSize: 20, fontWeight: "bold", color: "#1a1a1a" },
  centerContent: { flex: 1, justifyContent: "center", alignItems: "center", padding: 40 },
  emptyIcon: { width: 80, height: 80, borderRadius: 40, backgroundColor: "#f5f5f5", justifyContent: "center", alignItems: "center", marginBottom: 16 },
  emptyText: { fontSize: 16, fontWeight: "600", color: "#1a1a1a", marginBottom: 8 },
  emptySubtext: { fontSize: 14, color: "#999", textAlign: "center" },
  list: { padding: 20 },
  card: { backgroundColor: "#fff", padding: 16, borderRadius: 16, marginBottom: 12 },
  cardHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  cardHeaderLeft: { flex: 1, marginRight: 12 },
  cardDate: { fontSize: 14, fontWeight: "600", color: "#1a1a1a" },
  cardDoctor: { fontSize: 13, color: "#666", marginTop: 2 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  statusText: { fontSize: 11, fontWeight: "700" },
  medSummary: { fontSize: 13, color: "#666", marginTop: 10, marginBottom: 12 },
  cardFooter: { flexDirection: "row", alignItems: "center", gap: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: "#f0f0f0" },
  qrImage: { width: 60, height: 60, borderRadius: 8 },
  qrPlaceholder: { width: 60, height: 60, borderRadius: 8, backgroundColor: "#f5f5f5", justifyContent: "center", alignItems: "center" },
  cardActions: { flex: 1, flexDirection: "row", justifyContent: "space-around" },
  actionBtn: { alignItems: "center", gap: 2 },
  actionBtnText: { fontSize: 11, fontWeight: "600", color: "#E11D48" },
});
