import React, { useState } from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert, ActivityIndicator, KeyboardAvoidingView, Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import ApiService from "../services/api";

interface Medicament {
  nom: string;
  dosage: string;
  posologie: string;
  duree: string;
}

interface RouteParams {
  patientId: number;
  patientName: string;
  patientAge?: number;
  patientSex?: string;
  patientPhoto?: string;
}

export default function PrescriptionFormScreen({ route }: any) {
  const navigation = useNavigation<any>();
  const { patientId, patientName, patientAge, patientSex } = route.params as RouteParams;

  const today = new Date().toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const [medicaments, setMedicaments] = useState<Medicament[]>([
    { nom: "", dosage: "", posologie: "", duree: "" },
  ]);
  const [recommendations, setRecommendations] = useState("");
  const [observations, setObservations] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const addMedicament = () => {
    setMedicaments([...medicaments, { nom: "", dosage: "", posologie: "", duree: "" }]);
  };

  const removeMedicament = (index: number) => {
    if (medicaments.length <= 1) return;
    setMedicaments(medicaments.filter((_, i) => i !== index));
  };

  const updateMedicament = (index: number, field: keyof Medicament, value: string) => {
    const updated = [...medicaments];
    updated[index] = { ...updated[index], [field]: value };
    setMedicaments(updated);
  };

  const validateForm = (): boolean => {
    if (medicaments.length === 0) {
      Alert.alert("Erreur", "Ajoutez au moins un médicament");
      return false;
    }

    for (let i = 0; i < medicaments.length; i++) {
      const m = medicaments[i];
      if (!m.nom.trim()) {
        Alert.alert("Erreur", `Le médicament #${i + 1} n'a pas de nom`);
        return false;
      }
      if (!m.dosage.trim()) {
        Alert.alert("Erreur", `Le médicament #${i + 1} n'a pas de dosage`);
        return false;
      }
      if (!m.posologie.trim()) {
        Alert.alert("Erreur", `Le médicament #${i + 1} n'a pas de posologie`);
        return false;
      }
      if (!m.duree.trim()) {
        Alert.alert("Erreur", `Le médicament #${i + 1} n'a pas de durée`);
        return false;
      }
    }

    return true;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    setSubmitting(true);
    try {
      const result = await ApiService.createPrescription({
        patientId,
        patientName,
        patientAge,
        patientSex,
        medicaments: medicaments.map((m) => ({
          nom: m.nom.trim(),
          dosage: m.dosage.trim(),
          posologie: m.posologie.trim(),
          duree: m.duree.trim(),
        })),
        recommendations: recommendations.trim() || undefined,
        observations: observations.trim() || undefined,
      });

      navigation.replace("PrescriptionView", { prescriptionId: result.id });
    } catch (error: any) {
      console.error("Error creating prescription:", error);
      Alert.alert("Erreur", error?.response?.data?.error || "Impossible de créer l'ordonnance");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#1a1a1a" />
        </TouchableOpacity>
        <Text style={styles.title}>Nouvelle ordonnance</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        <View style={styles.patientBanner}>
          <View style={styles.patientBannerIcon}>
            <Ionicons name="person" size={24} color="#E11D48" />
          </View>
          <View style={styles.patientBannerInfo}>
            <Text style={styles.patientBannerName}>{patientName}</Text>
            <Text style={styles.patientBannerMeta}>
              {patientSex || ""}{patientSex && patientAge !== undefined ? " • " : ""}{patientAge !== undefined ? `${patientAge} ans` : ""}
            </Text>
          </View>
        </View>

        <View style={styles.dateRow}>
          <Ionicons name="calendar-outline" size={18} color="#666" />
          <Text style={styles.dateText}>{today}</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Médicaments prescrits</Text>

          {medicaments.map((med, index) => (
            <View key={index} style={styles.medicamentCard}>
              <View style={styles.medicamentHeader}>
                <Text style={styles.medicamentNumber}>Médicament #{index + 1}</Text>
                {medicaments.length > 1 && (
                  <TouchableOpacity onPress={() => removeMedicament(index)}>
                    <Ionicons name="close-circle" size={22} color="#DC2626" />
                  </TouchableOpacity>
                )}
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Nom du médicament</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Ex: Amoxicilline"
                  placeholderTextColor="#999"
                  value={med.nom}
                  onChangeText={(v) => updateMedicament(index, "nom", v)}
                />
              </View>

              <View style={styles.inputRow}>
                <View style={[styles.inputGroup, { flex: 1 }]}>
                  <Text style={styles.inputLabel}>Dosage</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Ex: 500 mg"
                    placeholderTextColor="#999"
                    value={med.dosage}
                    onChangeText={(v) => updateMedicament(index, "dosage", v)}
                  />
                </View>
                <View style={[styles.inputGroup, { flex: 1 }]}>
                  <Text style={styles.inputLabel}>Posologie</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Ex: 2x/jour"
                    placeholderTextColor="#999"
                    value={med.posologie}
                    onChangeText={(v) => updateMedicament(index, "posologie", v)}
                  />
                </View>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Durée du traitement</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Ex: 7 jours"
                  placeholderTextColor="#999"
                  value={med.duree}
                  onChangeText={(v) => updateMedicament(index, "duree", v)}
                />
              </View>
            </View>
          ))}

          <TouchableOpacity style={styles.addButton} onPress={addMedicament}>
            <Ionicons name="add-circle" size={22} color="#E11D48" />
            <Text style={styles.addButtonText}>Ajouter un médicament</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Informations complémentaires</Text>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Recommandations médicales</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Ex: Prendre après les repas, éviter l'alcool..."
              placeholderTextColor="#999"
              value={recommendations}
              onChangeText={setRecommendations}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Observations du médecin (optionnel)</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Ex: Patient allergique à la pénicilline..."
              placeholderTextColor="#999"
              value={observations}
              onChangeText={setObservations}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
            />
          </View>
        </View>

        <View style={{ height: 120 }} />
      </ScrollView>

      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={[styles.submitButton, submitting && styles.submitButtonDisabled]}
          onPress={handleSubmit}
          disabled={submitting}
        >
          {submitting ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <>
              <Ionicons name="checkmark-circle" size={22} color="#fff" />
              <Text style={styles.submitButtonText}>Générer l'ordonnance</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f8f9fa" },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 20, paddingTop: 50, backgroundColor: "#fff" },
  backButton: { padding: 4 },
  title: { fontSize: 20, fontWeight: "bold", color: "#1a1a1a" },
  scrollView: { flex: 1 },
  scrollContent: { padding: 20 },

  patientBanner: { flexDirection: "row", alignItems: "center", backgroundColor: "#fff", padding: 16, borderRadius: 16, marginBottom: 12, borderWidth: 1, borderColor: "#e5e5e5" },
  patientBannerIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: "#FEE2E2", justifyContent: "center", alignItems: "center" },
  patientBannerInfo: { marginLeft: 12, flex: 1 },
  patientBannerName: { fontSize: 16, fontWeight: "600", color: "#1a1a1a" },
  patientBannerMeta: { fontSize: 13, color: "#666", marginTop: 2 },

  dateRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 20, paddingHorizontal: 4 },
  dateText: { fontSize: 15, color: "#666" },

  section: { marginBottom: 24 },
  sectionTitle: { fontSize: 18, fontWeight: "bold", color: "#1a1a1a", marginBottom: 12 },

  medicamentCard: { backgroundColor: "#fff", padding: 16, borderRadius: 16, marginBottom: 12, borderWidth: 1, borderColor: "#e5e5e5" },
  medicamentHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  medicamentNumber: { fontSize: 14, fontWeight: "600", color: "#E11D48" },

  inputGroup: { marginBottom: 12 },
  inputLabel: { fontSize: 13, fontWeight: "500", color: "#666", marginBottom: 6 },
  input: { backgroundColor: "#f5f5f5", borderRadius: 10, padding: 14, fontSize: 15, color: "#1a1a1a" },
  inputRow: { flexDirection: "row", gap: 12 },
  textArea: { minHeight: 80, textAlignVertical: "top" },

  addButton: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, padding: 16, borderRadius: 12, borderWidth: 1.5, borderColor: "#FEE2E2", borderStyle: "dashed" },
  addButtonText: { fontSize: 15, fontWeight: "600", color: "#E11D48" },

  bottomBar: { position: "absolute", bottom: 0, left: 0, right: 0, padding: 20, paddingBottom: 30, backgroundColor: "#fff", borderTopWidth: 1, borderTopColor: "#eee" },
  submitButton: { backgroundColor: "#E11D48", padding: 18, borderRadius: 14, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10 },
  submitButtonDisabled: { opacity: 0.6 },
  submitButtonText: { color: "#fff", fontSize: 16, fontWeight: "700" },
});
