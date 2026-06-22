import React from "react";
import { View, Text, Image, TouchableOpacity, StyleSheet, Platform } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { StackNavigationProp } from "@react-navigation/stack";
import type { RootStackParamList } from "../navigation/AppNavigator";

const ROSE = "#E11D48";
const ROSE_DARK = "#BE123C";
const ROSE_SOFT = "#FFF1F2";

type Props = {
  navigation: StackNavigationProp<RootStackParamList, "Welcome">;
};

const highlights = [
  { icon: "calendar-outline" as const, label: "Rendez-vous" },
  { icon: "chatbubbles-outline" as const, label: "Messages" },
  { icon: "heart-outline" as const, label: "Carnet santé" },
];

export default function WelcomeScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <LinearGradient colors={["#FFE4E9", "#FFFFFF", "#FFF5F7"]} locations={[0, 0.45, 1]} style={StyleSheet.absoluteFill} />

      <View style={[styles.blob, styles.blob1]} />
      <View style={[styles.blob, styles.blob2]} />

      <View style={[styles.content, { paddingTop: Math.max(insets.top, 12) + 16, paddingBottom: Math.max(insets.bottom, 16) + 12 }]}>
        <View style={styles.hero}>
          <View style={styles.logoCard}>
            <Image source={require("../../assets/icon.png")} style={styles.logo} resizeMode="contain" accessibilityLabel="Logo Eburny Med" />
          </View>
          <Text style={styles.brand}>EBURNY MED</Text>
          <View style={styles.accentLine} />
          <Text style={styles.tagline}>Votre santé, notre priorité</Text>
        </View>

        <View style={styles.highlightsRow}>
          {highlights.map((h) => (
            <View key={h.label} style={styles.highlightChip}>
              <Ionicons name={h.icon} size={20} color={ROSE} />
              <Text style={styles.highlightLabel}>{h.label}</Text>
            </View>
          ))}
        </View>

        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>Bienvenue</Text>
          <Text style={styles.infoText}>
            Prenez rendez-vous avec des professionnels de santé, suivez vos consultations et échangez en toute simplicité, où que vous soyez.
          </Text>
        </View>

        <TouchableOpacity style={styles.ctaWrap} onPress={() => navigation.navigate("Login")} activeOpacity={0.92} accessibilityRole="button" accessibilityLabel="Commencer, aller à la connexion">
          <LinearGradient colors={[ROSE, ROSE_DARK]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.cta}>
            <Text style={styles.ctaText}>Commencer</Text>
            <View style={styles.ctaIconCircle}>
              <Ionicons name="arrow-forward" size={20} color={ROSE} />
            </View>
          </LinearGradient>
        </TouchableOpacity>

        <Text style={styles.footerHint}>Vous avez déjà un compte ? Connectez-vous après « Commencer ».</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: ROSE_SOFT,
  },
  blob: {
    position: "absolute",
    borderRadius: 999,
    backgroundColor: ROSE,
    opacity: Platform.OS === "android" ? 0.06 : 0.08,
  },
  blob1: {
    width: 280,
    height: 280,
    top: -80,
    right: -100,
  },
  blob2: {
    width: 200,
    height: 200,
    bottom: 120,
    left: -70,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: "space-between",
  },
  hero: {
    alignItems: "center",
    marginTop: 8,
  },
  logoCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 32,
    padding: 20,
    marginBottom: 20,
    ...Platform.select({
      ios: {
        shadowColor: ROSE,
        shadowOffset: { width: 0, height: 12 },
        shadowOpacity: 0.18,
        shadowRadius: 24,
      },
      android: { elevation: 12 },
    }),
  },
  logo: {
    width: 112,
    height: 112,
  },
  brand: {
    fontSize: 30,
    fontWeight: "800",
    color: ROSE_DARK,
    letterSpacing: 1.2,
  },
  accentLine: {
    width: 48,
    height: 4,
    borderRadius: 2,
    backgroundColor: ROSE,
    marginTop: 12,
    marginBottom: 10,
  },
  tagline: {
    fontSize: 16,
    color: "#64748B",
    fontWeight: "500",
    textAlign: "center",
  },
  highlightsRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 10,
    flexWrap: "wrap",
    marginVertical: 8,
  },
  highlightChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(255,255,255,0.85)",
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(225, 29, 72, 0.12)",
  },
  highlightLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: "#475569",
  },
  infoCard: {
    backgroundColor: "rgba(255,255,255,0.92)",
    borderRadius: 20,
    padding: 22,
    borderWidth: 1,
    borderColor: "rgba(225, 29, 72, 0.1)",
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.06,
        shadowRadius: 16,
      },
      android: { elevation: 3 },
    }),
  },
  infoTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#1E293B",
    marginBottom: 10,
  },
  infoText: {
    fontSize: 15,
    lineHeight: 24,
    color: "#64748B",
  },
  ctaWrap: {
    marginTop: 4,
    borderRadius: 16,
    overflow: "hidden",
    ...Platform.select({
      ios: {
        shadowColor: ROSE,
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.35,
        shadowRadius: 16,
      },
      android: { elevation: 8 },
    }),
  },
  cta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 17,
    paddingHorizontal: 24,
    gap: 12,
  },
  ctaText: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "700",
    letterSpacing: 0.3,
  },
  ctaIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  footerHint: {
    textAlign: "center",
    fontSize: 12,
    color: "#94A3B8",
    marginTop: 4,
    paddingHorizontal: 8,
  },
});
