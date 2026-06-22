import React, { useEffect } from "react";
import { View, Image, ActivityIndicator, StyleSheet, Platform } from "react-native";
import * as SplashScreen from "expo-splash-screen";

const BG = "#FFF1F2";

/**
 * Affiche toujours `assets/icon.png` pendant le chargement (Expo Go n’affiche pas
 * toujours le splash natif du projet). On masque le splash natif dès le montage
 * pour laisser apparaître cette vue.
 */
export default function BootSplash() {
  useEffect(() => {
    SplashScreen.hideAsync().catch(() => {});
  }, []);

  return (
    <View style={styles.root} accessibilityLabel="Chargement de l’application">
      <View style={styles.logoWrap}>
        <Image source={require("../../assets/icon.png")} style={styles.logo} resizeMode="contain" accessibilityIgnoresInvertColors />
      </View>
      <ActivityIndicator size="large" color="#E11D48" style={styles.spinner} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: BG,
    alignItems: "center",
    justifyContent: "center",
    paddingBottom: Platform.OS === "ios" ? 40 : 32,
  },
  logoWrap: {
    width: 160,
    height: 160,
    alignItems: "center",
    justifyContent: "center",
  },
  logo: {
    width: 160,
    height: 160,
  },
  spinner: {
    marginTop: 28,
  },
});
