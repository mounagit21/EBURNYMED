import React, { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, Alert } from "react-native";
import { StackNavigationProp } from "@react-navigation/stack";
import { RootStackParamList } from "../navigation/AppNavigator";
import { Ionicons } from "@expo/vector-icons";
import api from "../services/api";

type Props = {
  navigation: StackNavigationProp<RootStackParamList, "Login">;
};

export default function ForgotPasswordEmailScreen({ navigation }: Props) {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSendCode = async () => {
    if (!email.trim()) {
      setError("Veuillez entrer votre email");
      return;
    }

    try {
      setError("");
      setLoading(true);
      const response = await api.requestPasswordReset(email);
      Alert.alert("Succès", "Un code de vérification a été envoyé à votre email", [
        { text: "OK", onPress: () => navigation.navigate("ForgotPasswordOTP" as any, { email }) }
      ]);
    } catch (e: any) {
      setError(e.response?.data?.error || "Erreur lors de l'envoi du code");
    } finally {
      setLoading(false);
    }
  };

  const isIOS = Platform.OS === "ios";

  return (
    <KeyboardAvoidingView style={styles.container} behavior={isIOS ? "padding" : "height"}>
      <View style={styles.headerBar}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#1a1a1a" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Mot de passe oublié</Text>
        <View style={styles.placeholder} />
      </View>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text style={styles.logo}>EBURNY MED</Text>
        </View>

        <View style={styles.form}>
          <Text style={styles.description}>
            Entrez votre adresse email et nous vous enverrons un code de vérification pour réinitialiser votre mot de passe.
          </Text>

          <Text style={styles.label}>Email</Text>
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            placeholder="email@exemple.com"
          />

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <TouchableOpacity 
            style={[styles.button, loading && styles.buttonDisabled]} 
            onPress={handleSendCode} 
            disabled={loading}
          >
            <Text style={styles.buttonText}>{loading ? "Envoi en cours..." : "Envoyer le code"}</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={styles.link}>Retour à la connexion</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  headerBar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingTop: 60, paddingBottom: 16, backgroundColor: "#fff", borderBottomWidth: 1, borderBottomColor: "#eee" },
  backButton: { padding: 8 },
  headerTitle: { fontSize: 18, fontWeight: "600", color: "#1a1a1a" },
  placeholder: { width: 40 },
  scrollContent: { flexGrow: 1, justifyContent: "center", padding: 20 },
  header: { alignItems: "center", marginBottom: 40 },
  logo: { fontSize: 28, fontWeight: "800", color: "#E11D48" },
  subtitle: { fontSize: 18, color: "#333", marginTop: 8 },
  form: { backgroundColor: "#fff" },
  description: { fontSize: 14, color: "#666", textAlign: "center", marginBottom: 24, lineHeight: 22 },
  label: { fontSize: 14, fontWeight: "600", marginBottom: 8, color: "#333" },
  input: { backgroundColor: "#f5f5f5", padding: 16, borderRadius: 12, fontSize: 16, marginBottom: 16, borderWidth: 1, borderColor: "#eee" },
  button: { backgroundColor: "#E11D48", padding: 16, borderRadius: 12, alignItems: "center", marginTop: 8 },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: "#fff", fontSize: 16, fontWeight: "600" },
  link: { textAlign: "center", marginTop: 20, color: "#E11D48", fontWeight: "600" },
  error: { color: "red", fontSize: 14, textAlign: "center", marginBottom: 8 },
});
