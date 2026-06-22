import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, TextInput, Modal, Alert, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../contexts/AuthContext";
import { useNavigation } from "@react-navigation/native";
import * as ImagePicker from "expo-image-picker";
import ApiService from "../services/api";

const menuItems = [
  { title: "Ma localisation", icon: "location-outline" as const, action: "location" },
  { title: "Paiements", icon: "card-outline" as const, action: "payments" },
  { title: "Notifications", icon: "notifications-outline" as const, action: "notifications" },
  { title: "Sécurité", icon: "lock-closed-outline" as const, action: "security" },
  { title: "Aide & Support", icon: "help-circle-outline" as const, action: "help" },
];

export default function ProfileScreen() {
  const navigation = useNavigation<any>();
  const { user, logout, updateProfile, deleteAccount, isLoading: authLoading } = useAuth();
  const [showEditModal, setShowEditModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [nextAppointment, setNextAppointment] = useState<any>(null);
  const [loadingAppointment, setLoadingAppointment] = useState(false);
  const [editData, setEditData] = useState({
    name: user?.name || "",
    phone: user?.phone || "",
    photoUrl: user?.photo_url || "",
    email: user?.email || "",
  });

  const handleLogout = () => {
    logout();
  };

  const handleDeleteAccount = async () => {
    try {
      setDeleting(true);
      await deleteAccount();
    } catch (error: any) {
      Alert.alert("Erreur", error.message || "Erreur lors de la suppression");
    } finally {
      setDeleting(false);
      setShowDeleteModal(false);
    }
  };

  const handleMenuPress = (action: string) => {
    if (action === "payments") {
      navigation.navigate("Payment");
    } else if (action === "location") {
      if (user?.role === "medecin") {
        navigation.navigate("DoctorLocation");
      } else {
        navigation.navigate("PatientLocation");
      }
    } else if (action === "help") {
      navigation.navigate("Support");
    } else if (action === "security") {
      navigation.navigate("ForgotPasswordEmail");
    } else if (action === "notifications") {
      Alert.alert("Notifications", "Les notifications sont gérées par le système.");
    }
  };

  useEffect(() => {
    if (!authLoading && user?.role === "patient") {
      loadNextAppointment();
    }
  }, [user, authLoading]);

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

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission refusée", "Veuillez autoriser l'accès à la galerie photo.");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setEditData({ ...editData, photoUrl: result.assets[0].uri });
    }
  };

  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission refusée", "Veuillez autoriser l'accès à la caméra.");
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setEditData({ ...editData, photoUrl: result.assets[0].uri });
    }
  };

  const handleSaveProfile = async () => {
    if (!editData.name.trim()) {
      Alert.alert("Erreur", "Le nom ne peut pas être vide.");
      return;
    }
    if (!editData.email.trim()) {
      Alert.alert("Erreur", "L'email ne peut pas être vide.");
      return;
    }
    try {
      setLoading(true);
      
      let photoToSave = editData.photoUrl;
      
      if (photoToSave && (photoToSave.startsWith("file://") || photoToSave.startsWith("/"))) {
        try {
          const uploadResult = await ApiService.uploadMedia(photoToSave, "image");
          photoToSave = uploadResult.url;
        } catch (uploadError) {
          console.error("Photo upload error:", uploadError);
        }
      }
      
      await updateProfile({
        name: editData.name.trim(),
        phone: editData.phone.trim() || undefined,
        photoUrl: photoToSave || undefined,
        email: editData.email.trim() || undefined,
      });
      setShowEditModal(false);
      Alert.alert("Succès", "Profil mis à jour avec succès.");
    } catch (error: any) {
      Alert.alert("Erreur", error.message || "Erreur lors de la mise à jour.");
    } finally {
      setLoading(false);
    }
  };

  const roleLabel = user?.role === "medecin" ? "Médecin" : user?.role === "admin" ? "Admin" : "Patient";

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.avatarContainer}>
          {user?.photo_url ? (
            <Image source={{ uri: user.photo_url }} style={styles.avatar} />
          ) : (
            <View style={styles.avatarPlaceholder}>
              <Text style={styles.avatarText}>{user?.name?.charAt(0) || "?"}</Text>
            </View>
          )}
          <TouchableOpacity style={styles.editPhotoButton} onPress={() => setShowEditModal(true)}>
            <Ionicons name="camera" size={16} color="#fff" />
          </TouchableOpacity>
        </View>
        <Text style={styles.name}>{user?.name || "Utilisateur"}</Text>
        <Text style={styles.role}>{roleLabel}</Text>
        <Text style={styles.email}>{user?.email}</Text>
        {user?.speciality && (
          <Text style={styles.speciality}>{user.speciality}</Text>
        )}
        <TouchableOpacity style={styles.modifyButton} onPress={() => setShowEditModal(true)}>
          <Ionicons name="create-outline" size={16} color="#E11D48" />
          <Text style={styles.modifyButtonText}>Modifier mon profil</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        {menuItems.map((item, index) => (
          <TouchableOpacity key={index} style={styles.menuItem} onPress={() => handleMenuPress(item.action)}>
            <Ionicons name={item.icon} size={22} color="#E11D48" style={styles.menuIcon} />
            <Text style={styles.menuText}>{item.title}</Text>
            <Ionicons name="chevron-forward" size={20} color="#999" />
          </TouchableOpacity>
        ))}
      </View>

      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
        <Ionicons name="log-out-outline" size={20} color="#DC2626" />
        <Text style={styles.logoutText}>Déconnexion</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.deleteButton} onPress={() => setShowDeleteModal(true)}>
        <Ionicons name="trash-outline" size={20} color="#DC2626" />
        <Text style={styles.deleteButtonText}>Supprimer mon compte</Text>
      </TouchableOpacity>

      <Modal visible={showEditModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Modifier mon profil</Text>
              <TouchableOpacity onPress={() => setShowEditModal(false)}>
                <Ionicons name="close" size={24} color="#666" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              <View style={styles.photoSection}>
                <TouchableOpacity onPress={pickImage} style={styles.photoButton}>
                  {editData.photoUrl ? (
                    <Image source={{ uri: editData.photoUrl }} style={styles.modalAvatar} />
                  ) : (
                    <View style={styles.modalAvatarPlaceholder}>
                      <Ionicons name="camera" size={30} color="#999" />
                    </View>
                  )}
                  <View style={styles.photoOverlay}>
                    <Ionicons name="image-outline" size={20} color="#fff" />
                  </View>
                </TouchableOpacity>
                <View style={styles.photoActions}>
                  <TouchableOpacity style={styles.photoAction} onPress={pickImage}>
                    <Ionicons name="images-outline" size={20} color="#E11D48" />
                    <Text style={styles.photoActionText}>Galerie</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.photoAction} onPress={takePhoto}>
                    <Ionicons name="camera-outline" size={20} color="#E11D48" />
                    <Text style={styles.photoActionText}>Caméra</Text>
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Nom complet</Text>
                <TextInput
                  style={styles.input}
                  value={editData.name}
                  onChangeText={(text) => setEditData({ ...editData, name: text })}
                  placeholder="Votre nom"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Téléphone</Text>
                <TextInput
                  style={styles.input}
                  value={editData.phone}
                  onChangeText={(text) => setEditData({ ...editData, phone: text })}
                  placeholder="Votre numéro de téléphone"
                  keyboardType="phone-pad"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Email</Text>
                <TextInput
                  style={styles.input}
                  value={editData.email}
                  onChangeText={(text) => setEditData({ ...editData, email: text })}
                  placeholder="email@exemple.com"
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>
            </ScrollView>

            <TouchableOpacity 
              style={[styles.saveButton, loading && styles.saveButtonDisabled]} 
              onPress={handleSaveProfile}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <>
                  <Ionicons name="checkmark" size={20} color="#fff" />
                  <Text style={styles.saveButtonText}>Enregistrer</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal visible={showDeleteModal} animationType="fade" transparent>
        <View style={styles.deleteModalOverlay}>
          <View style={styles.deleteModalContent}>
            <View style={styles.deleteModalIcon}>
              <Ionicons name="warning" size={40} color="#E11D48" />
            </View>
            <Text style={styles.deleteModalTitle}>Supprimer votre compte ?</Text>
            <Text style={styles.deleteModalText}>
              Cette action est irréversible. Toutes vos données personnelles, rendez-vous et messages seront définitivement supprimés.
            </Text>
            <View style={styles.deleteModalActions}>
              <TouchableOpacity
                style={styles.deleteModalCancel}
                onPress={() => setShowDeleteModal(false)}
                disabled={deleting}
              >
                <Text style={styles.deleteModalCancelText}>Non</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.deleteModalConfirm, deleting && styles.deleteModalConfirmDisabled]}
                onPress={handleDeleteAccount}
                disabled={deleting}
              >
                {deleting ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text style={styles.deleteModalConfirmText}>Oui, supprimer</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f8f9fa" },
  header: { alignItems: "center", padding: 30, paddingTop: 60, backgroundColor: "#fff" },
  avatarContainer: { position: "relative", marginBottom: 12 },
  avatar: { width: 80, height: 80, borderRadius: 40 },
  avatarPlaceholder: { width: 80, height: 80, borderRadius: 40, backgroundColor: "#E11D48", justifyContent: "center", alignItems: "center" },
  avatarText: { color: "#fff", fontSize: 32, fontWeight: "bold" },
  editPhotoButton: { position: "absolute", bottom: 0, right: 0, width: 28, height: 28, borderRadius: 14, backgroundColor: "#E11D48", justifyContent: "center", alignItems: "center", borderWidth: 2, borderColor: "#fff" },
  name: { fontSize: 22, fontWeight: "bold" },
  role: { fontSize: 14, color: "#E11D48", marginTop: 4, textTransform: "capitalize" },
  email: { fontSize: 14, color: "#666", marginTop: 4 },
  speciality: { fontSize: 14, color: "#666", marginTop: 2 },
  modifyButton: { flexDirection: "row", alignItems: "center", marginTop: 12, paddingHorizontal: 16, paddingVertical: 8, backgroundColor: "#FEE2E2", borderRadius: 20, gap: 6 },
  nextAppointmentCard: { margin: 16, padding: 16, backgroundColor: "#fff", borderRadius: 12, borderLeftWidth: 4, borderLeftColor: "#E11D48" },
  nextAppointmentTitle: { fontSize: 14, fontWeight: "600", color: "#666", marginBottom: 12 },
  nextAppointmentContent: { flexDirection: "row", alignItems: "center", marginBottom: 12 },
  nextAppointmentDoctorPhoto: { width: 50, height: 50, borderRadius: 25 },
  nextAppointmentDoctorPhotoPlaceholder: { width: 50, height: 50, borderRadius: 25, backgroundColor: "#E11D48", justifyContent: "center", alignItems: "center" },
  nextAppointmentDoctorPhotoText: { color: "#fff", fontSize: 20, fontWeight: "bold" },
  nextAppointmentInfo: { marginLeft: 12, flex: 1 },
  nextAppointmentDoctorName: { fontSize: 16, fontWeight: "600" },
  nextAppointmentSpeciality: { fontSize: 13, color: "#666" },
  nextAppointmentDetails: { flexDirection: "row", flexWrap: "wrap", gap: 12, marginBottom: 12 },
  nextAppointmentDetail: { flexDirection: "row", alignItems: "center", gap: 4 },
  nextAppointmentDetailText: { fontSize: 13 },
  statusBadge: { alignSelf: "flex-start", paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12 },
  statusConfirmed: { backgroundColor: "#D1FAE5" },
  statusPending: { backgroundColor: "#FEF3C7" },
  statusBadgeText: { fontSize: 12, fontWeight: "600" },
  noAppointmentText: { fontSize: 14, color: "#999", fontStyle: "italic" },
  modifyButtonText: { color: "#E11D48", fontSize: 13, fontWeight: "500" },
  section: { padding: 16 },
  menuItem: { flexDirection: "row", alignItems: "center", padding: 16, borderRadius: 12, marginBottom: 8 },
  menuIcon: { marginRight: 12 },
  menuText: { flex: 1, fontSize: 16 },
  logoutButton: { margin: 16, marginBottom: 4, padding: 16, backgroundColor: "#FEE2E2", borderRadius: 12, alignItems: "center", flexDirection: "row", justifyContent: "center", gap: 8 },
  logoutText: { color: "#DC2626", fontSize: 16, fontWeight: "600" },
  deleteButton: { margin: 16, marginTop: 4, padding: 16, backgroundColor: "#FEE2E2", borderRadius: 12, alignItems: "center", flexDirection: "row", justifyContent: "center", gap: 8, borderWidth: 1, borderColor: "#DC2626" },
  deleteButtonText: { color: "#DC2626", fontSize: 16, fontWeight: "600" },
  deleteModalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "center", alignItems: "center", padding: 32 },
  deleteModalContent: { backgroundColor: "#fff", borderRadius: 24, padding: 32, alignItems: "center", width: "100%", maxWidth: 340 },
  deleteModalIcon: { width: 72, height: 72, borderRadius: 36, backgroundColor: "#FCE4EC", justifyContent: "center", alignItems: "center", marginBottom: 16 },
  deleteModalTitle: { fontSize: 20, fontWeight: "bold", color: "#1a1a1a", marginBottom: 12, textAlign: "center" },
  deleteModalText: { fontSize: 14, color: "#666", textAlign: "center", lineHeight: 20, marginBottom: 24 },
  deleteModalActions: { flexDirection: "row", gap: 12, width: "100%" },
  deleteModalCancel: { flex: 1, padding: 14, borderRadius: 12, backgroundColor: "#f5f5f5", alignItems: "center" },
  deleteModalCancelText: { fontSize: 16, fontWeight: "600", color: "#666" },
  deleteModalConfirm: { flex: 1, padding: 14, borderRadius: 12, backgroundColor: "#E11D48", alignItems: "center" },
  deleteModalConfirmDisabled: { opacity: 0.6 },
  deleteModalConfirmText: { fontSize: 16, fontWeight: "600", color: "#fff" },
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" },
  modalContent: { backgroundColor: "#fff", borderTopLeftRadius: 24, borderTopRightRadius: 24, height: "85%" },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 20, borderBottomWidth: 1, borderBottomColor: "#eee" },
  modalTitle: { fontSize: 18, fontWeight: "bold" },
  modalBody: { flex: 1, padding: 20 },
  photoSection: { alignItems: "center", marginBottom: 24 },
  photoButton: { position: "relative" },
  modalAvatar: { width: 100, height: 100, borderRadius: 50 },
  modalAvatarPlaceholder: { width: 100, height: 100, borderRadius: 50, backgroundColor: "#f5f5f5", justifyContent: "center", alignItems: "center" },
  photoOverlay: { position: "absolute", bottom: 0, right: 0, width: 36, height: 36, borderRadius: 18, backgroundColor: "#E11D48", justifyContent: "center", alignItems: "center", borderWidth: 3, borderColor: "#fff" },
  photoActions: { flexDirection: "row", marginTop: 16, gap: 24 },
  photoAction: { alignItems: "center", gap: 4 },
  photoActionText: { fontSize: 12, color: "#E11D48" },
  inputGroup: { marginBottom: 20 },
  inputLabel: { fontSize: 14, fontWeight: "600", marginBottom: 8 },
  input: { padding: 16, borderRadius: 12, fontSize: 16 },
  disabledInput: { padding: 16, borderRadius: 12 },
  disabledText: { fontSize: 16, color: "#999" },
  inputHint: { fontSize: 12, color: "#999", marginTop: 4 },
  saveButton: { backgroundColor: "#E11D48", margin: 20, padding: 16, borderRadius: 12, alignItems: "center", flexDirection: "row", justifyContent: "center", gap: 8 },
  saveButtonDisabled: { opacity: 0.6 },
  saveButtonText: { color: "#fff", fontSize: 16, fontWeight: "600" },
});