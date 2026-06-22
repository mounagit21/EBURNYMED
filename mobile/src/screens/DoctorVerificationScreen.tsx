import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  Alert,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as ImagePicker from "expo-image-picker";
import ApiService from "../services/api";
import { useAuth } from "../contexts/AuthContext";

type Step = "license" | "cni" | "selfie" | "done";

export default function DoctorVerificationScreen() {
  const { refreshUser } = useAuth();
  const [step, setStep] = useState<Step>("license");
  const [licenseNumber, setLicenseNumber] = useState("");
  const [cniRectoUri, setCniRectoUri] = useState<string | null>(null);
  const [cniVersoUri, setCniVersoUri] = useState<string | null>(null);
  const [selfieUri, setSelfieUri] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);

  const pickImage = async (): Promise<string | null> => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
      base64: false,
    });
    if (!result.canceled && result.assets[0]) {
      return result.assets[0].uri;
    }
    return null;
  };

  const takePhoto = async (): Promise<string | null> => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      Alert.alert("Permission refusée", "Autorisez l'accès à l'appareil photo dans les paramètres.");
      return null;
    }
    const result = await ImagePicker.launchCameraAsync({
      quality: 0.8,
      base64: false,
    });
    if (!result.canceled && result.assets[0]) {
      return result.assets[0].uri;
    }
    return null;
  };

  const uploadImage = async (uri: string): Promise<string> => {
    setUploading(true);
    try {
      const response = await ApiService.uploadMedia(uri, "image");
      return response.url;
    } finally {
      setUploading(false);
    }
  };

  const handleNextFromLicense = () => {
    if (!licenseNumber.trim()) {
      Alert.alert("Champ requis", "Veuillez saisir votre numéro d'ordre de médecin.");
      return;
    }
    setStep("cni");
  };

  const handleCniRecto = async () => {
    const uri = await pickImage();
    if (uri) setCniRectoUri(uri);
  };

  const handleCniVerso = async () => {
    const uri = await pickImage();
    if (uri) setCniVersoUri(uri);
  };

  const handleNextFromCni = () => {
    if (!cniRectoUri || !cniVersoUri) {
      Alert.alert("Champs requis", "Veuillez uploader le recto et le verso de votre CNI.");
      return;
    }
    setStep("selfie");
  };

  const handleTakeSelfie = async () => {
    const uri = await takePhoto();
    if (uri) setSelfieUri(uri);
  };

  const handleSubmit = async () => {
    if (!selfieUri) {
      Alert.alert("Champ requis", "Veuillez prendre un selfie.");
      return;
    }

    setSubmitting(true);
    try {
      const [cniRectoUrl, cniVersoUrl, selfieUrl] = await Promise.all([
        uploadImage(cniRectoUri!),
        uploadImage(cniVersoUri!),
        uploadImage(selfieUri),
      ]);

      await ApiService.submitVerification({
        licenseNumber: licenseNumber.trim(),
        cniRectoUrl,
        cniVersoUrl,
        selfieUrl,
      });

      setStep("done");
      await refreshUser();
    } catch (error: any) {
      Alert.alert("Erreur", error.message || "Une erreur est survenue lors de la soumission.");
    } finally {
      setSubmitting(false);
    }
  };

  const renderStepIndicator = () => (
    <View style={styles.stepIndicator}>
      {["license", "cni", "selfie"].map((s, i) => {
        const currentIndex = ["license", "cni", "selfie"].indexOf(step);
        const isActive = i <= currentIndex;
        const isCurrent = step === s;
        return (
          <View key={s} style={styles.stepRow}>
            <View
              style={[
                styles.stepDot,
                isActive && styles.stepDotActive,
                isCurrent && styles.stepDotCurrent,
              ]}
            >
              <Text style={[styles.stepDotText, isActive && styles.stepDotTextActive]}>
                {i + 1}
              </Text>
            </View>
            {i < 2 && (
              <View style={[styles.stepLine, isActive && styles.stepLineActive]} />
            )}
          </View>
        );
      })}
    </View>
  );

  if (step === "done") {
    return (
      <LinearGradient colors={["#fce4ec", "#ffffff", "#e8f5e9"]} style={styles.container}>
        <ScrollView contentContainerStyle={styles.doneContainer}>
          <View style={styles.doneIcon}>
            <Ionicons name="checkmark-circle" size={80} color="#10B981" />
          </View>
          <Text style={styles.doneTitle}>Documents soumis !</Text>
          <Text style={styles.doneText}>
            Vos documents ont été soumis. Votre compte est en cours de vérification.
          </Text>
          <Text style={styles.doneSubtext}>
            Vous serez notifié dès que votre compte sera vérifié.{"\n"}Cette opération peut prendre jusqu'à 48h.
          </Text>
        </ScrollView>
      </LinearGradient>
    );
  }

  return (
    <LinearGradient colors={["#fce4ec", "#ffffff", "#e8f5e9"]} style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>Vérification de compte</Text>
        <Text style={styles.subtitle}>
          Pour pouvoir recevoir des consultations, vous devez soumettre vos justificatifs professionnels.
        </Text>

        {renderStepIndicator()}

        {/* Étape 1 : Numéro d'ordre */}
        {step === "license" && (
          <View style={styles.stepContent}>
            <Text style={styles.stepTitle}>Numéro d'ordre</Text>
            <Text style={styles.stepDescription}>
              Saisissez votre numéro d'ordre de médecin délivré par le Conseil National de l'Ordre des Médecins.
            </Text>
            <TextInput
              style={styles.input}
              placeholder="Ex : 12345/CM"
              placeholderTextColor="#94a3b8"
              value={licenseNumber}
              onChangeText={setLicenseNumber}
              autoCapitalize="characters"
            />
            <TouchableOpacity style={styles.primaryButton} onPress={handleNextFromLicense}>
              <Text style={styles.primaryButtonText}>Suivant</Text>
              <Ionicons name="arrow-forward" size={20} color="#fff" />
            </TouchableOpacity>
          </View>
        )}

        {/* Étape 2 : CNI */}
        {step === "cni" && (
          <View style={styles.stepContent}>
            <Text style={styles.stepTitle}>Carte Nationale d'Identité</Text>
            <Text style={styles.stepDescription}>
              Uploader votre CNI recto et verso.
            </Text>

            <TouchableOpacity style={styles.uploadBox} onPress={handleCniRecto}>
              {uploading && !cniRectoUri ? (
                <ActivityIndicator size="small" color="#E11D48" />
              ) : cniRectoUri ? (
                <>
                  <Image source={{ uri: cniRectoUri }} style={styles.uploadPreview} />
                  <Ionicons name="checkmark-circle" size={24} color="#10B981" style={styles.uploadCheck} />
                </>
              ) : (
                <>
                  <Ionicons name="document-outline" size={32} color="#E11D48" />
                  <Text style={styles.uploadText}>Recto de la CNI</Text>
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity style={styles.uploadBox} onPress={handleCniVerso}>
              {uploading && !cniVersoUri ? (
                <ActivityIndicator size="small" color="#E11D48" />
              ) : cniVersoUri ? (
                <>
                  <Image source={{ uri: cniVersoUri }} style={styles.uploadPreview} />
                  <Ionicons name="checkmark-circle" size={24} color="#10B981" style={styles.uploadCheck} />
                </>
              ) : (
                <>
                  <Ionicons name="document-outline" size={32} color="#E11D48" />
                  <Text style={styles.uploadText}>Verso de la CNI</Text>
                </>
              )}
            </TouchableOpacity>

            <View style={styles.buttonRow}>
              <TouchableOpacity
                style={styles.secondaryButton}
                onPress={() => setStep("license")}
              >
                <Ionicons name="arrow-back" size={20} color="#E11D48" />
                <Text style={styles.secondaryButtonText}>Retour</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.primaryButton, styles.primaryButtonFlex]}
                onPress={handleNextFromCni}
              >
                <Text style={styles.primaryButtonText}>Suivant</Text>
                <Ionicons name="arrow-forward" size={20} color="#fff" />
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Étape 3 : Selfie */}
        {step === "selfie" && (
          <View style={styles.stepContent}>
            <Text style={styles.stepTitle}>Selfie en temps réel</Text>
            <Text style={styles.stepDescription}>
              Prenez un selfie pour confirmer votre identité. Assurez-vous d'avoir un éclairage suffisant.
            </Text>

            <TouchableOpacity style={styles.selfieBox} onPress={handleTakeSelfie}>
              {selfieUri ? (
                <>
                  <Image source={{ uri: selfieUri }} style={styles.selfiePreview} />
                  <TouchableOpacity style={styles.retakeButton} onPress={handleTakeSelfie}>
                    <Ionicons name="camera-reverse" size={20} color="#fff" />
                    <Text style={styles.retakeText}>Reprendre</Text>
                  </TouchableOpacity>
                </>
              ) : (
                <>
                  <View style={styles.selfieIconContainer}>
                    <Ionicons name="camera" size={48} color="#E11D48" />
                  </View>
                  <Text style={styles.selfieButtonText}>Prendre un selfie</Text>
                </>
              )}
            </TouchableOpacity>

            <View style={styles.buttonRow}>
              <TouchableOpacity
                style={styles.secondaryButton}
                onPress={() => setStep("cni")}
              >
                <Ionicons name="arrow-back" size={20} color="#E11D48" />
                <Text style={styles.secondaryButtonText}>Retour</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.primaryButton,
                  styles.primaryButtonFlex,
                  (!selfieUri || submitting) && styles.buttonDisabled,
                ]}
                onPress={handleSubmit}
                disabled={!selfieUri || submitting}
              >
                {submitting ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <>
                    <Text style={styles.primaryButtonText}>Soumettre</Text>
                    <Ionicons name="checkmark" size={20} color="#fff" />
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>
        )}
      </ScrollView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 24, paddingTop: 60, paddingBottom: 40 },
  title: { fontSize: 26, fontWeight: "bold", color: "#1a1a1a", marginBottom: 8 },
  subtitle: { fontSize: 15, color: "#666", lineHeight: 22, marginBottom: 32 },

  // Step indicator
  stepIndicator: { flexDirection: "row", justifyContent: "center", alignItems: "center", marginBottom: 32 },
  stepRow: { flexDirection: "row", alignItems: "center" },
  stepDot: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#f1f5f9",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "#e2e8f0",
  },
  stepDotActive: { backgroundColor: "#E11D48", borderColor: "#E11D48" },
  stepDotCurrent: { borderColor: "#E11D48" },
  stepDotText: { fontSize: 14, fontWeight: "700", color: "#94a3b8" },
  stepDotTextActive: { color: "#fff" },
  stepLine: { width: 40, height: 2, backgroundColor: "#e2e8f0", marginHorizontal: 8 },
  stepLineActive: { backgroundColor: "#E11D48" },

  // Step content
  stepContent: {},
  stepTitle: { fontSize: 20, fontWeight: "bold", color: "#1a1a1a", marginBottom: 8 },
  stepDescription: { fontSize: 14, color: "#666", lineHeight: 20, marginBottom: 24 },

  // Input
  input: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: "#1a1a1a",
    marginBottom: 24,
  },

  // Buttons
  buttonRow: { flexDirection: "row", gap: 12, marginTop: 8 },
  primaryButton: {
    backgroundColor: "#E11D48",
    padding: 16,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  primaryButtonFlex: { flex: 1 },
  primaryButtonText: { color: "#fff", fontSize: 16, fontWeight: "600" },
  secondaryButton: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E11D48",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  secondaryButtonText: { color: "#E11D48", fontSize: 16, fontWeight: "600" },
  buttonDisabled: { opacity: 0.5 },

  // Upload boxes
  uploadBox: {
    backgroundColor: "#fff",
    borderWidth: 2,
    borderColor: "#e2e8f0",
    borderStyle: "dashed",
    borderRadius: 12,
    padding: 20,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
    minHeight: 120,
  },
  uploadText: { color: "#E11D48", fontSize: 14, fontWeight: "600", marginTop: 8 },
  uploadPreview: { width: "100%", height: 150, borderRadius: 8 },
  uploadCheck: { position: "absolute", top: 8, right: 8 },

  // Selfie
  selfieBox: {
    backgroundColor: "#fff",
    borderWidth: 2,
    borderColor: "#e2e8f0",
    borderStyle: "dashed",
    borderRadius: 16,
    padding: 24,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 24,
    minHeight: 200,
  },
  selfieIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "rgba(225, 29, 72, 0.1)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  selfieButtonText: { color: "#E11D48", fontSize: 16, fontWeight: "600" },
  selfiePreview: { width: "100%", height: 250, borderRadius: 12 },
  retakeButton: {
    position: "absolute",
    bottom: 12,
    alignSelf: "center",
    backgroundColor: "rgba(0,0,0,0.6)",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  retakeText: { color: "#fff", fontSize: 14, fontWeight: "600" },

  // Done screen
  doneContainer: { flex: 1, justifyContent: "center", alignItems: "center", padding: 40 },
  doneIcon: { marginBottom: 20 },
  doneTitle: { fontSize: 24, fontWeight: "bold", color: "#1a1a1a", marginBottom: 12 },
  doneText: { fontSize: 16, color: "#666", textAlign: "center", lineHeight: 24, marginBottom: 12 },
  doneSubtext: { fontSize: 14, color: "#94a3b8", textAlign: "center", lineHeight: 20 },
});
