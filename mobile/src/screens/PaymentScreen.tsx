import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Alert, Linking } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useAuth } from "../contexts/AuthContext";
import ApiService from "../services/api";

interface Payment {
  id: number;
  doctorName?: string;
  patientName?: string;
  date: string;
  time: string;
  amount: number;
}

export default function PaymentScreen() {
  const navigation = useNavigation();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [payments, setPayments] = useState<Payment[]>([]);

  useEffect(() => {
    loadPayments();
  }, []);

  const loadPayments = async () => {
    try {
      setLoading(true);
      const data = await ApiService.getPayments();
      setPayments(data);
    } catch (error) {
      console.error("Error loading payments:", error);
    } finally {
      setLoading(false);
    }
  };

  const handlePay = (payment: Payment) => {
    const amount = payment.amount || 5000;
    const phone = user?.phone || "";
    
    if (!phone) {
      Alert.alert("Erreur", "Veuillez configurer votre numéro de téléphone dans votre profil.");
      return;
    }

    const message = `Paiement RDV ${payment.doctorName || payment.patientName} - ${new Date(payment.date).toLocaleDateString("fr-FR")} - ${amount} FCA`;
    const encodedMessage = encodeURIComponent(message);
    const url = `https://wa.me/${phone}?text=${encodedMessage}`;
    
    Linking.openURL(url).catch(() => {
      Alert.alert("Erreur", "Impossible d'ouvrir WhatsApp.");
    });
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
  };

  const isPatient = user?.role !== "medecin";

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#1a1a1a" />
        </TouchableOpacity>
        <Text style={styles.title}>Paiements</Text>
        <View style={{ width: 24 }} />
      </View>

      <Text style={styles.subtitle}>
        {isPatient 
          ? "Vos montants dus pour les consultations terminées" 
          : "Montants reçus pour vos consultations terminées"}
      </Text>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#E11D48" />
        </View>
      ) : payments.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="cash-outline" size={64} color="#E11D48" />
          <Text style={styles.emptyText}>Aucun paiement</Text>
          <Text style={styles.emptySubText}>Aucun rendez-vous terminé</Text>
        </View>
      ) : (
        <View style={styles.list}>
          {payments.map((payment) => (
            <View key={payment.id} style={styles.paymentCard}>
              <View style={styles.paymentInfo}>
                <Text style={styles.paymentName}>
                  {isPatient ? payment.doctorName : payment.patientName}
                </Text>
                <Text style={styles.paymentDate}>
                  {formatDate(payment.date)} à {payment.time}
                </Text>
              </View>
              <View style={styles.paymentRight}>
                <Text style={styles.amount}>{payment.amount} FCA</Text>
                {isPatient && (
                  <TouchableOpacity 
                    style={styles.payButton}
                    onPress={() => handlePay(payment)}
                  >
                    <Text style={styles.payButtonText}>Effectuer le paiement</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f8f9fa" },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 20, paddingTop: 50, backgroundColor: "#fff" },
  backButton: { padding: 4 },
  title: { fontSize: 20, fontWeight: "bold", color: "#1a1a1a" },
  subtitle: { fontSize: 14, color: "#666", padding: 20, paddingBottom: 16 },
  loadingContainer: { flex: 1, justifyContent: "center", alignItems: "center", paddingTop: 100 },
  emptyContainer: { flex: 1, justifyContent: "center", alignItems: "center", paddingTop: 100 },
  emptyText: { fontSize: 18, fontWeight: "600", color: "#1a1a1a", marginTop: 16 },
  emptySubText: { fontSize: 14, color: "#666", marginTop: 4 },
  list: { padding: 16 },
  paymentCard: { flexDirection: "row", backgroundColor: "#fff", padding: 16, borderRadius: 16, marginBottom: 12, justifyContent: "space-between", alignItems: "center" },
  paymentInfo: { flex: 1 },
  paymentName: { fontSize: 16, fontWeight: "600", color: "#1a1a1a" },
  paymentDate: { fontSize: 14, color: "#666", marginTop: 4 },
  paymentRight: { alignItems: "flex-end" },
  amount: { fontSize: 18, fontWeight: "bold", color: "#10B981" },
  payButton: { backgroundColor: "#E11D48", paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, marginTop: 8 },
  payButtonText: { color: "#fff", fontSize: 12, fontWeight: "600" },
});