import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, TextInput, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import ApiService from "../services/api";

interface Patient {
  id: number;
  name: string;
  photo_url?: string;
  sex?: string;
  age?: number;
}

export default function PatientListScreen() {
  const navigation = useNavigation<any>();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    loadPatients();
  }, []);

  const loadPatients = async () => {
    try {
      setLoading(true);
      const data = await ApiService.getDoctorPatients();
      setPatients(data);
    } catch (error) {
      console.error("Error loading patients:", error);
    } finally {
      setLoading(false);
    }
  };

  const filteredPatients = patients.filter((p) =>
    p.name?.toLowerCase().includes(search.toLowerCase())
  );

  const getSexIcon = (sex?: string) => {
    if (!sex) return "person-outline";
    return sex.toLowerCase() === "homme" ? "man-outline" : "woman-outline";
  };

  const getSexColor = (sex?: string) => {
    if (!sex) return "#666";
    return sex.toLowerCase() === "homme" ? "#3B82F6" : "#EC4899";
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#1a1a1a" />
        </TouchableOpacity>
        <Text style={styles.title}>Mes patients</Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color="#999" style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Rechercher un patient..."
          placeholderTextColor="#999"
          value={search}
          onChangeText={setSearch}
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch("")}>
            <Ionicons name="close-circle" size={20} color="#999" />
          </TouchableOpacity>
        )}
      </View>

      {loading ? (
        <View style={styles.centerContent}>
          <ActivityIndicator size="large" color="#E11D48" />
        </View>
      ) : filteredPatients.length === 0 ? (
        <View style={styles.centerContent}>
          <View style={styles.emptyIcon}>
            <Ionicons name="people-outline" size={48} color="#ccc" />
          </View>
          <Text style={styles.emptyText}>
            {search ? "Aucun patient trouvé" : "Aucun patient pour le moment"}
          </Text>
          <Text style={styles.emptySubtext}>
            {search ? "Essayez un autre terme de recherche" : "Les patients ayant consulté apparaîtront ici"}
          </Text>
        </View>
      ) : (
        <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
          {filteredPatients.map((patient) => (
            <TouchableOpacity
              key={patient.id}
              style={styles.patientCard}
              onPress={() =>
                navigation.navigate("PatientHealthRecord", {
                  patientId: patient.id,
                  patientName: patient.name,
                  patientPhoto: patient.photo_url,
                  patientAge: patient.age,
                  patientSex: patient.sex,
                  fromPrescription: true,
                })
              }
            >
              {patient.photo_url ? (
                <Image source={{ uri: patient.photo_url }} style={styles.patientAvatar} />
              ) : (
                <View style={styles.patientAvatarPlaceholder}>
                  <Text style={styles.patientAvatarText}>{patient.name?.charAt(0) || "?"}</Text>
                </View>
              )}
              <View style={styles.patientInfo}>
                <Text style={styles.patientName}>{patient.name}</Text>
                <View style={styles.patientMeta}>
                  <Ionicons name={getSexIcon(patient.sex)} size={14} color={getSexColor(patient.sex)} />
                  <Text style={styles.patientSex}>{patient.sex || "Non spécifié"}</Text>
                  {patient.age !== undefined && (
                    <>
                      <Text style={styles.metaSeparator}>•</Text>
                      <Ionicons name="calendar-outline" size={14} color="#666" />
                      <Text style={styles.patientAge}>{patient.age} ans</Text>
                    </>
                  )}
                </View>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#ccc" />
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
  searchContainer: { flexDirection: "row", alignItems: "center", backgroundColor: "#fff", margin: 20, marginBottom: 0, paddingHorizontal: 16, borderRadius: 12, borderWidth: 1, borderColor: "#e5e5e5" },
  searchIcon: { marginRight: 10 },
  searchInput: { flex: 1, paddingVertical: 14, fontSize: 15, color: "#1a1a1a" },
  centerContent: { flex: 1, justifyContent: "center", alignItems: "center", padding: 40 },
  emptyIcon: { width: 80, height: 80, borderRadius: 40, backgroundColor: "#f5f5f5", justifyContent: "center", alignItems: "center", marginBottom: 16 },
  emptyText: { fontSize: 16, fontWeight: "600", color: "#1a1a1a", marginBottom: 8 },
  emptySubtext: { fontSize: 14, color: "#999", textAlign: "center" },
  list: { padding: 20 },
  patientCard: { flexDirection: "row", alignItems: "center", backgroundColor: "#fff", padding: 16, borderRadius: 16, marginBottom: 12, borderWidth: 1, borderColor: "#e5e5e5" },
  patientAvatar: { width: 52, height: 52, borderRadius: 26 },
  patientAvatarPlaceholder: { width: 52, height: 52, borderRadius: 26, backgroundColor: "#E11D48", justifyContent: "center", alignItems: "center" },
  patientAvatarText: { color: "#fff", fontSize: 20, fontWeight: "bold" },
  patientInfo: { flex: 1, marginLeft: 14 },
  patientName: { fontSize: 16, fontWeight: "600", color: "#1a1a1a", marginBottom: 4 },
  patientMeta: { flexDirection: "row", alignItems: "center", gap: 4 },
  patientSex: { fontSize: 13, color: "#666", marginLeft: 2 },
  metaSeparator: { color: "#ccc", marginHorizontal: 4 },
  patientAge: { fontSize: 13, color: "#666", marginLeft: 2 },
});
