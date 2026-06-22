import React, { useState, useRef, useEffect } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, Alert } from "react-native";
import { StackNavigationProp } from "@react-navigation/stack";
import { RouteProp } from "@react-navigation/native";
import { RootStackParamList } from "../navigation/AppNavigator";
import { Ionicons } from "@expo/vector-icons";
import api from "../services/api";

type Props = {
  navigation: StackNavigationProp<RootStackParamList, "ForgotPasswordOTP">;
  route: RouteProp<RootStackParamList, "ForgotPasswordOTP">;
};

export default function ForgotPasswordOTPScreen({ navigation, route }: Props) {
  const { email } = route.params;
  const [code, setCode] = useState(["", "", "", "", "", ""]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const inputs = useRef<(TextInput | null)[]>([]);

  useEffect(() => {
    inputs.current[0]?.focus();
  }, []);

  const handleChange = (value: string, index: number) => {
    const newCode = [...code];
    newCode[index] = value;
    setCode(newCode);

    if (value && index < 5) {
      inputs.current[index + 1]?.focus();
    }
  };

  const handleKeyPress = (e: any, index: number) => {
    if (e.nativeEvent.key === "Backspace" && !code[index] && index > 0) {
      inputs.current[index - 1]?.focus();
    }
  };

  const handleVerify = async () => {
    const otpCode = code.join("");
    if (otpCode.length !== 6) {
      setError("Veuillez entrer les 6 chiffres");
      return;
    }

    try {
      setError("");
      setLoading(true);
      await api.verifyResetCode(email, otpCode);
      navigation.navigate("ForgotPasswordNewPassword" as any, { email, code: otpCode });
    } catch (e: any) {
      setError(e.response?.data?.error || "Code invalide");
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    try {
      setLoading(true);
      await api.requestPasswordReset(email);
      Alert.alert("Succès", "Un nouveau code a été envoyé");
      setCode(["", "", "", "", "", ""]);
      inputs.current[0]?.focus();
    } catch (e: any) {
      Alert.alert("Erreur", "Impossible d'envoyer un nouveau code");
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
        <Text style={styles.headerTitle}>Vérification</Text>
        <View style={styles.placeholder} />
      </View>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text style={styles.logo}>EBURNY MED</Text>
        </View>

        <View style={styles.form}>
          <Text style={styles.description}>
            Entrez le code à 6 chiffres envoyé à {email}
          </Text>

          <View style={styles.otpContainer}>
            {code.map((digit, index) => (
              <TextInput
                key={index}
                ref={(el) => (inputs.current[index] = el)}
                style={[styles.otpInput, digit && styles.otpInputFilled]}
                value={digit}
                onChangeText={(value) => handleChange(value.slice(-1), index)}
                onKeyPress={(e) => handleKeyPress(e, index)}
                keyboardType="number-pad"
                maxLength={1}
                selectTextOnFocus
              />
            ))}
          </View>

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <TouchableOpacity 
            style={[styles.button, loading && styles.buttonDisabled]} 
            onPress={handleVerify} 
            disabled={loading}
          >
            <Text style={styles.buttonText}>{loading ? "Vérification..." : "Vérifier"}</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={handleResend} disabled={loading}>
            <Text style={styles.link}>Renvoyer le code</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={styles.linkSecondary}>Retour</Text>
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
  description: { fontSize: 14, color: "#666", textAlign: "center", marginBottom: 32, lineHeight: 22 },
  otpContainer: { flexDirection: "row", justifyContent: "center", gap: 10, marginBottom: 24 },
  otpInput: { width: 48, height: 56, borderWidth: 2, borderColor: "#E11D48", borderRadius: 12, textAlign: "center", fontSize: 24, fontWeight: "600", backgroundColor: "#f5f5f5" },
  otpInputFilled: { borderColor: "#E11D48", backgroundColor: "#fff" },
  button: { backgroundColor: "#E11D48", padding: 16, borderRadius: 12, alignItems: "center", marginTop: 8 },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: "#fff", fontSize: 16, fontWeight: "600" },
  link: { textAlign: "center", marginTop: 20, color: "#E11D48", fontWeight: "600" },
  linkSecondary: { textAlign: "center", marginTop: 12, color: "#666" },
  error: { color: "red", fontSize: 14, textAlign: "center", marginBottom: 8 },
});
