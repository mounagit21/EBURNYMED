import React, { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Image, KeyboardAvoidingView, Platform, ScrollView } from "react-native";
import { useAuth } from "../contexts/AuthContext";
import { StackNavigationProp } from "@react-navigation/stack";
import { RootStackParamList } from "../navigation/AppNavigator";
import AuthSuccessOverlay from "../components/AuthSuccessOverlay";

type Props = {
  navigation: StackNavigationProp<RootStackParamList, "Login">;
};

export default function LoginScreen({ navigation }: Props) {
  const { login, finalizeAuth } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      setError("Veuillez entrer votre email et mot de passe");
      return;
    }
    try {
      setError("");
      setLoading(true);
      await login(email, password);
      setShowSuccess(true);
    } catch (e: any) {
      setError(e.message || "Erreur de connexion");
    } finally {
      setLoading(false);
    }
  };

  const isIOS = Platform.OS === "ios";

  return (
    <View style={{ flex: 1 }}>
      <KeyboardAvoidingView style={styles.container} behavior={isIOS ? "padding" : "height"}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.logoContainer}>
          <Text style={styles.logo}>EBURNY MED</Text>
          <Text style={styles.subtitle}>Votre santé, notre priorité</Text>
        </View>

        <View style={styles.form}>
          <Text style={styles.title}>Connexion</Text>
          <Text style={styles.label}>Email</Text>
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            placeholder="email@exemple.com"
          />

          <Text style={styles.label}>Mot de passe</Text>
          <TextInput
            style={styles.input}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            placeholder="••••••••"
          />

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <TouchableOpacity style={[styles.button, loading && styles.buttonDisabled]} onPress={handleLogin} disabled={loading}>
            <Text style={styles.buttonText}>{loading ? "Connexion..." : "Se connecter"}</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => navigation.navigate("ForgotPasswordEmail")}>
            <Text style={styles.link}>Mot de passe oublié ?</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => navigation.navigate("Register")}>
            <Text style={styles.link}>
              Pas de compte ? <Text style={styles.linkBold}>S'inscrire</Text>
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
      {showSuccess && (
        <AuthSuccessOverlay
          variant="login"
          title="Connexion réussie !"
          subtitle="Content de vous revoir"
          onComplete={finalizeAuth}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  scrollContent: { flexGrow: 1, justifyContent: "center", padding: 20 },
  logoContainer: { alignItems: "center", marginBottom: 40 },
  logo: { fontSize: 32, fontWeight: "800", color: "#E11D48" },
  subtitle: { fontSize: 14, color: "#666", marginTop: 4 },
  form: { backgroundColor: "#fff" },
  title: { fontSize: 24, fontWeight: "bold", marginBottom: 24, color: "#1a1a1a" },
  label: { fontSize: 14, fontWeight: "600", marginBottom: 8, color: "#333" },
  input: { backgroundColor: "#f5f5f5", padding: 16, borderRadius: 12, fontSize: 16, marginBottom: 16, borderWidth: 1, borderColor: "#eee" },
  button: { backgroundColor: "#E11D48", padding: 16, borderRadius: 12, alignItems: "center", marginTop: 8 },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: "#fff", fontSize: 16, fontWeight: "600" },
  link: { textAlign: "center", marginTop: 20, color: "#666" },
  linkBold: { color: "#E11D48", fontWeight: "600" },
  error: { color: "red", fontSize: 14, textAlign: "center", marginBottom: 8 },
  demoBox: { marginTop: 30, padding: 16, backgroundColor: "#f0f0f0", borderRadius: 12 },
  demoTitle: { fontSize: 14, fontWeight: "600", marginBottom: 8, color: "#333" },
  demoText: { fontSize: 12, color: "#666", marginBottom: 4 },
});