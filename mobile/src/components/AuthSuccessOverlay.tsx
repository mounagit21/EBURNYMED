import React, { useEffect, useRef } from "react";
import { View, Text, Animated, StyleSheet, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";

const gradients = {
  success: { colors: ["#A7F3D0", "#10B981", "#047857"] as const, locations: [0, 0.5, 1] as const },
  login: { colors: ["#FCE4EC", "#E11D48", "#BE123C"] as const, locations: [0, 0.5, 1] as const },
};

interface Props {
  title: string;
  subtitle: string;
  onComplete: () => void;
  variant?: "success" | "login";
  duration?: number;
}

export default function AuthSuccessOverlay({ title, subtitle, onComplete, variant = "success", duration = 2500 }: Props) {
  const opacity = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.5)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scale, { toValue: 1, damping: 8, stiffness: 100, useNativeDriver: true }),
      Animated.timing(opacity, { toValue: 1, duration: 400, useNativeDriver: true }),
    ]).start();

    const timer = setTimeout(() => {
      Animated.timing(opacity, { toValue: 0, duration: 400, useNativeDriver: true }).start(onComplete);
    }, duration);

    return () => clearTimeout(timer);
  }, []);

  const g = gradients[variant];

  return (
    <View style={styles.wrapper}>
      <Animated.View style={[styles.container, { opacity }]}>
        <LinearGradient
          colors={g.colors}
          locations={g.locations}
          style={StyleSheet.absoluteFill}
        />
        <Animated.View style={[styles.content, { transform: [{ scale }] }]}>
          <View style={styles.iconCircle}>
            <Ionicons name="checkmark-circle" size={80} color="#fff" />
          </View>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.subtitle}>{subtitle}</Text>
          <ActivityIndicator size="small" color="rgba(255,255,255,0.8)" style={{ marginTop: 24 }} />
        </Animated.View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 9999,
    elevation: 9999,
  },
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  content: {
    alignItems: "center",
    paddingHorizontal: 40,
  },
  iconCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: "rgba(255,255,255,0.2)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#fff",
    textAlign: "center",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: "rgba(255,255,255,0.8)",
    textAlign: "center",
  },
});
