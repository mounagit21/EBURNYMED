import React, { useState } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useAuth } from "../contexts/AuthContext";
import ApiService from "../services/api";

interface PatientLocation {
  city?: string;
  commune?: string;
  quartier?: string;
  address?: string;
}

export default function PatientLocationScreen() {
  const navigation = useNavigation();
  const { user, refreshUser } = useAuth();
  const [saving, setSaving] = useState(false);
  const [location, setLocation] = useState<PatientLocation>({
    city: user?.city || "",
    commune: user?.commune || "",
    quartier: user?.quartier || "",
    address: user?.address || "",
  });

  const handleSave = async () => {
    if (!location.city?.trim()) {
      Alert.alert("Erreur", "Veuillez saisir votre ville.");
      return;
    }
    if (!location.commune?.trim()) {
      Alert.alert("Erreur", "Veuillez saisir votre commune.");
      return;
    }
    if (!location.quartier?.trim()) {
      Alert.alert("Erreur", "Veuillez saisir votre quartier.");
      return;
    }
    if (!location.address?.trim()) {
      Alert.alert("Erreur", "Veuillez saisir votre adresse.");
      return;
    }

    try {
      setSaving(true);
      await ApiService.updatePatientLocation(
        location.city,
        location.commune,
        location.quartier,
        location.address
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

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#1a1a1a" />
        </TouchableOpacity>
        <Text style={styles.title}>Ma position</Text>
        <View style={{ width: 24 }} />
      </View>

      <Text style={styles.subtitle}>
        Saisissez votre position pour trouver les médecins près de chez vous
      </Text>

      <View style={styles.formCard}>
        <Text style={styles.label}>Ville</Text>
        <TextInput
          style={styles.input}
          value={location.city}
          onChangeText={(text) => setLocation(prev => ({ ...prev, city: text }))}
          placeholder="Abidjan"
        />

        <Text style={styles.label}>Commune</Text>
        <TextInput
          style={styles.input}
          value={location.commune}
          onChangeText={(text) => setLocation(prev => ({ ...prev, commune: text }))}
          placeholder="Yopougon"
        />

        <Text style={styles.label}>Quartier</Text>
        <TextInput
          style={styles.input}
          value={location.quartier}
          onChangeText={(text) => setLocation(prev => ({ ...prev, quartier: text }))}
          placeholder="Rue desocateurs"
        />

        <Text style={styles.label}>Adresse complète</Text>
        <TextInput
          style={styles.input}
          value={location.address}
          onChangeText={(text) => setLocation(prev => ({ ...prev, address: text }))}
          placeholder="Rue, quartier, commune..."
        />
        <Text style={styles.hint}>Les coordonnées GPS seront calculées automatiquement</Text>
      </View>

      <TouchableOpacity 
        style={[styles.saveButton, saving && styles.saveButtonDisabled]}
        onPress={handleSave}
        disabled={saving}
      >
        {saving ? (
          <ActivityIndicator size="small" color="#fff" />
        ) : (
          <Text style={styles.saveButtonText}>Enregistrer</Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f8f9fa" },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 20, paddingTop: 50, backgroundColor: "#fff" },
  backButton: { width: 40, height: 40, justifyContent: "center", alignItems: "center" },
  title: { fontSize: 20, fontWeight: "bold", color: "#1a1a1a" },
  subtitle: { padding: 20, paddingTop: 10, color: "#666", fontSize: 14 },
  formCard: { backgroundColor: "#fff", margin: 20, padding: 20, borderRadius: 16 },
  label: { fontSize: 14, fontWeight: "600", color: "#1a1a1a", marginBottom: 8, marginTop: 12 },
  input: { borderWidth: 1, borderColor: "#ddd", borderRadius: 12, padding: 14, fontSize: 16, backgroundColor: "#f8f9fa" },
  hint: { fontSize: 12, color: "#10B981", marginTop: 8, fontStyle: "italic" },
  saveButton: { backgroundColor: "#E11D48", margin: 20, padding: 16, borderRadius: 12, alignItems: "center" },
  saveButtonDisabled: { backgroundColor: "#ccc" },
  saveButtonText: { color: "#fff", fontSize: 16, fontWeight: "600" },
});
