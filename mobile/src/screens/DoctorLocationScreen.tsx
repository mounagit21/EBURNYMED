import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useAuth } from "../contexts/AuthContext";
import ApiService from "../services/api";

interface DoctorLocation {
  hospitalName?: string;
  address?: string;
  commune?: string;
}

export default function DoctorLocationScreen() {
  const navigation = useNavigation();
  const { user, refreshUser } = useAuth();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [location, setLocation] = useState<DoctorLocation>({
    hospitalName: "",
    address: "",
    commune: "",
  });

  useEffect(() => {
    loadLocation();
  }, []);

  const loadLocation = async () => {
    try {
      setLoading(true);
      const data = await ApiService.getDoctorLocation();
      if (data) {
        setLocation({
          hospitalName: data.hospitalName || "",
          address: data.address || "",
          commune: data.commune || "",
        });
      }
    } catch (error) {
      console.error("Error loading location:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!location.hospitalName?.trim()) {
      Alert.alert("Erreur", "Veuillez saisir le nom de l'hôpital/cabinet.");
      return;
    }
    if (!location.commune?.trim()) {
      Alert.alert("Erreur", "Veuillez saisir la commune.");
      return;
    }

    try {
      setSaving(true);
      await ApiService.updateDoctorLocation(
        location.hospitalName,
        "",
        location.commune
      );
      await refreshUser();
      Alert.alert("Succès", "Localisation enregistrée avec succès.");
      navigation.goBack();
    } catch (error) {
      console.error("Error saving location:", error);
      Alert.alert("Erreur", "Impossible d'enregistrer la localisation.");
    } finally {
      setSaving(false);
    }
  };

  if (loading && !location.hospitalName) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#10B981" />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#1a1a1a" />
        </TouchableOpacity>
        <Text style={styles.title}>Mon cabinet</Text>
        <View style={{ width: 24 }} />
      </View>

      <Text style={styles.subtitle}>
        Définissez l'emplacement de votre hôpital ou cabinet pour que les patients vous trouvent facilement
      </Text>

      <View style={styles.formCard}>
        <Text style={styles.label}>Nom de l'hôpital / Cabinet</Text>
        <TextInput
          style={styles.input}
          value={location.hospitalName}
          onChangeText={(text) => setLocation(prev => ({ ...prev, hospitalName: text }))}
          placeholder="Centre Hospitalier Yopougon"
        />

        <Text style={styles.label}>Commune</Text>
        <TextInput
          style={styles.input}
          value={location.commune}
          onChangeText={(text) => setLocation(prev => ({ ...prev, commune: text }))}
          placeholder="Yopougon"
        />
        <Text style={styles.hint}>La latitude et longitude seront calculées automatiquement à partir du nom et de la commune</Text>
      </View>

      <TouchableOpacity 
        style={[styles.saveButton, saving && styles.saveButtonDisabled]}
        onPress={handleSave}
        disabled={saving}
      >
        {saving ? (
          <ActivityIndicator size="small" color="#fff" />
        ) : (
          <>
            <Ionicons name="checkmark" size={20} color="#fff" />
            <Text style={styles.saveButtonText}>Enregistrer</Text>
          </>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f8f9fa" },
  loadingContainer: { flex: 1, justifyContent: "center", alignItems: "center" },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 20, paddingTop: 50, backgroundColor: "#fff" },
  backButton: { padding: 4 },
  title: { fontSize: 20, fontWeight: "bold", color: "#1a1a1a" },
  subtitle: { fontSize: 14, color: "#666", padding: 20, paddingBottom: 16 },
  formCard: { backgroundColor: "#fff", marginHorizontal: 20, marginBottom: 20, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: "#e5e5e5" },
  label: { fontSize: 14, color: "#666", marginBottom: 8, marginTop: 12 },
  input: { backgroundColor: "#f5f5f5", padding: 12, borderRadius: 8, fontSize: 16 },
  hint: { fontSize: 12, color: "#10B981", marginTop: 8, fontStyle: "italic" },
  saveButton: { backgroundColor: "#10B981", margin: 20, padding: 16, borderRadius: 12, alignItems: "center", flexDirection: "row", justifyContent: "center", gap: 8 },
  saveButtonDisabled: { opacity: 0.6 },
  saveButtonText: { color: "#fff", fontSize: 16, fontWeight: "600" },
});
