import React, { useState, useEffect, useRef } from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Alert, Image, Platform, Share,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import ApiService from "../services/api";

interface PrescriptionData {
  id: number;
  uniqueId: string;
  patientName: string;
  patientAge?: number;
  patientSex?: string;
  doctorName: string;
  doctorSpeciality?: string;
  doctorPhone?: string;
  date: string;
  medicaments: Array<{
    nom: string;
    dosage: string;
    posologie: string;
    duree: string;
  }>;
  recommendations?: string;
  observations?: string;
  status: string;
  qrCode?: string;
}

interface RouteParams {
  prescriptionId: number;
}

export default function PrescriptionViewScreen({ route }: any) {
  const navigation = useNavigation<any>();
  const { prescriptionId } = route.params as RouteParams;
  const [prescription, setPrescription] = useState<PrescriptionData | null>(null);
  const [loading, setLoading] = useState(true);
  const [generatingPdf, setGeneratingPdf] = useState(false);

  useEffect(() => {
    loadPrescription();
  }, [prescriptionId]);

  const loadPrescription = async () => {
    try {
      setLoading(true);
      const data = await ApiService.getPrescription(prescriptionId);
      setPrescription(data);
    } catch (error) {
      console.error("Error loading prescription:", error);
      Alert.alert("Erreur", "Impossible de charger l'ordonnance");
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("fr-FR", {
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "Valide": return "#10B981";
      case "Expirée": return "#F59E0B";
      case "Révoquée": return "#DC2626";
      default: return "#666";
    }
  };

  const getStatusBg = (status: string) => {
    switch (status) {
      case "Valide": return "#D1FAE5";
      case "Expirée": return "#FEF3C7";
      case "Révoquée": return "#FEE2E2";
      default: return "#f5f5f5";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "Valide": return "checkmark-circle";
      case "Expirée": return "alert-circle";
      case "Révoquée": return "close-circle";
      default: return "help-circle";
    }
  };

  const generatePdfHtml = (): string => {
    if (!prescription) return "";

    const medRows = prescription.medicaments
      .map(
        (m, i) => `
        <tr>
          <td style="padding: 8px; border: 1px solid #ddd; text-align: center; font-weight: bold;">${i + 1}</td>
          <td style="padding: 8px; border: 1px solid #ddd;">${m.nom}</td>
          <td style="padding: 8px; border: 1px solid #ddd; text-align: center;">${m.dosage}</td>
          <td style="padding: 8px; border: 1px solid #ddd; text-align: center;">${m.posologie}</td>
          <td style="padding: 8px; border: 1px solid #ddd; text-align: center;">${m.duree}</td>
        </tr>`
      )
      .join("");

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>Ordonnance Medicale</title>
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body { font-family: 'Helvetica', Arial, sans-serif; padding: 40px; color: #1a1a1a; }
          .header { text-align: center; margin-bottom: 30px; border-bottom: 2px solid #E11D48; padding-bottom: 20px; }
          .logo { font-size: 24px; font-weight: bold; color: #E11D48; }
          .subtitle { font-size: 12px; color: #666; margin-top: 4px; }
          .title { font-size: 22px; font-weight: bold; text-align: center; margin: 20px 0; text-transform: uppercase; letter-spacing: 2px; }
          .doctor-info { margin-bottom: 20px; padding: 15px; background: #f8f9fa; border-radius: 8px; }
          .doctor-info p { margin: 3px 0; font-size: 14px; }
          .patient-info { margin-bottom: 20px; padding: 15px; background: #f8f9fa; border-radius: 8px; }
          .patient-info p { margin: 3px 0; font-size: 14px; }
          table { width: 100%; border-collapse: collapse; margin: 20px 0; }
          th { background: #E11D48; color: white; padding: 10px; text-align: center; font-size: 13px; }
          td { padding: 10px; border: 1px solid #ddd; font-size: 13px; }
          .section-title { font-size: 16px; font-weight: bold; margin: 20px 0 10px; color: #E11D48; }
          .recommendations, .observations { margin: 10px 0; padding: 15px; background: #f0fdf4; border-radius: 8px; font-size: 14px; line-height: 1.5; }
          .footer { margin-top: 30px; text-align: center; font-size: 11px; color: #999; border-top: 1px solid #ddd; padding-top: 15px; }
          .id-text { font-size: 12px; color: #666; text-align: center; margin-top: 10px; }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="logo">EburnyMed</div>
          <div class="subtitle">Plateforme de Télémédecine</div>
        </div>
        <div class="title">ORDONNANCE MÉDICALE</div>
        <div style="text-align: center; margin-bottom: 20px; font-size: 12px; color: #666;">
          N° ${prescription.uniqueId} | ${formatDate(prescription.date)}
        </div>
        <div class="doctor-info">
          <p><strong>Médecin :</strong> Dr. ${prescription.doctorName}${prescription.doctorSpeciality ? " (" + prescription.doctorSpeciality + ")" : ""}</p>
        </div>
        <div class="patient-info">
          <p><strong>Patient :</strong> ${prescription.patientName}${prescription.patientAge ? " - " + prescription.patientAge + " ans" : ""}${prescription.patientSex ? " (" + prescription.patientSex + ")" : ""}</p>
        </div>
        <div class="section-title">Prescription médicamenteuse</div>
        <table>
          <thead>
            <tr>
              <th>N°</th>
              <th>Médicament</th>
              <th>Dosage</th>
              <th>Posologie</th>
              <th>Durée</th>
            </tr>
          </thead>
          <tbody>
            ${medRows}
          </tbody>
        </table>
        ${prescription.recommendations ? `<div class="section-title">Recommandations médicales</div><div class="recommendations">${prescription.recommendations}</div>` : ""}
        ${prescription.observations ? `<div class="section-title">Observations</div><div class="observations">${prescription.observations}</div>` : ""}
        ${prescription.qrCode ? `
        <div class="qr-section">
          <div class="section-title" style="text-align:center;">QR Code de vérification</div>
          <div style="text-align:center; margin: 10px 0;">
            <img src="https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(prescription.qrCode)}" alt="QR Code" width="150" height="150" style="display:inline-block;" />
          </div>
          <p style="text-align:center; font-size:11px; color:#666;">Scannez ce code pour vérifier l'authenticité de l'ordonnance</p>
        </div>` : ""}
        <div class="footer">
          <p>Ordonnance générée le ${formatDate(prescription.date)}</p>
          <p>Document authentifié par EburnyMed</p>
          <p class="id-text">ID unique : ${prescription.uniqueId}</p>
        </div>
      </body>
      </html>
    `;
  };

  const handleDownloadPdf = async () => {
    if (!prescription) return;
    setGeneratingPdf(true);
    try {
      const { printToFileAsync } = require("expo-print");
      const {
        readAsStringAsync, writeAsStringAsync,
        documentDirectory, EncodingType, StorageAccessFramework,
      } = require("expo-file-system/legacy");

      const html = generatePdfHtml();
      const { uri } = await printToFileAsync({ html, base64: false });

      const fileName = `Ordonnance_${prescription.uniqueId.replace(/[^a-zA-Z0-9]/g, "_")}.pdf`;
      const base64 = await readAsStringAsync(uri, { encoding: EncodingType.Base64 });

      if (Platform.OS === "android") {
        const permission = await StorageAccessFramework.requestDirectoryPermissionsAsync();
        if (!permission.granted) {
          Alert.alert("Information", "Permission refusée");
          return;
        }
        const folderUri = (permission as any).directoryUri || permission.uri;
        if (!folderUri) {
          Alert.alert("Erreur", "Aucun dossier sélectionné");
          return;
        }
        const safUri = await StorageAccessFramework.createFileAsync(
          folderUri,
          fileName.replace(".pdf", ""),
          "application/pdf"
        );
        await StorageAccessFramework.writeAsStringAsync(safUri, base64, { encoding: EncodingType.Base64 });
        Alert.alert("Téléchargement réussi", "PDF enregistré avec succès");
      } else {
        const destUri = `${documentDirectory}${fileName}`;
        await writeAsStringAsync(destUri, base64, { encoding: EncodingType.Base64 });
        Alert.alert("Téléchargement réussi", `PDF enregistré: ${fileName}`);
      }
    } catch (error: any) {
      if (error.message?.includes("Cannot find module")) {
        Alert.alert("Information", "La génération PDF nécessite le module expo-print. Installez-le avec: npx expo install expo-print");
      } else {
        console.error("PDF error:", error);
        Alert.alert("Erreur", "Impossible de générer le PDF");
      }
    } finally {
      setGeneratingPdf(false);
    }
  };

  const handleShare = async () => {
    if (!prescription) return;
    try {
      await Share.share({
        message: `Ordonnance médicale EburnyMed\n\nPatient: ${prescription.patientName}\nMédecin: Dr. ${prescription.doctorName}\nN°: ${prescription.uniqueId}\nDate: ${formatDate(prescription.date)}\n\nVérification: ${prescription.qrCode}`,
        title: "Ordonnance médicale",
      });
    } catch (error) {
      console.error("Share error:", error);
    }
  };

  const handlePrint = async () => {
    if (!prescription) return;
    try {
      const { printAsync } = require("expo-print");
      const html = generatePdfHtml();
      await printAsync({ html });
    } catch (error: any) {
      if (error.message?.includes("Cannot find module")) {
        Alert.alert("Information", "La fonction d'impression nécessite le module expo-print. Installez-le avec: npx expo install expo-print");
      } else {
        Alert.alert("Erreur", "Impossible d'imprimer");
      }
    }
  };

  const handleRevoke = () => {
    Alert.alert(
      "Révoquer l'ordonnance",
      "Êtes-vous sûr de vouloir révoquer cette ordonnance ? Cette action est irréversible.",
      [
        { text: "Annuler", style: "cancel" },
        {
          text: "Révoquer",
          style: "destructive",
          onPress: async () => {
            try {
              await ApiService.updatePrescriptionStatus(prescriptionId, "Révoquée");
              loadPrescription();
              Alert.alert("Succès", "Ordonnance révoquée");
            } catch (error) {
              Alert.alert("Erreur", "Impossible de révoquer l'ordonnance");
            }
          },
        },
      ]
    );
  };

  const handleViewHistory = () => {
    navigation.goBack();
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <ActivityIndicator size="large" color="#E11D48" />
      </View>
    );
  }

  if (!prescription) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <Ionicons name="alert-circle" size={48} color="#DC2626" />
        <Text style={styles.errorText}>Ordonnance non trouvée</Text>
        <TouchableOpacity style={styles.backButtonLarge} onPress={() => navigation.goBack()}>
          <Text style={styles.backButtonText}>Retour</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#1a1a1a" />
        </TouchableOpacity>
        <Text style={styles.title}>Ordonnance</Text>
        <TouchableOpacity onPress={handleRevoke} style={styles.revokeButton}>
          <Ionicons name="trash-outline" size={20} color="#DC2626" />
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        <View style={styles.successBanner}>
          <View style={styles.successIcon}>
            <Ionicons name="checkmark-circle" size={40} color="#10B981" />
          </View>
          <Text style={styles.successTitle}>Ordonnance générée avec succès</Text>
          <Text style={styles.successSubtitle}>Document médical authentifié et vérifiable</Text>
        </View>

        <View style={styles.statusCard}>
          <View style={[styles.statusBadge, { backgroundColor: getStatusBg(prescription.status) }]}>
            <Ionicons name={getStatusIcon(prescription.status)} size={18} color={getStatusColor(prescription.status)} />
            <Text style={[styles.statusText, { color: getStatusColor(prescription.status) }]}>{prescription.status}</Text>
          </View>
        </View>

        {prescription.qrCode && (
          <View style={styles.qrSection}>
            <Text style={styles.qrTitle}>QR Code de vérification</Text>
            <View style={styles.qrPlaceholder}>
              <Ionicons name="qr-code" size={120} color="#1a1a1a" />
            </View>
            <Text style={styles.qrHint}>Scannez ce code pour vérifier l'authenticité</Text>
          </View>
        )}

        <View style={styles.detailsCard}>
          <View style={styles.detailsRow}>
            <Text style={styles.detailsLabel}>N° Ordonnance</Text>
            <Text style={styles.detailsValue}>{prescription.uniqueId}</Text>
          </View>
          <View style={styles.detailsDivider} />
          <View style={styles.detailsRow}>
            <Text style={styles.detailsLabel}>Patient</Text>
            <Text style={styles.detailsValue}>{prescription.patientName}</Text>
          </View>
          <View style={styles.detailsDivider} />
          <View style={styles.detailsRow}>
            <Text style={styles.detailsLabel}>Médecin</Text>
            <Text style={styles.detailsValue}>Dr. {prescription.doctorName}</Text>
          </View>
          {prescription.doctorSpeciality && (
            <>
              <View style={styles.detailsDivider} />
              <View style={styles.detailsRow}>
                <Text style={styles.detailsLabel}>Spécialité</Text>
                <Text style={styles.detailsValue}>{prescription.doctorSpeciality}</Text>
              </View>
            </>
          )}
          <View style={styles.detailsDivider} />
          <View style={styles.detailsRow}>
            <Text style={styles.detailsLabel}>Date d'émission</Text>
            <Text style={styles.detailsValue}>{formatDate(prescription.date)}</Text>
          </View>
        </View>

        <View style={styles.medSection}>
          <Text style={styles.medSectionTitle}>Médicaments prescrits</Text>
          {prescription.medicaments.map((med, index) => (
            <View key={index} style={styles.medItem}>
              <View style={styles.medNumber}>
                <Text style={styles.medNumberText}>{index + 1}</Text>
              </View>
              <View style={styles.medInfo}>
                <Text style={styles.medName}>{med.nom}</Text>
                <Text style={styles.medDetails}>
                  {med.dosage} • {med.posologie} • {med.duree}
                </Text>
              </View>
            </View>
          ))}
        </View>

        {prescription.recommendations && (
          <View style={styles.infoCard}>
            <View style={styles.infoCardHeader}>
              <Ionicons name="information-circle" size={20} color="#10B981" />
              <Text style={styles.infoCardTitle}>Recommandations médicales</Text>
            </View>
            <Text style={styles.infoCardText}>{prescription.recommendations}</Text>
          </View>
        )}

        {prescription.observations && (
          <View style={styles.infoCard}>
            <View style={styles.infoCardHeader}>
              <Ionicons name="clipboard-outline" size={20} color="#3B82F6" />
              <Text style={styles.infoCardTitle}>Observations du médecin</Text>
            </View>
            <Text style={styles.infoCardText}>{prescription.observations}</Text>
          </View>
        )}

        <View style={styles.actionsGrid}>
          <TouchableOpacity style={styles.actionCard} onPress={handleDownloadPdf} disabled={generatingPdf}>
            {generatingPdf ? (
              <ActivityIndicator size="small" color="#E11D48" />
            ) : (
              <>
                <Ionicons name="download-outline" size={28} color="#E11D48" />
                <Text style={styles.actionText}>Télécharger PDF</Text>
              </>
            )}
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionCard} onPress={handleShare}>
            <Ionicons name="share-social-outline" size={28} color="#3B82F6" />
            <Text style={styles.actionText}>Partager</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionCard} onPress={handlePrint}>
            <Ionicons name="print-outline" size={28} color="#10B981" />
            <Text style={styles.actionText}>Imprimer</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionCard} onPress={handleViewHistory}>
            <Ionicons name="time-outline" size={28} color="#F59E0B" />
            <Text style={styles.actionText}>Anciennes ordonnances</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.verifySection}>
          <Ionicons name="shield-checkmark" size={20} color="#10B981" />
          <Text style={styles.verifyText}>
            Cette ordonnance est authentifiée numériquement par EburnyMed. Scannez le QR Code pour vérifier son authenticité.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f8f9fa" },
  centerContent: { justifyContent: "center", alignItems: "center" },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 20, paddingTop: 50, backgroundColor: "#fff" },
  backButton: { padding: 4 },
  title: { fontSize: 20, fontWeight: "bold", color: "#1a1a1a" },
  revokeButton: { padding: 8, borderRadius: 8, backgroundColor: "#FEE2E2" },
  scrollContent: { padding: 20, paddingBottom: 40 },

  successBanner: { alignItems: "center", backgroundColor: "#fff", padding: 24, borderRadius: 20, marginBottom: 16 },
  successIcon: { marginBottom: 12 },
  successTitle: { fontSize: 18, fontWeight: "bold", color: "#1a1a1a", textAlign: "center" },
  successSubtitle: { fontSize: 13, color: "#666", marginTop: 4, textAlign: "center" },

  statusCard: { alignItems: "center", marginBottom: 16 },
  statusBadge: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 20, paddingVertical: 10, borderRadius: 50 },
  statusText: { fontSize: 16, fontWeight: "700" },

  qrSection: { alignItems: "center", backgroundColor: "#fff", padding: 24, borderRadius: 20, marginBottom: 16 },
  qrTitle: { fontSize: 14, fontWeight: "600", color: "#1a1a1a", marginBottom: 16 },
  qrPlaceholder: { width: 160, height: 160, borderRadius: 12, backgroundColor: "#fff", justifyContent: "center", alignItems: "center", borderWidth: 2, borderColor: "#e5e5e5" },
  qrHint: { fontSize: 12, color: "#999", marginTop: 12, textAlign: "center" },

  detailsCard: { backgroundColor: "#fff", padding: 20, borderRadius: 20, marginBottom: 16 },
  detailsRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 6 },
  detailsLabel: { fontSize: 14, color: "#666" },
  detailsValue: { fontSize: 14, fontWeight: "600", color: "#1a1a1a", textAlign: "right", flex: 1, marginLeft: 16 },
  detailsDivider: { height: 1, backgroundColor: "#f0f0f0" },

  medSection: { marginBottom: 16 },
  medSectionTitle: { fontSize: 18, fontWeight: "bold", color: "#1a1a1a", marginBottom: 12 },
  medItem: { flexDirection: "row", alignItems: "center", backgroundColor: "#fff", padding: 16, borderRadius: 16, marginBottom: 8 },
  medNumber: { width: 32, height: 32, borderRadius: 16, backgroundColor: "#E11D48", justifyContent: "center", alignItems: "center", marginRight: 12 },
  medNumberText: { color: "#fff", fontSize: 14, fontWeight: "700" },
  medInfo: { flex: 1 },
  medName: { fontSize: 15, fontWeight: "600", color: "#1a1a1a" },
  medDetails: { fontSize: 13, color: "#666", marginTop: 4 },

  infoCard: { backgroundColor: "#fff", padding: 20, borderRadius: 20, marginBottom: 16 },
  infoCardHeader: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 8 },
  infoCardTitle: { fontSize: 15, fontWeight: "600", color: "#1a1a1a" },
  infoCardText: { fontSize: 14, color: "#666", lineHeight: 20, marginLeft: 28 },

  actionsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12, marginBottom: 16 },
  actionCard: { width: "47%", backgroundColor: "#fff", padding: 20, borderRadius: 20, alignItems: "center", gap: 8 },
  actionText: { fontSize: 12, fontWeight: "600", color: "#1a1a1a", textAlign: "center" },

  verifySection: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: "#D1FAE5", padding: 16, borderRadius: 16 },
  verifyText: { flex: 1, fontSize: 12, color: "#059669", lineHeight: 18 },

  errorText: { fontSize: 16, color: "#DC2626", marginTop: 16 },
  backButtonLarge: { marginTop: 20, padding: 12, backgroundColor: "#E11D48", borderRadius: 10 },
  backButtonText: { color: "#fff", fontSize: 16, fontWeight: "600" },
});
