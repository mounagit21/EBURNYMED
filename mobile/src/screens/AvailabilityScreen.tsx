import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useAuth } from "../contexts/AuthContext";
import ApiService from "../services/api";
import AuthSuccessOverlay from "../components/AuthSuccessOverlay";

const DAYS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];

interface Availability {
  day: string;
  startTime: string;
  endTime: string;
  pauseStart: string;
  pauseEnd: string;
  isAvailable: boolean;
}

export default function AvailabilityScreen() {
  const navigation = useNavigation();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [consultPrice, setConsultPrice] = useState("5000");
  const [availability, setAvailability] = useState<Availability[]>(
    DAYS.map(day => ({
      day,
      startTime: "09:00",
      endTime: "17:00",
      pauseStart: "13:00",
      pauseEnd: "14:00",
      isAvailable: day !== "Dimanche",
    }))
  );

  useEffect(() => {
    loadAvailability();
  }, []);

  const loadAvailability = async () => {
    try {
      setLoading(true);
      const data = await ApiService.getAvailability();
      if (data) {
        if (data.availability && data.availability.length > 0) {
          setAvailability(data.availability);
        }
        if (data.price) {
          setConsultPrice(String(data.price));
        }
      }
    } catch (error) {
      console.error("Error loading availability:", error);
    } finally {
      setLoading(false);
    }
  };

  const toggleDay = (index: number) => {
    setAvailability(prev => prev.map((item, i) => 
      i === index ? { ...item, isAvailable: !item.isAvailable } : item
    ));
  };

  const updateTime = (index: number, field: keyof Availability, value: string) => {
    setAvailability(prev => prev.map((item, i) => 
      i === index ? { ...item, [field]: value } : item
    ));
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      const dataToSave = availability.map(a => ({
        day: a.day,
        start_time: a.startTime,
        end_time: a.endTime,
        pause_start: a.pauseStart,
        pause_end: a.pauseEnd,
        is_available: a.isAvailable,
      }));
      await ApiService.saveAvailability(dataToSave, parseInt(consultPrice) || 5000);
      setShowSuccess(true);
    } catch (error) {
      console.error("Error saving availability:", error);
      Alert.alert("Erreur", "Impossible d'enregistrer les disponibilités.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#E11D48" />
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#1a1a1a" />
        </TouchableOpacity>
        <Text style={styles.title}>Mes disponibilités</Text>
        <View style={{ width: 24 }} />
      </View>

      <Text style={styles.subtitle}>
        Définissez vos horaires de travail pour chaque jour de la semaine
      </Text>

      {availability.map((day, index) => (
        <View 
          key={day.day} 
          style={[styles.dayCard, !day.isAvailable && styles.dayCardDisabled]}
        >
          <TouchableOpacity 
            style={styles.dayHeader}
            onPress={() => toggleDay(index)}
          >
            <View style={styles.dayToggle}>
              <Text style={[styles.dayName, !day.isAvailable && styles.dayNameDisabled]}>
                {day.day}
              </Text>
            </View>
            <Ionicons 
              name={day.isAvailable ? "checkbox" : "checkbox-outline"} 
              size={24} 
              color={day.isAvailable ? "#10B981" : "#ccc"} 
            />
          </TouchableOpacity>

          {day.isAvailable && (
            <View style={styles.timeContainer}>
              <View style={styles.timeRow}>
                <View style={styles.timeBlock}>
                  <Text style={styles.timeLabel}>Début</Text>
                  <TextInput
                    style={styles.timeInput}
                    value={day.startTime}
                    onChangeText={(text) => updateTime(index, "startTime", text)}
                    placeholder="09:00"
                    keyboardType="numeric"
                  />
                </View>
                <Text style={styles.timeSeparator}>à</Text>
                <View style={styles.timeBlock}>
                  <Text style={styles.timeLabel}>Fin</Text>
                  <TextInput
                    style={styles.timeInput}
                    value={day.endTime}
                    onChangeText={(text) => updateTime(index, "endTime", text)}
                    placeholder="17:00"
                    keyboardType="numeric"
                  />
                </View>
              </View>

              <View style={styles.timeRow}>
                <View style={styles.timeBlock}>
                  <Text style={styles.timeLabel}>Pause début</Text>
                  <TextInput
                    style={styles.timeInput}
                    value={day.pauseStart}
                    onChangeText={(text) => updateTime(index, "pauseStart", text)}
                    placeholder="13:00"
                    keyboardType="numeric"
                  />
                </View>
                <Text style={styles.timeSeparator}>à</Text>
                <View style={styles.timeBlock}>
                  <Text style={styles.timeLabel}>Pause fin</Text>
                  <TextInput
                    style={styles.timeInput}
                    value={day.pauseEnd}
                    onChangeText={(text) => updateTime(index, "pauseEnd", text)}
                    placeholder="14:00"
                    keyboardType="numeric"
                  />
                </View>
              </View>
            </View>
          )}

          {!day.isAvailable && (
            <Text style={styles.unavailableText}>Jour non disponible</Text>
          )}
        </View>
      ))}

      <View style={styles.priceCard}>
        <Text style={styles.priceLabel}>Prix de consultation (FCFA)</Text>
        <TextInput
          style={styles.priceInput}
          value={consultPrice}
          onChangeText={setConsultPrice}
          placeholder="5000"
          keyboardType="numeric"
        />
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
      {showSuccess && (
        <AuthSuccessOverlay
          title="Disponibilités enregistrées !"
          subtitle="Vos patients peuvent désormais prendre rendez-vous"
          onComplete={() => navigation.goBack()}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f8f9fa" },
  loadingContainer: { flex: 1, justifyContent: "center", alignItems: "center" },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 20, paddingTop: 50, backgroundColor: "#fff" },
  backButton: { padding: 4 },
  title: { fontSize: 20, fontWeight: "bold", color: "#1a1a1a" },
  subtitle: { fontSize: 14, color: "#666", padding: 20, paddingBottom: 16 },
  dayCard: { backgroundColor: "#fff", marginHorizontal: 20, marginBottom: 12, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: "#e5e5e5" },
  dayCardDisabled: { opacity: 0.6 },
  dayHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  dayToggle: { flexDirection: "row", alignItems: "center", gap: 12 },
  dayName: { fontSize: 16, fontWeight: "600", color: "#1a1a1a" },
  dayNameDisabled: { color: "#999" },
  timeContainer: { marginTop: 16, paddingTop: 16, borderTopWidth: 1, borderTopColor: "#eee" },
  timeRow: { flexDirection: "row", alignItems: "center", marginBottom: 12 },
  timeBlock: { flex: 1 },
  timeLabel: { fontSize: 12, color: "#666", marginBottom: 4 },
  timeInput: { backgroundColor: "#f5f5f5", padding: 12, borderRadius: 8, fontSize: 16, textAlign: "center" },
  timeSeparator: { fontSize: 14, color: "#666", marginHorizontal: 12 },
  unavailableText: { fontSize: 14, color: "#999", fontStyle: "italic", marginTop: 8 },
  priceCard: { backgroundColor: "#fff", marginHorizontal: 20, marginBottom: 12, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: "#e5e5e5" },
  priceLabel: { fontSize: 14, color: "#666", marginBottom: 8 },
  priceInput: { backgroundColor: "#f5f5f5", padding: 12, borderRadius: 8, fontSize: 18, textAlign: "center", fontWeight: "600", color: "#1a1a1a" },
  saveButton: { backgroundColor: "#E11D48", margin: 20, padding: 16, borderRadius: 12, alignItems: "center", flexDirection: "row", justifyContent: "center", gap: 8 },
  saveButtonDisabled: { opacity: 0.6 },
  saveButtonText: { color: "#fff", fontSize: 16, fontWeight: "600" },
});