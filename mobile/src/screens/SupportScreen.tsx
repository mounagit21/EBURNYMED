import React, { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, Alert, ActivityIndicator } from "react-native";
import { StackNavigationProp } from "@react-navigation/stack";
import { RootStackParamList } from "../navigation/AppNavigator";
import { Ionicons } from "@expo/vector-icons";
import api from "../services/api";

type Props = {
  navigation: StackNavigationProp<RootStackParamList, "Support">;
};

export default function SupportScreen({ navigation }: Props) {
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async () => {
    if (!message.trim()) {
      setError("Veuillez décrire votre problème");
      return;
    }

    if (message.trim().length < 10) {
      setError("Veuillez fournir plus de détails (minimum 10 caractères)");
      return;
    }

    try {
      setError("");
      setLoading(true);
      await api.submitSupportTicket(message);
      Alert.alert(
        "Message envoyé",
        "Votre demande a été transmise à notre équipe de support. Nous vous répondrons dans les plus brefs délais.",
        [{ text: "OK", onPress: () => navigation.goBack() }]
      );
      setMessage("");
    } catch (e: any) {
      setError(e.response?.data?.error || "Erreur lors de l'envoi du message");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerBar}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#1a1a1a" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Aide & Support</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <View style={styles.iconContainer}>
            <Text style={styles.icon}>🎧</Text>
          </View>
          <Text style={styles.title}>Contacter le Service Support</Text>
          <Text style={styles.subtitle}>EBURNY MED</Text>
        </View>

        <View style={styles.form}>
          <Text style={styles.description}>
            Vous rencontrez un problème ? Notre équipe de support est là pour vous aider. Décrivez votre situation ci-dessous.
          </Text>

          <Text style={styles.label}>Décrivez votre problème</Text>
          <TextInput
            style={styles.textArea}
            value={message}
            onChangeText={setMessage}
            placeholder="Décrivez votre problème en détail..."
            multiline
            numberOfLines={6}
            textAlignVertical="top"
          />

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <TouchableOpacity 
            style={[styles.button, loading && styles.buttonDisabled]} 
            onPress={handleSubmit} 
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText}>Envoyer l'assistance</Text>
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.info}>
          <Text style={styles.infoText}>Temps de réponse moyen : 24-48 heures</Text>
          <Text style={styles.infoText}>Support disponible 7j/7</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  headerBar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingTop: 60, paddingBottom: 16, backgroundColor: "#fff", borderBottomWidth: 1, borderBottomColor: "#eee" },
  backButton: { padding: 8 },
  headerTitle: { fontSize: 18, fontWeight: "600", color: "#1a1a1a" },
  placeholder: { width: 40 },
  scrollContent: { padding: 20 },
  header: { alignItems: "center", marginBottom: 32, paddingTop: 20 },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#FDF2F4",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  icon: { fontSize: 40 },
  title: { fontSize: 22, fontWeight: "700", color: "#1a1a1a", textAlign: "center" },
  subtitle: { fontSize: 14, color: "#E11D48", marginTop: 4, fontWeight: "600" },
  form: { backgroundColor: "#fff" },
  description: { fontSize: 14, color: "#666", textAlign: "center", marginBottom: 24, lineHeight: 22 },
  label: { fontSize: 14, fontWeight: "600", marginBottom: 8, color: "#333" },
  textArea: { 
    backgroundColor: "#f5f5f5", 
    padding: 16, 
    borderRadius: 12, 
    fontSize: 16, 
    marginBottom: 16, 
    borderWidth: 1, 
    borderColor: "#eee",
    minHeight: 150,
  },
  button: { backgroundColor: "#E11D48", padding: 16, borderRadius: 12, alignItems: "center", marginTop: 8 },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: "#fff", fontSize: 16, fontWeight: "600" },
  error: { color: "red", fontSize: 14, textAlign: "center", marginBottom: 8 },
  info: { marginTop: 32, alignItems: "center", paddingBottom: 40 },
  infoText: { fontSize: 12, color: "#999", marginTop: 4 },
});
