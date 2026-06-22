import React, { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, KeyboardAvoidingView, Platform } from "react-native";
import { useAuth } from "../contexts/AuthContext";
import { StackNavigationProp } from "@react-navigation/stack";
import { RootStackParamList } from "../navigation/AppNavigator";
import AuthSuccessOverlay from "../components/AuthSuccessOverlay";

type Props = {
  navigation: StackNavigationProp<RootStackParamList, "Register">;
};

export default function RegisterScreen({ navigation }: Props) {
  const { register } = useAuth();
  const [showSuccess, setShowSuccess] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState<"patient" | "medecin">("patient");
  const [speciality, setSpeciality] = useState("");
  const [city, setCity] = useState("");
  const [address, setAddress] = useState("");
  const [hospitalName, setHospitalName] = useState("");
  const [doctorCity, setDoctorCity] = useState("");
  const [error, setError] = useState("");

  const handleRegister = async () => {
    if (role === "patient") {
      if (!city.trim()) {
        setError("Veuillez saisir votre ville");
        return;
      }
      if (!address.trim()) {
        setError("Veuillez saisir votre adresse");
        return;
      }
    }
    if (role === "medecin") {
      if (!hospitalName.trim()) {
        setError("Veuillez saisir le nom de l'hôpital/cabinet");
        return;
      }
      if (!doctorCity.trim()) {
        setError("Veuillez saisir la commune");
        return;
      }
    }
    try {
      setError("");
      const data: any = { name, email, password, role, phone };
      if (role === "medecin") {
        data.speciality = speciality;
        data.hospitalName = hospitalName;
        data.doctorCity = doctorCity;
      } else {
        data.city = city;
        data.address = address;
      }
      await register(data);
      setShowSuccess(true);
    } catch (e: any) {
      setError(e.message);
    }
  };

  const isIOS = Platform.OS === "ios";

  return (
    <View style={{ flex: 1 }}>
      <KeyboardAvoidingView style={styles.container} behavior={isIOS ? "padding" : "height"}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={styles.title}>Créer un compte</Text>

        <View style={styles.roleSelector}>
          <TouchableOpacity style={[styles.roleButton, role === "patient" && styles.roleActive]} onPress={() => setRole("patient")}>
            <Text style={[styles.roleText, role === "patient" && styles.roleTextActive]}>Patient</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.roleButton, role === "medecin" && styles.roleActive]} onPress={() => setRole("medecin")}>
            <Text style={[styles.roleText, role === "medecin" && styles.roleTextActive]}>Médecin</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.label}>Nom complet</Text>
        <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="Votre nom" />

        <Text style={styles.label}>Email</Text>
        <TextInput style={styles.input} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" placeholder="email@exemple.com" />

        <Text style={styles.label}>Mot de passe</Text>
        <TextInput style={styles.input} value={password} onChangeText={setPassword} secureTextEntry placeholder="••••••••" />

        <Text style={styles.label}>Téléphone</Text>
        <TextInput style={styles.input} value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="+225 07 00 00 00" />

        {role === "medecin" && (
          <>
            <Text style={styles.label}>Spécialité</Text>
            <TextInput style={styles.input} value={speciality} onChangeText={setSpeciality} placeholder="Cardiologue, Généraliste..." />

            <Text style={styles.label}>Nom de l'hôpital / Cabinet</Text>
            <TextInput style={styles.input} value={hospitalName} onChangeText={setHospitalName} placeholder="Centre Hospitalier Yopougon" />

            <Text style={styles.label}>Commune</Text>
            <TextInput style={styles.input} value={doctorCity} onChangeText={setDoctorCity} placeholder="Yopougon" />
          </>
        )}

        {role === "patient" && (
          <>
            <Text style={styles.label}>Ville</Text>
            <TextInput style={styles.input} value={city} onChangeText={setCity} placeholder="Abidjan" />

            <Text style={styles.label}>Adresse</Text>
            <TextInput style={styles.input} value={address} onChangeText={setAddress} placeholder="Rue, quartier, commune..." />
          </>
        )}

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <TouchableOpacity style={styles.button} onPress={handleRegister}>
          <Text style={styles.buttonText}>S'inscrire</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => navigation.navigate("Login")}>
          <Text style={styles.link}>Déjà un compte ? <Text style={styles.linkBold}>Se connecter</Text></Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
      {showSuccess && (
        <AuthSuccessOverlay
          title="Inscription réussie !"
          subtitle="Connectez-vous pour commencer"
          onComplete={() => navigation.navigate("Login")}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  scrollContent: { padding: 20, paddingTop: 60 },
  title: { fontSize: 28, fontWeight: "bold", marginBottom: 24, color: "#1a1a1a" },
  roleSelector: { flexDirection: "row", marginBottom: 24 },
  roleButton: { flex: 1, padding: 12, borderRadius: 12, backgroundColor: "#f5f5f5", marginRight: 8, alignItems: "center" },
  roleActive: { backgroundColor: "#E11D48" },
  roleText: { fontSize: 16, color: "#666" },
  roleTextActive: { color: "#fff", fontWeight: "600" },
  label: { fontSize: 14, fontWeight: "600", marginBottom: 8, color: "#333" },
  input: { backgroundColor: "#f5f5f5", padding: 16, borderRadius: 12, fontSize: 16, marginBottom: 16, borderWidth: 1, borderColor: "#eee" },
  hint: { fontSize: 12, color: "#10B981", marginTop: -12, marginBottom: 16, fontStyle: "italic" },
  button: { backgroundColor: "#E11D48", padding: 16, borderRadius: 12, alignItems: "center", marginTop: 8 },
  buttonText: { color: "#fff", fontSize: 16, fontWeight: "600" },
  link: { textAlign: "center", marginTop: 20, color: "#666" },
  linkBold: { color: "#E11D48", fontWeight: "600" },
  error: { color: "red", fontSize: 14, textAlign: "center", marginBottom: 8 },
});
