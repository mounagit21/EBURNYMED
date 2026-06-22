import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../contexts/AuthContext";
import ApiService from "../services/api";

export default function HealthRecordScreen() {
  const { user, updateHealthRecord } = useAuth();
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState<any[]>([]);
  const [isEditing, setIsEditing] = useState(false);
  const [editingField, setEditingField] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");

  const currentValues = {
    weight: user?.weight || "--",
    blood_pressure: user?.blood_pressure || "--",
    blood_sugar: user?.blood_sugar || "--",
  };

  const handleStartEdit = (field: string, currentValue: string) => {
    setEditingField(field);
    setEditValue(currentValue);
  };

  const handleSave = async (field: string) => {
    if (!editValue.trim()) return;
    setLoading(true);
    try {
      const fieldMap: Record<string, string> = {
        weight: "weight",
        blood_pressure: "blood_pressure",
        blood_sugar: "blood_sugar",
      };
      await updateHealthRecord({ [fieldMap[field]]: editValue.trim() });
      setEditingField(null);
      setEditValue("");
      setIsEditing(false);
    } catch (error) {
      console.error("Error updating health record:", error);
    } finally {
      setLoading(false);
    }
  };

  const recordData = [
    { type: "Poids", value: currentValues.weight, field: "weight", icon: "fitness-outline" as const, color: "#D1FAE5" },
    { type: "Tension", value: currentValues.blood_pressure, field: "blood_pressure", icon: "heart-outline" as const, color: "#FCE7F3" },
    { type: "Glycémie", value: currentValues.blood_sugar, field: "blood_sugar", icon: "water-outline" as const, color: "#D1FAE5" },
  ];

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Carnet de santé</Text>
        <TouchableOpacity 
          style={[styles.editButton, loading && styles.editButtonDisabled]} 
          onPress={() => setIsEditing(!isEditing)}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Text style={styles.editButtonText}>{isEditing ? "Annuler" : "Modifier"}</Text>
          )}
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Mes dernières mesures</Text>
        <View style={styles.cardsRow}>
          {recordData.map((r, i) => (
            <View key={i} style={[styles.healthCard, { backgroundColor: r.color }]}>
              <Ionicons name={r.icon} size={24} color="#E11D48" style={styles.cardIcon} />
              {editingField === r.field ? (
                <View>
                  <TextInput
                    style={styles.editInput}
                    value={editValue}
                    onChangeText={setEditValue}
                    autoFocus
                    onSubmitEditing={() => handleSave(r.field)}
                  />
                  <TouchableOpacity 
                    style={styles.saveButton} 
                    onPress={() => handleSave(r.field)}
                    disabled={loading}
                  >
                    <Text style={styles.saveButtonText}>
                      {loading ? "..." : "Sauvegarder"}
                    </Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <>
                  <Text style={styles.healthValue}>{r.value}</Text>
                  {isEditing && (
                    <TouchableOpacity onPress={() => handleStartEdit(r.field, r.value)}>
                      <Ionicons name="create-outline" size={16} color="#666" style={styles.editIcon} />
                    </TouchableOpacity>
                  )}
                </>
              )}
              <Text style={styles.healthLabel}>{r.type}</Text>
            </View>
          ))}
        </View>
      </View>

      {history.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Historique</Text>
          {history.map((h, i) => (
            <View key={i} style={styles.historyItem}>
              <Text style={styles.historyType}>{h.weight ? "Poids" : h.blood_pressure ? "Tension" : "Glycémie"}</Text>
              <Text style={styles.historyValue}>{h.weight || h.blood_pressure || h.blood_sugar}</Text>
              <Text style={styles.historyDate}>
                {new Date(h.recorded_at).toLocaleDateString("fr-FR")}
              </Text>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f8f9fa" },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 20, paddingTop: 50 },
  title: { fontSize: 24, fontWeight: "bold", color: "#1a1a1a" },
  editButton: { backgroundColor: "#E11D48", paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20 },
  editButtonDisabled: { opacity: 0.6 },
  editButtonText: { color: "#fff", fontWeight: "600", fontSize: 14 },
  section: { padding: 20 },
  sectionTitle: { fontSize: 18, fontWeight: "bold", marginBottom: 16, color: "#1a1a1a" },
  cardsRow: { flexDirection: "row", gap: 12 },
  healthCard: { flex: 1, padding: 16, borderRadius: 16, alignItems: "center" },
  cardIcon: { marginBottom: 8 },
  healthValue: { fontSize: 20, fontWeight: "bold", color: "#1a1a1a" },
  healthLabel: { fontSize: 12, color: "#666", marginTop: 4 },
  editInput: { backgroundColor: "#fff", padding: 8, borderRadius: 8, textAlign: "center", fontSize: 16, fontWeight: "bold", minWidth: 80 },
  saveButton: { backgroundColor: "#E11D48", padding: 8, borderRadius: 8, marginTop: 8 },
  saveButtonText: { color: "#fff", fontSize: 12, textAlign: "center" },
  editIcon: { marginTop: 4 },
  historyItem: { flexDirection: "row", alignItems: "center", backgroundColor: "#fff", padding: 16, borderRadius: 12, marginBottom: 8 },
  historyType: { flex: 1, fontSize: 14, color: "#333" },
  historyValue: { fontSize: 16, fontWeight: "600", color: "#E11D48", marginRight: 16 },
  historyDate: { fontSize: 12, color: "#999" },
});