import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, Modal, TextInput, Alert, ActivityIndicator } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../contexts/AuthContext";
import { useNavigation } from "@react-navigation/native";
import ApiService from "../services/api";

const specialties = [
  { id: 1, name: "Généraliste", icon: "medkit-outline", color: "#3B82F6" },
  { id: 2, name: "Cardiologue", icon: "heart-outline", color: "#EC4899" },
  { id: 3, name: "Neurologue", icon: "hardware-chip-outline", color: "#8B5CF6" },
  { id: 4, name: "Ophtalmologue", icon: "eye-outline", color: "#06B6D4" },
  { id: 5, name: "Pédiatre", icon: "happy-outline", color: "#F97316" },
  { id: 6, name: "Orthopédiste", icon: "accessibility-outline", color: "#10B981" },
];

export default function PatientDashboardScreen() {
  const { user, updateHealthRecord, refreshUser, isLoading: authLoading, pendingLocation, clearPendingLocation } = useAuth();
  const navigation = useNavigation<any>();
  const [loading, setLoading] = useState(true);
  const [showChatbot, setShowChatbot] = useState(false);

  useEffect(() => {
    const parent = navigation.getParent();
    if (showChatbot) {
      if (parent) parent.setOptions({ tabBarStyle: { display: "none" }, tabBarVisible: false });
    } else {
      if (parent) parent.setOptions({ tabBarStyle: { display: "flex", height: 60, paddingBottom: 8, paddingTop: 8 }, tabBarVisible: true });
    }
    return () => {
      if (parent) parent.setOptions({ tabBarStyle: { display: "flex", height: 60, paddingBottom: 8, paddingTop: 8 }, tabBarVisible: true });
    };
  }, [showChatbot, navigation]);

  const getDoctorSpecialty = (s: string) => 
    s === "Cardiologie" ? "Cardiologue" :
    s === "Neurologie" ? "Neurologue" :
    s === "Ophtalmologie" ? "Ophtalmologue" :
    s === "Pédiatrie" ? "Pédiatre" :
    s === "Orthopédie" ? "Orthopédiste" : s;
  const [symptoms, setSymptoms] = useState("");
  const [chatResponse, setChatResponse] = useState<{ specialty: string; urgency: number; advice: string } | null>(null);
  const [showHealthModal, setShowHealthModal] = useState(false);
  const [editingField, setEditingField] = useState<string | null>(null);
  const [healthValue, setHealthValue] = useState("");
  const [savingHealth, setSavingHealth] = useState(false);
  const [nextAppointment, setNextAppointment] = useState<any>(null);
  const [loadingAppointment, setLoadingAppointment] = useState(false);

  useEffect(() => {
    if (!authLoading) {
      setLoading(false);
    }
  }, [authLoading]);

  useEffect(() => {
    if (user?.role === "patient" && !loading) {
      loadNextAppointment();
      if (pendingLocation || !user.city || user.latitude === undefined) {
        clearPendingLocation();
        setTimeout(() => {
          navigation.navigate("PatientLocation");
        }, 500);
      }
    }
  }, [user, loading, pendingLocation]);

  const loadNextAppointment = async () => {
    try {
      setLoadingAppointment(true);
      const data = await ApiService.getNextAppointment();
      setNextAppointment(data);
    } catch (error) {
      console.error("Error loading next appointment:", error);
    } finally {
      setLoadingAppointment(false);
    }
  };

  const openHealthEdit = (field: string, currentValue: string | undefined, label: string) => {
    setEditingField(field);
    setHealthValue(currentValue || "");
    setShowHealthModal(true);
  };

  const saveHealthValue = async () => {
    if (!healthValue.trim()) {
      Alert.alert("Erreur", "La valeur ne peut pas être vide");
      return;
    }
    setSavingHealth(true);
    try {
      const fieldMap: Record<string, string> = {
        weight: "weight",
        blood_pressure: "blood_pressure",
        blood_sugar: "blood_sugar",
      };
      const updateData = { [fieldMap[editingField!]]: healthValue.trim() };
      await updateHealthRecord(updateData);
      setShowHealthModal(false);
      Alert.alert("Succès", "Carnet de santé mis à jour");
    } catch (error: any) {
      console.log("Error:", error);
      Alert.alert("Erreur", error.message || "Erreur lors de la mise à jour");
    } finally {
      setSavingHealth(false);
    }
  };

  const healthFields = [
    { key: "weight", label: "Poids", icon: "fitness-outline", color: "#FEE2E2", unit: "kg" },
    { key: "blood_pressure", label: "Tension", icon: "heart-outline", color: "#FCE7F3", unit: "mmHg" },
    { key: "blood_sugar", label: "Glycémie", icon: "water-outline", color: "#FEE2E2", unit: "g/L" },
  ];

  const getHealthValue = (key: string) => {
    if (key === "weight") return user?.weight;
    if (key === "blood_pressure") return user?.blood_pressure;
    if (key === "blood_sugar") return user?.blood_sugar;
    return undefined;
  };

  const analyzeSymptoms = () => {
    const symptomLower = symptoms.toLowerCase();
    let specialty = "Généraliste";
    let urgency = 10;
    let advice = "";

    const urgencyKeywords = [
      { words: ["coeur", "douleur thoracique", "palpitation", "essoufflement", "brûlure"], level: 80 },
      { words: ["tête", "migraine", "vertige", "confusion", "paralysie"], level: 70 },
      { words: ["fièvre", "température", "frissons"], level: 50 },
      { words: ["douleur", "genou", "dos", "articulation"], level: 40 },
      { words: ["vue", "œil", "vision"], level: 35 },
      { words: ["enfant", "bébé", "nourrisson"], level: 60 },
    ];

    for (const group of urgencyKeywords) {
      if (group.words.some(w => symptomLower.includes(w))) {
        urgency = Math.max(urgency, group.level);
      }
    }

    if (symptomLower.includes("coeur") || symptomLower.includes("thoracique") || symptomLower.includes("palpitation")) {
      specialty = "Cardiologie";
    } else if (symptomLower.includes("tête") || symptomLower.includes("migraine") || symptomLower.includes("neurologique")) {
      specialty = "Neurologie";
    } else if (symptomLower.includes("vue") || symptomLower.includes("œil")) {
      specialty = "Ophtalmologie";
    } else if (symptomLower.includes("enfant") || symptomLower.includes("bébé")) {
      specialty = "Pédiatrie";
    } else if (symptomLower.includes("os") || symptomLower.includes("articulation") || symptomLower.includes("fracture")) {
      specialty = "Orthopédie";
    }

    if (urgency >= 70) {
      advice = "Consultation urgente recommandée. Veuillez contacter un médecin rapidement.";
    } else if (urgency >= 40) {
      advice = "Consultation recommandée dans les prochains jours.";
    } else {
      advice = "Une consultation classique suffira. Prenez rendez-vous à votre convenance.";
    }

    setChatResponse({ specialty, urgency, advice });
  };

  const resetChatbot = () => {
    setSymptoms("");
    setChatResponse(null);
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Bonjour,</Text>
          <Text style={styles.name}>{user?.name || "Patient"}</Text>
        </View>
        <TouchableOpacity>
          {user?.photo_url ? (
            <Image source={{ uri: user.photo_url }} style={styles.avatar} />
          ) : (
            <View style={styles.avatarPlaceholder}>
              <Text style={styles.avatarText}>{user?.name?.charAt(0) || "?"}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      <View style={styles.aiSection}>
        <LinearGradient colors={["#FFE4E9", "#F0FDF4"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.aiGradient}>
          <View style={styles.aiContent}>
            <View style={styles.aiTextContainer}>
              <Text style={styles.aiTitle}>Besoin d'une consultation ?</Text>
              <Text style={styles.aiSubtitle}>Notre assistant IA peut vous orienter</Text>
            </View>
            <TouchableOpacity style={styles.aiButton} onPress={() => setShowChatbot(true)}>
              <Text style={styles.aiButtonText}>Commencer</Text>
              <Ionicons name="arrow-forward" size={16} color="#fff" />
            </TouchableOpacity>
          </View>
        </LinearGradient>
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Prochain rendez-vous</Text>
        </View>
        {loadingAppointment ? (
          <ActivityIndicator color="#E11D48" style={styles.appointmentCard} />
        ) : nextAppointment ? (
          <TouchableOpacity style={styles.appointmentCard}>
            <View style={styles.appointmentIcon}>
              <Ionicons name="calendar" size={24} color="#E11D48" />
            </View>
            <View style={styles.appointmentInfo}>
              <Text style={styles.appointmentDate}>
                {new Date(nextAppointment.date).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })}
              </Text>
              <Text style={styles.appointmentTime}>{nextAppointment.time?.substring(0, 5)} - {nextAppointment.reason || "Consultation"}</Text>
            </View>
          </TouchableOpacity>
        ) : (
          <View style={styles.appointmentCard}>
            <Text style={styles.noAppointmentText}>Aucun rendez-vous à venir</Text>
          </View>
        )}
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Carnet de santé</Text>
        </View>
        <View style={styles.healthCards}>
          {healthFields.map((field) => (
            <TouchableOpacity 
              key={field.key} 
              style={[styles.healthCard, { backgroundColor: field.color }]}
              onPress={() => openHealthEdit(field.key, getHealthValue(field.key), field.label)}
            >
              <Ionicons name={field.icon as any} size={24} color="#E11D48" />
              <Text style={styles.healthLabel}>{field.label}</Text>
              <Text style={styles.healthValue}>{getHealthValue(field.key) || "--"}</Text>
              <Ionicons name="create-outline" size={14} color="#E11D48" style={styles.editIcon} />
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Spécialités</Text>
        </View>
        <View style={styles.specialtiesMainGrid}>
          {specialties.map((spec) => (
            <TouchableOpacity 
              key={spec.id} 
              style={styles.specialtyCard}
              onPress={() => navigation.navigate("Search" as any, { specialty: spec.name })}
            >
              <View style={[styles.specialtyIcon, { backgroundColor: spec.color + "20" }]}>
                <Ionicons name={spec.icon as any} size={24} color={spec.color} />
              </View>
              <Text style={styles.specialtyName}>{spec.name}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <View style={styles.ordonnanceRow}>
          <TouchableOpacity style={styles.ordonnanceBubble} onPress={() => navigation.navigate("MyPrescriptions")}>
            <View style={styles.ordonnanceIconBubble}>
              <Ionicons name="document-text-outline" size={24} color="#E11D48" />
            </View>
            <Text style={styles.ordonnanceLabel}>Ordonnances</Text>
          </TouchableOpacity>
        </View>
      </View>

      <Modal visible={showChatbot} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.chatbotContainer}>
            <View style={styles.chatbotHeader}>
              <Ionicons name="medical" size={28} color="#E11D48" />
              <Text style={styles.chatbotTitle}>Assistant IA - Santé</Text>
              <TouchableOpacity onPress={() => { setShowChatbot(false); resetChatbot(); }}>
                <Ionicons name="close" size={24} color="#666" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.chatbotContent}>
              {!chatResponse ? (
                <View style={styles.chatbotIntro}>
                  <Text style={styles.chatbotIntroText}>
                    Décrivez vos symptômes ou votre problème de santé. L'IA analysera vos informations et vous orientera vers la spécialité appropriée.
                  </Text>
                  <TextInput
                    style={styles.symptomInput}
                    placeholder="Ex: J'ai mal à la tête depuis plusieurs jours et je ressens des vertiges..."
                    value={symptoms}
                    onChangeText={setSymptoms}
                    multiline
                    numberOfLines={5}
                    textAlignVertical="top"
                  />
                  <TouchableOpacity 
                    style={[styles.analyzeButton, !symptoms.trim() && styles.analyzeButtonDisabled]}
                    onPress={analyzeSymptoms}
                    disabled={!symptoms.trim()}
                  >
                    <Text style={styles.analyzeButtonText}>Analyser mes symptômes</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={styles.resultContainer}>
                  <View style={styles.resultHeader}>
                    <View style={[styles.urgencyBadge, { backgroundColor: chatResponse.urgency >= 70 ? "#FEE2E2" : chatResponse.urgency >= 40 ? "#FEF3C7" : "#D1FAE5" }]}>
                      <Text style={[styles.urgencyText, { color: chatResponse.urgency >= 70 ? "#DC2626" : chatResponse.urgency >= 40 ? "#D97706" : "#059669" }]}>
                        {chatResponse.urgency}% Urgence
                      </Text>
                    </View>
                  </View>

                  <View style={styles.resultCard}>
                    <View style={styles.resultRow}>
                      <Ionicons name="person-add-outline" size={20} color="#E11D48" />
                      <Text style={styles.resultLabel}>Spécialité recommandée:</Text>
                    </View>
                    <Text style={styles.resultValue}>{chatResponse.specialty}</Text>
                  </View>

                  <View style={styles.resultCard}>
                    <View style={styles.resultRow}>
                      <Ionicons name="information-circle-outline" size={20} color="#E11D48" />
                      <Text style={styles.resultLabel}>Conseil:</Text>
                    </View>
                    <Text style={styles.resultAdvice}>{chatResponse.advice}</Text>
                  </View>

                  <TouchableOpacity 
                    style={styles.searchDoctorButton}
                    onPress={() => {
                      setShowChatbot(false);
                      navigation.navigate("Search", { specialty: getDoctorSpecialty(chatResponse.specialty) });
                    }}
                  >
                    <Ionicons name="search" size={20} color="#fff" />
                    <Text style={styles.searchDoctorText}>Rechercher un {getDoctorSpecialty(chatResponse.specialty)}</Text>
                  </TouchableOpacity>

                  <TouchableOpacity style={styles.resetButton} onPress={resetChatbot}>
                    <Text style={styles.resetButtonText}>Nouvelle analyse</Text>
                  </TouchableOpacity>
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal visible={showHealthModal} animationType="fade" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.healthModalContent}>
            <View style={styles.healthModalHeader}>
              <Text style={styles.healthModalTitle}>Modifier {healthFields.find(f => f.key === editingField)?.label || "valeur"}</Text>
              <TouchableOpacity onPress={() => setShowHealthModal(false)}>
                <Ionicons name="close" size={24} color="#666" />
              </TouchableOpacity>
            </View>
            <View style={styles.healthModalBody}>
              <TextInput
                style={styles.healthInput}
                value={healthValue}
                onChangeText={setHealthValue}
                placeholder={editingField === "weight" ? "Ex: 70" : editingField === "blood_pressure" ? "Ex: 120/80" : "Ex: 1.0"}
                keyboardType="decimal-pad"
              />
              <Text style={styles.healthUnit}>
                {editingField === "weight" ? "kg" : editingField === "blood_pressure" ? "mmHg" : "g/L"}
              </Text>
            </View>
            <TouchableOpacity 
              style={[styles.healthSaveButton, savingHealth && styles.healthSaveButtonDisabled]}
              onPress={saveHealthValue}
              disabled={savingHealth}
            >
              {savingHealth ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <>
                  <Ionicons name="checkmark" size={20} color="#fff" />
                  <Text style={styles.healthSaveButtonText}>Enregistrer</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f8f9fa" },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 20, paddingTop: 50, backgroundColor: "#fff" },
  greeting: { fontSize: 14, color: "#666" },
  name: { fontSize: 22, fontWeight: "bold", color: "#1a1a1a" },
  avatar: { width: 50, height: 50, borderRadius: 25 },
  avatarPlaceholder: { width: 50, height: 50, borderRadius: 25, backgroundColor: "#E11D48", justifyContent: "center", alignItems: "center" },
  avatarText: { color: "#fff", fontSize: 20, fontWeight: "bold" },
  aiSection: { paddingHorizontal: 20, paddingBottom: 20 },
  aiGradient: { borderRadius: 20, padding: 20 },
  aiContent: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  aiTextContainer: { flex: 1, marginRight: 16 },
  aiTitle: { fontSize: 18, fontWeight: "bold", color: "#1a1a1a" },
  aiSubtitle: { fontSize: 14, color: "#666", marginTop: 4 },
  aiButton: { backgroundColor: "#E11D48", paddingHorizontal: 20, paddingVertical: 12, borderRadius: 25, flexDirection: "row", alignItems: "center", gap: 8 },
  aiButtonText: { color: "#fff", fontWeight: "600", fontSize: 14 },
  section: { padding: 20 },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 16 },
  sectionTitle: { fontSize: 18, fontWeight: "bold", color: "#1a1a1a" },
  seeAll: { fontSize: 14, color: "#E11D48" },
  appointmentCard: { flexDirection: "row", alignItems: "center", backgroundColor: "#fff", padding: 16, borderRadius: 16 },
  appointmentIcon: { width: 48, height: 48, borderRadius: 24, backgroundColor: "#FEE2E2", justifyContent: "center", alignItems: "center" },
  appointmentInfo: { flex: 1, marginLeft: 12 },
  appointmentDate: { fontSize: 16, fontWeight: "600", color: "#1a1a1a" },
  appointmentTime: { fontSize: 14, color: "#666", marginTop: 2 },
  noAppointmentText: { fontSize: 14, color: "#999", textAlign: "center" },
  healthCards: { flexDirection: "row", gap: 12 },
  healthCard: { flex: 1, padding: 16, borderRadius: 16, alignItems: "center", position: "relative" },
  healthLabel: { fontSize: 12, color: "#666", marginTop: 8 },
  healthValue: { fontSize: 16, fontWeight: "bold", color: "#1a1a1a", marginTop: 4 },
  specialtiesMainGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12, marginBottom: 16 },
  specialtyCard: { width: "30%", backgroundColor: "#fff", padding: 16, borderRadius: 16, alignItems: "center" },
  specialtyIcon: { width: 50, height: 50, borderRadius: 25, justifyContent: "center", alignItems: "center", marginBottom: 8 },
  specialtyName: { fontSize: 12, color: "#333", textAlign: "center" },
  ordonnanceRow: { flexDirection: "row", justifyContent: "center" },
  ordonnanceBubble: { backgroundColor: "#fff", paddingVertical: 16, paddingHorizontal: 24, borderRadius: 16, alignItems: "center", flexDirection: "row", gap: 12 },
  ordonnanceIconBubble: { width: 44, height: 44, borderRadius: 22, backgroundColor: "#FEE2E2", justifyContent: "center", alignItems: "center" },
  ordonnanceLabel: { fontSize: 14, color: "#333", fontWeight: "600" },
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" },
  chatbotContainer: { backgroundColor: "#fff", borderTopLeftRadius: 24, borderTopRightRadius: 24, height: "85%"  },
  chatbotHeader: { flexDirection: "row", alignItems: "center", padding: 20, borderBottomWidth: 1, borderBottomColor: "#eee" },
  chatbotTitle: { flex: 1, fontSize: 18, fontWeight: "bold", color: "#1a1a1a", marginLeft: 12 },
  chatbotContent: { flex: 1, padding: 20 },
  chatbotIntro: {},
  chatbotIntroText: { fontSize: 14, color: "#666", lineHeight: 22, marginBottom: 20 },
  symptomInput: { backgroundColor: "#f5f5f5", padding: 16, borderRadius: 12, fontSize: 14, minHeight: 120, textAlignVertical: "top", marginBottom: 16 },
  analyzeButton: { backgroundColor: "#E11D48", padding: 16, borderRadius: 12, alignItems: "center" },
  analyzeButtonDisabled: { opacity: 0.6 },
  analyzeButtonText: { color: "#fff", fontSize: 16, fontWeight: "600" },
  resultContainer: {},
  resultHeader: { alignItems: "center", marginBottom: 20 },
  urgencyBadge: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 20 },
  urgencyText: { fontSize: 16, fontWeight: "bold" },
  resultCard: { backgroundColor: "#f5f5f5", padding: 16, borderRadius: 12, marginBottom: 12 },
  resultRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 8 },
  resultLabel: { fontSize: 14, color: "#666" },
  resultValue: { fontSize: 18, fontWeight: "bold", color: "#E11D48", marginLeft: 28 },
  resultAdvice: { fontSize: 14, color: "#333", marginLeft: 28, lineHeight: 20 },
  searchDoctorButton: { backgroundColor: "#E11D48", padding: 16, borderRadius: 12, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, marginTop: 16 },
  searchDoctorText: { color: "#fff", fontSize: 16, fontWeight: "600" },
  resetButton: { padding: 16, alignItems: "center", marginTop: 12 },
  resetButtonText: { color: "#666", fontSize: 14 },
  editIcon: { position: "absolute", top: 8, right: 8 },
  healthModalContent: { backgroundColor: "#fff", borderRadius: 20, margin: 20, padding: 20 },
  healthModalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 20 },
  healthModalTitle: { fontSize: 18, fontWeight: "bold", color: "#1a1a1a" },
  healthModalBody: { marginBottom: 20 },
  healthInput: { backgroundColor: "#f5f5f5", padding: 16, borderRadius: 12, fontSize: 18, textAlign: "center" },
  healthUnit: { fontSize: 14, color: "#666", textAlign: "center", marginTop: 8 },
  healthSaveButton: { backgroundColor: "#E11D48", padding: 16, borderRadius: 12, alignItems: "center", flexDirection: "row", justifyContent: "center", gap: 8 },
  healthSaveButtonDisabled: { opacity: 0.6 },
  healthSaveButtonText: { color: "#fff", fontSize: 16, fontWeight: "600" },
});