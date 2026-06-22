import React, { useState, useEffect, useMemo } from "react";
import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity, Image, ActivityIndicator, Linking, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";
import { useAuth } from "../contexts/AuthContext";
import ApiService from "../services/api";

interface Doctor {
  id: number;
  name: string;
  photo_url?: string;
  speciality?: string;
  experience?: string;
  location?: string;
  price?: number;
  rating?: number;
  reviews_count?: number;
  hospital_name?: string;
  address?: string;
  doctor_city?: string;
  distance?: number;
  latitude?: number;
  longitude?: number;
}

export default function SearchDoctorsScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { user } = useAuth();
  
  const [allDoctors, setAllDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchInput, setSearchInput] = useState("");
  const [userLocation, setUserLocation] = useState<{quartier?: string; commune?: string; city?: string}>({});

  const specialtyParam = (route.params?.specialty || "") as string;

  const loadDoctors = async () => {
    try {
      setLoading(true);
      const data = await ApiService.getDoctors(undefined, undefined);
      const profile = await ApiService.getProfile();
      console.log("Profile for location:", profile);
      if (profile) {
        setUserLocation({
          quartier: profile.quartier || "",
          commune: profile.commune || "",
          city: profile.city || ""
        });
        console.log("User location set:", profile.quartier, profile.commune, profile.city);
      }
      setAllDoctors(data || []);
    } catch (error) {
      console.error("Error loading doctors:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (specialtyParam) {
      setSearchInput(specialtyParam);
    } else {
      setSearchInput("");
    }
    loadDoctors();
  }, [specialtyParam]);

  const filteredDoctors = useMemo(() => {
    if (!allDoctors || allDoctors.length === 0) return [];
    if (!searchInput || searchInput.trim() === "") return allDoctors;
    
    const search = searchInput.toLowerCase().trim();
    
    return allDoctors.filter(doctor => {
      const doctorSpecialty = (doctor.speciality || "").toLowerCase().trim();
      const doctorName = (doctor.name || "").toLowerCase().trim();
      const doctorLocation = (doctor.location || "").toLowerCase().trim();
      
      return doctorName.includes(search) || doctorSpecialty.includes(search) || doctorLocation.includes(search);
    });
  }, [allDoctors, searchInput]);

  const clearFilter = () => {
    setSearchInput("");
    navigation.setParams({ specialty: null });
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Rechercher un médecin</Text>
        <View style={styles.searchContainer}>
          <Ionicons name="search-outline" size={20} color="#666" style={styles.searchIcon} />
          <TextInput 
            style={styles.searchInput} 
            placeholder="Nom, spécialité, ville..." 
            value={searchInput}
            onChangeText={setSearchInput}
          />
        </View>
        {searchInput && specialtyParam && (
          <View style={styles.filterBadge}>
            <Text style={styles.filterText}>{specialtyParam}</Text>
            <TouchableOpacity onPress={clearFilter}>
              <Ionicons name="close-circle" size={18} color="#E11D48" />
            </TouchableOpacity>
          </View>
        )}
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#E11D48" />
          <Text style={styles.loadingText}>Chargement...</Text>
        </View>
      ) : filteredDoctors.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>Aucun médecin trouvé</Text>
        </View>
      ) : (
        <ScrollView style={styles.list}>
          {filteredDoctors.some(d => d.distance != null) && (
            <View style={styles.sectionHeader}>
              <Ionicons name="navigate" size={16} color="#10B981" />
              <Text style={styles.sectionHeaderText}>Plus proche de vous</Text>
            </View>
          )}
          {filteredDoctors.map((doctor) => (
            <TouchableOpacity
              key={doctor.id}
              style={styles.doctorCard}
              onPress={() => navigation.navigate("DoctorProfile", { 
                  id: doctor.id.toString()
                })}
            >
              <View style={styles.cardTop}>
                {doctor.photo_url ? (
                  <Image source={{ uri: doctor.photo_url }} style={styles.avatar} />
                ) : (
                  <View style={styles.avatarPlaceholder}>
                    <Text style={styles.avatarText}>{doctor.name?.charAt(0) || "?"}</Text>
                  </View>
                )}
                <View style={styles.cardInfo}>
                  <Text style={styles.doctorName}>{doctor.name}</Text>
                  <Text style={styles.doctorSpeciality}>{doctor.speciality || "Médecin"}</Text>
                  <View style={styles.badgesRow}>
                    {doctor.distance != null && (
                      <View style={styles.distanceBadge}>
                        <Ionicons name="navigate" size={11} color="#10B981" />
                        <Text style={styles.distanceBadgeText}>{doctor.distance} km</Text>
                      </View>
                    )}
                    {doctor.rating != null && doctor.rating > 0 && (
                      <View style={styles.ratingBadge}>
                        <Ionicons name="star" size={11} color="#F59E0B" />
                        <Text style={styles.ratingBadgeText}>{doctor.rating.toFixed(1)}</Text>
                      </View>
                    )}
                    {doctor.reviews_count != null && doctor.reviews_count > 0 && (
                      <Text style={styles.reviewsCount}>({doctor.reviews_count})</Text>
                    )}
                  </View>
                </View>
              </View>
              <View style={styles.cardDetails}>
                {doctor.hospital_name && (
                  <View style={styles.detailRow}>
                    <Ionicons name="business-outline" size={14} color="#E11D48" />
                    <Text style={styles.detailText} numberOfLines={1}>{doctor.hospital_name}</Text>
                  </View>
                )}
                {doctor.doctor_city && (
                  <View style={styles.detailRow}>
                    <Ionicons name="location-outline" size={14} color="#666" />
                    <Text style={styles.detailText} numberOfLines={1}>{doctor.doctor_city}</Text>
                  </View>
                )}
                {!doctor.hospital_name && !doctor.address && !doctor.doctor_city && (
                  <View style={styles.detailRow}>
                    <Ionicons name="location-outline" size={14} color="#999" />
                    <Text style={[styles.detailText, { color: "#999" }]}>Adresse non définie</Text>
                  </View>
                )}
              </View>
              <View style={styles.cardFooter}>
                {doctor.price && (
                  <View style={styles.priceBadge}>
                    <Text style={styles.priceText}>{doctor.price} FCA</Text>
                  </View>
                )}
                {(doctor.address || doctor.hospital_name) && (
                  <TouchableOpacity 
                    style={styles.addressButton}
                    onPress={() => {
                      const origin = userLocation.quartier || userLocation.commune || userLocation.city || "";
                      const destination = doctor.hospital_name || doctor.address || "";
                      if (!origin) {
                        Alert.alert("Info", "Veuillez d'abord définir votre quartier dans Ma position");
                        return;
                      }
                      const url = `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(origin)}&destination=${encodeURIComponent(destination)}`;
                      Linking.openURL(url).catch(() => {});
                    }}
                  >
                    <Ionicons name="navigate" size={14} color="#fff" />
                    <Text style={styles.itineraryText}>Itinéraire</Text>
                  </TouchableOpacity>
                )}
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
  header: { padding: 20, paddingTop: 50, backgroundColor: "#fff" },
  title: { fontSize: 24, fontWeight: "bold", marginBottom: 16, color: "#1a1a1a" },
  searchContainer: { flexDirection: "row", alignItems: "center", backgroundColor: "#f5f5f5", borderRadius: 12 },
  searchIcon: { marginLeft: 16 },
  searchInput: { flex: 1, padding: 16, fontSize: 16 },
  filterBadge: { flexDirection: "row", alignItems: "center", backgroundColor: "#E11D48", paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, marginTop: 10, gap: 6 },
  filterText: { color: "#fff", fontSize: 14, fontWeight: "600" },
  loadingContainer: { flex: 1, justifyContent: "center", alignItems: "center" },
  loadingText: { marginTop: 10, color: "#666" },
  emptyContainer: { flex: 1, justifyContent: "center", alignItems: "center", paddingTop: 50 },
  emptyText: { fontSize: 16, color: "#666" },
  sectionHeader: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 12, paddingHorizontal: 4 },
  sectionHeaderText: { fontSize: 14, fontWeight: "600", color: "#10B981" },
  list: { padding: 16 },
  doctorCard: { backgroundColor: "#fff", borderRadius: 16, marginBottom: 14, padding: 16, elevation: 2 },
  cardTop: { flexDirection: "row", alignItems: "center" },
  avatar: { width: 56, height: 56, borderRadius: 28 },
  avatarPlaceholder: { width: 56, height: 56, borderRadius: 28, backgroundColor: "#E11D48", justifyContent: "center", alignItems: "center" },
  avatarText: { color: "#fff", fontSize: 22, fontWeight: "bold" },
  cardInfo: { flex: 1, marginLeft: 12 },
  doctorName: { fontSize: 17, fontWeight: "700", color: "#1a1a1a" },
  doctorSpeciality: { fontSize: 14, color: "#E11D48", marginTop: 2 },
  badgesRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 6, flexWrap: "wrap" },
  distanceBadge: { flexDirection: "row", alignItems: "center", gap: 3, backgroundColor: "#d1fae5", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  distanceBadgeText: { fontSize: 12, color: "#10B981", fontWeight: "700" },
  ratingBadge: { flexDirection: "row", alignItems: "center", gap: 3 },
  ratingBadgeText: { fontSize: 12, color: "#666", fontWeight: "600" },
  reviewsCount: { fontSize: 11, color: "#999" },
  cardDetails: { marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: "#f0f0f0", gap: 6 },
  detailRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  detailText: { fontSize: 13, color: "#444", flex: 1 },
  cardFooter: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 10 },
  priceBadge: { backgroundColor: "#FEE2E2", paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  priceText: { fontSize: 14, fontWeight: "700", color: "#E11D48" },
  addressButton: { backgroundColor: "#10B981", paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8, flexDirection: "row", alignItems: "center", gap: 4 },
  itineraryText: { fontSize: 13, color: "#fff", fontWeight: "600" },
});