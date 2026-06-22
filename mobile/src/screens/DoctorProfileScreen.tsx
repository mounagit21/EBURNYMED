import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, TextInput, Alert, ActivityIndicator, Linking } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";
import ApiService from "../services/api";

export default function DoctorProfileScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const id = String((route.params as { id?: string } | undefined)?.id ?? "");
  const [doctor, setDoctor] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [slots, setSlots] = useState<{ slots: { time: string; status: string }[] } | null>(null);
  const [unavailableDates, setUnavailableDates] = useState<Set<string>>(new Set());
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split("T")[0]);
  const [userLocation, setUserLocation] = useState<{quartier?: string; commune?: string; city?: string}>({});

  useEffect(() => {
    loadDoctor();
    loadUserLocation();
  }, [id]);

  useEffect(() => {
    if (doctor && selectedDate) {
      loadSlots();
    }
  }, [doctor, selectedDate]);

  const loadDoctor = async () => {
    try {
      const data = await ApiService.getDoctorById(id);
      setDoctor(data);
    } catch (error) {
      console.error("Error loading doctor:", error);
      Alert.alert("Erreur", "Impossible de charger le profil du médecin");
    } finally {
      setLoading(false);
    }
  };

  const loadSlots = async () => {
    try {
      const data = await ApiService.getAvailableSlots(id, selectedDate);
      const slotList = Array.isArray(data?.slots) ? data.slots : [];
      setSlots({ slots: slotList });
      const hasAvailable = slotList.some((s: { status: string }) => s.status === "available");
      if (!hasAvailable) {
        setUnavailableDates(prev => new Set(prev).add(selectedDate));
      } else {
        setUnavailableDates(prev => {
          const next = new Set(prev);
          next.delete(selectedDate);
          return next;
        });
      }
    } catch (error) {
      console.error("Error loading slots:", error);
    }
  };

  const loadUserLocation = async () => {
    try {
      const profile = await ApiService.getProfile();
      console.log("Profile for DoctorProfile:", profile);
      if (profile) {
        setUserLocation({
          quartier: profile.quartier || "",
          commune: profile.commune || "",
          city: profile.city || ""
        });
        console.log("User location set:", profile.quartier, profile.commune, profile.city);
      }
    } catch (error) {
      console.error("Error loading user location:", error);
    }
  };

  const handleBooking = async () => {
    if (!selectedTime || !reason.trim()) {
      Alert.alert("Erreur", "Veuillez sélectionner une heure et indiquer le motif");
      return;
    }
    try {
      await ApiService.createAppointment({
        doctor_id: parseInt(id),
        date: selectedDate,
        time: selectedTime,
        reason: reason,
        location: doctor?.location,
      });
      Alert.alert("Succès", "Rendez-vous pris avec succès!", [
        { text: "OK", onPress: () => navigation.goBack() }
      ]);
    } catch (error: any) {
      Alert.alert("Erreur", error.response?.data?.error || "Erreur lors de la prise de rendez-vous");
    }
  };

  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i);
    return {
      num: d.getDate(),
      day: ["Dim", "Lun", "Mar", "Mer", "Jeu", "Ven", "Sam"][d.getDay()],
      full: d.toISOString().split("T")[0]
    };
  });

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#E11D48" />
      </View>
    );
  }

  if (!doctor) {
    return (
      <View style={styles.loadingContainer}>
        <Text>Médecin non trouvé</Text>
      </View>
    );
  }

  const statusLabels: Record<string, string> = {
    available: "Disponible",
    taken: "Pris",
    pause: "Pause",
    outside: "Hors service"
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        {doctor.photo_url ? (
          <Image source={{ uri: doctor.photo_url }} style={styles.avatar} />
        ) : (
          <View style={styles.avatarPlaceholder}>
            <Text style={styles.avatarText}>{doctor.name?.charAt(0) || "?"}</Text>
          </View>
        )}
        <Text style={styles.name}>{doctor.name}</Text>
        <Text style={styles.speciality}>{doctor.speciality}</Text>
        <View style={styles.ratingRow}>
          {Number(doctor.rating) > 0 && (
            <View style={styles.ratingContainer}>
              <Ionicons name="star" size={14} color="#F59E0B" />
              <Text style={styles.rating}>
                {Number(doctor.rating).toFixed(1)} ({Number(doctor.reviews_count) || 0} avis)
              </Text>
            </View>
          )}
          {doctor.experience && <Text style={styles.experience}>{doctor.experience}</Text>}
        </View>
      </View>

      <View style={styles.actions}>
        <TouchableOpacity style={styles.actionButton}>
          <Ionicons name="call-outline" size={20} color="#E11D48" />
          <Text style={styles.actionText}>Appeler</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionButton}>
          <Ionicons name="chatbubble-outline" size={20} color="#E11D48" />
          <Text style={styles.actionText}>Message</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.infoRow}>
        {doctor.location && (
          <View style={styles.infoCard}>
            <Ionicons name="location-outline" size={20} color="#E11D48" />
            <Text style={styles.infoText}>{doctor.location}</Text>
          </View>
        )}
        {doctor.price && (
          <View style={styles.infoCard}>
            <Ionicons name="cash-outline" size={20} color="#E11D48" />
            <Text style={styles.infoText}>{doctor.price}</Text>
          </View>
        )}
      </View>

      {(doctor.hospital_name || doctor.address || doctor.doctor_city) && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Localisation</Text>
          {doctor.distance != null && (
            <View style={styles.locationRow}>
              <Ionicons name="navigate" size={18} color="#10B981" />
              <Text style={[styles.locationText, { color: "#10B981", fontWeight: "600" }]}>{doctor.distance} km de vous</Text>
            </View>
          )}
          {doctor.hospital_name && (
            <View style={styles.locationRow}>
              <Ionicons name="business" size={18} color="#E11D48" />
              <Text style={styles.locationText}>{doctor.hospital_name}</Text>
            </View>
          )}
          {doctor.address && (
            <View style={styles.locationRow}>
              <Ionicons name="location" size={18} color="#666" />
              <Text style={styles.locationText}>{doctor.address}</Text>
            </View>
          )}
          {doctor.doctor_city && (
            <View style={styles.locationRow}>
              <Ionicons name="map" size={18} color="#666" />
              <Text style={styles.locationText}>{doctor.doctor_city}</Text>
            </View>
          )}
          {(doctor.address || doctor.hospital_name) && (
            <TouchableOpacity 
              style={styles.itineraryButton}
              onPress={() => {
                const origin = userLocation.quartier || userLocation.commune || userLocation.city || "";
                const destination = doctor.hospital_name || doctor.address || "";
                const url = `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(origin)}&destination=${encodeURIComponent(destination)}`;
                Linking.openURL(url).catch(() => {});
              }}
            >
              <Ionicons name="navigate" size={18} color="#fff" />
              <Text style={styles.itineraryText}>Voir l'itinéraire</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {doctor.about && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>À propos</Text>
          <Text style={styles.about}>{doctor.about}</Text>
        </View>
      )}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Disponibilités</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.daysScroll}>
          {days.map((d, i) => (
            <TouchableOpacity
              key={i}
              style={[
                styles.dayButton,
                selectedDate === d.full && styles.dayButtonActive,
                unavailableDates.has(d.full) && selectedDate !== d.full && styles.dayButtonUnavailable
              ]}
              onPress={() => setSelectedDate(d.full)}
            >
              <Text style={[
                styles.dayText,
                selectedDate === d.full && styles.dayTextActive,
                unavailableDates.has(d.full) && selectedDate !== d.full && styles.dayTextUnavailable
              ]}>{d.day}</Text>
              <Text style={[
                styles.dayNum,
                selectedDate === d.full && styles.dayNumActive,
                unavailableDates.has(d.full) && selectedDate !== d.full && styles.dayNumUnavailable
              ]}>{d.num}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {slots && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Créneaux {selectedDate}
            {slots.slots.some(s => s.status === "available")
              ? ` · ${slots.slots.filter(s => s.status === "available").length} disponibles`
              : " · Aucun disponible"}
          </Text>
          <View style={styles.timeGrid}>
            {slots.slots.map((slot) => {
              const { time, status } = slot;
              const isBookable = status === "available";
              return (
                <TouchableOpacity
                  key={time}
                  style={[
                    styles.timeButton,
                    status === "taken" && styles.timeTaken,
                    status === "pause" && styles.timePause,
                    status === "outside" && styles.timeOutside,
                    isBookable && selectedTime === time && styles.timeSelected
                  ]}
                  disabled={!isBookable}
                  onPress={() => setSelectedTime(time)}
                >
                  <Text style={[
                    styles.timeText,
                    status === "taken" && styles.timeTextTaken,
                    status === "pause" && styles.timeTextPause,
                    status === "outside" && styles.timeTextOutside,
                    isBookable && selectedTime === time && styles.timeTextSelected
                  ]}>{time}</Text>
                  <Text style={[
                    styles.timeLabel,
                    status === "taken" && styles.timeLabelTaken,
                    status === "pause" && styles.timeLabelPause,
                    status === "outside" && styles.timeLabelOutside,
                  ]}>{statusLabels[status] || status}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      )}

      {selectedTime && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Motif de consultation</Text>
          <TextInput
            style={styles.reasonInput}
            value={reason}
            onChangeText={setReason}
            placeholder="Décrivez votre motif..."
            multiline
          />
        </View>
      )}

      <TouchableOpacity
        style={[styles.bookButton, (!selectedTime || !reason.trim()) && styles.bookButtonDisabled]}
        onPress={handleBooking}
        disabled={!selectedTime || !reason.trim()}
      >
        <Text style={styles.bookButtonText}>
          {selectedTime && reason.trim() ? `Prendre rendez-vous • ${selectedTime}` : selectedTime ? "Ajoutez un motif" : "Sélectionnez un créneau"}
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  loadingContainer: { flex: 1, justifyContent: "center", alignItems: "center" },
  header: { padding: 20, alignItems: "center", paddingTop: 40 },
  backButton: { position: "absolute", top: 40, left: 20, width: 40, height: 40, justifyContent: "center", alignItems: "center" },
  backText: { fontSize: 24 },
  avatar: { width: 100, height: 100, borderRadius: 50, marginBottom: 12 },
  avatarPlaceholder: { width: 100, height: 100, borderRadius: 50, backgroundColor: "#E11D48", justifyContent: "center", alignItems: "center", marginBottom: 12 },
  avatarText: { color: "#fff", fontSize: 40, fontWeight: "bold" },
  name: { fontSize: 22, fontWeight: "bold" },
  speciality: { fontSize: 16, color: "#E11D48", marginTop: 4 },
  ratingRow: { flexDirection: "row", marginTop: 8, gap: 16, alignItems: "center" },
  ratingContainer: { flexDirection: "row", alignItems: "center", gap: 4 },
  rating: { fontSize: 14 },
  experience: { fontSize: 14 },
  actions: { flexDirection: "row", padding: 16, gap: 12 },
  actionButton: { flex: 1, padding: 14, borderRadius: 12, alignItems: "center", flexDirection: "row", justifyContent: "center", gap: 8, elevation: 2 },
  actionText: { fontSize: 14, fontWeight: "600" },
  infoRow: { flexDirection: "row", paddingHorizontal: 16, gap: 12 },
  infoCard: { flex: 1, padding: 16, borderRadius: 12, alignItems: "center" },
  infoText: { fontSize: 12, marginTop: 4 },
  section: { padding: 20 },
  sectionTitle: { fontSize: 18, fontWeight: "bold", marginBottom: 12 },
  about: { fontSize: 14, lineHeight: 20 },
  daysScroll: { marginTop: 8 },
  dayButton: { padding: 12, borderRadius: 12, marginRight: 8, alignItems: "center", minWidth: 50 },
  dayButtonActive: { backgroundColor: "#E11D48" },
  dayButtonUnavailable: { opacity: 0.4 },
  dayText: { fontSize: 12 },
  dayTextActive: { color: "#fff" },
  dayTextUnavailable: { color: "#999" },
  dayNum: { fontSize: 18, fontWeight: "bold", marginTop: 4 },
  dayNumActive: { color: "#fff" },
  dayNumUnavailable: { color: "#999" },
  timeGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  timeButton: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 10, borderWidth: 1, alignItems: "center", minWidth: 80 },
  timeTaken: { backgroundColor: "#f0f0f0", borderColor: "#ddd" },
  timePause: { backgroundColor: "#fef3c7", borderColor: "#fcd34d" },
  timeOutside: { backgroundColor: "#f5f5f5", borderColor: "#e0e0e0" },
  timeSelected: { backgroundColor: "#E11D48", borderColor: "#E11D48" },
  timeText: { fontSize: 14, fontWeight: "600" },
  timeTextTaken: { color: "#999", textDecorationLine: "line-through" },
  timeTextPause: { color: "#92400e" },
  timeTextOutside: { color: "#bbb" },
  timeTextSelected: { color: "#fff" },
  timeLabel: { fontSize: 10, marginTop: 2 },
  timeLabelTaken: { color: "#999" },
  timeLabelPause: { color: "#92400e" },
  timeLabelOutside: { color: "#bbb" },
  reasonInput: { padding: 16, borderRadius: 12, fontSize: 14, minHeight: 100, textAlignVertical: "top", borderWidth: 1 },
  bookButton: { backgroundColor: "#E11D48", margin: 20, padding: 16, borderRadius: 12, alignItems: "center" },
  bookButtonDisabled: { backgroundColor: "#ccc" },
  bookButtonText: { color: "#fff", fontSize: 16, fontWeight: "600" },
  locationRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 8 },
  locationText: { fontSize: 14, color: "#1a1a1a" },
  itineraryButton: { backgroundColor: "#10B981", padding: 14, borderRadius: 12, flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 8, marginTop: 12 },
  itineraryText: { color: "#fff", fontSize: 16, fontWeight: "600" },
});