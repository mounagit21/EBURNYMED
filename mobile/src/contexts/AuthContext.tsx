import React, { createContext, useContext, useState, ReactNode, useEffect, useRef } from "react";
import * as SecureStore from "expo-secure-store";
import AsyncStorage from "@react-native-async-storage/async-storage";
import ApiService from "../services/api";
import { registerForPushNotificationsAsync } from "../services/notificationService";

export type UserRole = "patient" | "medecin" | "admin";

export interface User {
  id: number;
  email: string;
  name: string;
  role: UserRole;
  status?: "incomplete" | "pending" | "approved" | "rejected";
  isFrozen?: boolean;
  isDeleted?: boolean;
  photo_url?: string;
  phone?: string;
  speciality?: string;
  verified?: boolean;
  licenseNumber?: string;
  cniRectoUrl?: string;
  cniVersoUrl?: string;
  selfieUrl?: string;
  rejectionReason?: string;
  weight?: string;
  blood_pressure?: string;
  blood_sugar?: string;
  city?: string;
  commune?: string;
  quartier?: string;
  address?: string;
  latitude?: number;
  longitude?: number;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  pendingLocation: boolean;
  clearPendingLocation: () => void;
  login: (email: string, password: string) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  finalizeAuth: () => void;
  logout: () => void;
  updateHealthRecord: (data: { weight?: string; blood_pressure?: string; blood_sugar?: string }) => Promise<void>;
  updateProfile: (data: { name?: string; phone?: string; photoUrl?: string; email?: string }) => Promise<void>;
  refreshUser: () => Promise<void>;
  deleteAccount: () => Promise<void>;
}

interface RegisterData {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  phone?: string;
  speciality?: string;
  city?: string;
  commune?: string;
  quartier?: string;
  address?: string;
  hospitalName?: string;
  doctorCity?: string;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be within AuthProvider");
  return ctx;
};

const clearStoredAuth = async () => {
  try {
    await SecureStore.deleteItemAsync("authToken");
    await SecureStore.deleteItemAsync("userData");
  } catch (e) {}
  try {
    await AsyncStorage.removeItem("authToken");
    await AsyncStorage.removeItem("userData");
  } catch (asyncError) {
    console.warn("AsyncStorage not available");
  }
  ApiService.clearToken();
};

const parseUserData = (data: any): User | null => {
  if (!data) return null;
  const parsed: any = { ...data };
  for (const key of Object.keys(parsed)) {
    const value = parsed[key];
    if (typeof value === "string") {
      const trimmed = value.trim();
      const lower = trimmed.toLowerCase();
      if (lower === "true") {
        parsed[key] = true;
      } else if (lower === "false") {
        parsed[key] = false;
      } else if (value === "undefined") {
        parsed[key] = undefined;
      } else if (value === "null") {
        parsed[key] = null;
      } else if (key === "id" && !isNaN(Number(trimmed))) {
        parsed[key] = Number(trimmed);
      }
    }
    if (key === "photoUrl") {
      parsed.photo_url = parsed[key];
      delete parsed.photoUrl;
    }
    if (key === "bloodPressure") {
      parsed.blood_pressure = parsed[key];
      delete parsed.bloodPressure;
    }
    if (key === "bloodSugar") {
      parsed.blood_sugar = parsed[key];
      delete parsed.bloodSugar;
    }
  }
  return parsed;
};

const loadStoredData = async (): Promise<{ token: string | null; user: User | null }> => {
  try {
    const timeoutPromise = new Promise<{ token: string | null; user: User | null }>((resolve) => {
      setTimeout(() => resolve({ token: null, user: null }), 3000);
    });

    const loadPromise = (async () => {
      try {
        let storedToken = await SecureStore.getItemAsync("authToken");
        let storedUser = storedToken ? await SecureStore.getItemAsync("userData") : null;
        
        if (!storedToken) {
          try {
            storedToken = await AsyncStorage.getItem("authToken");
            storedUser = storedToken ? await AsyncStorage.getItem("userData") : null;
          } catch (asyncError) {
            console.warn("AsyncStorage not available");
          }
        }
        
        if (storedToken) {
          ApiService.setToken(storedToken);
          if (storedUser) {
            const userData = JSON.parse(storedUser);
            return { token: storedToken, user: parseUserData(userData) };
          }
        }
        return { token: null, user: null };
      } catch (error) {
        console.error("Error loading stored data:", error);
        return { token: null, user: null };
      }
    })();

    return Promise.race([loadPromise, timeoutPromise]);
  } catch (error) {
    console.error("Error in loadStoredData:", error);
    return { token: null, user: null };
  }
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [pendingLocation, setPendingLocation] = useState(false);
  const pendingAuth = useRef<{ token: string; user: any } | null>(null);
  const isMounted = useRef(true);

  useEffect(() => {
    ApiService.setOnUnauthorized(async () => {
      await clearStoredAuth();
      if (isMounted.current) setUser(null);
    });

    loadStoredData().then(async ({ token }) => {
      if (!isMounted.current) return;

      if (token) {
        try {
          const profile = await ApiService.getProfile();
          if (isMounted.current) {
            setUser(parseUserData(profile));
          }
        } catch {
          await clearStoredAuth();
          if (isMounted.current) setUser(null);
        }
      }

      if (isMounted.current) setIsLoading(false);
    });

    return () => {
      isMounted.current = false;
    };
  }, []);

  const login = async (email: string, password: string) => {
    try {
      const response = await ApiService.login(email, password);
      const { user: userData, token } = response;
      
      if (isMounted.current) {
        try {
          await SecureStore.setItemAsync("authToken", token);
          await SecureStore.setItemAsync("userData", JSON.stringify(userData));
        } catch (e) {}
        
        try {
          await AsyncStorage.setItem("authToken", token);
          await AsyncStorage.setItem("userData", JSON.stringify(userData));
        } catch (asyncError) {
          console.warn("AsyncStorage not available");
        }
        
        ApiService.setToken(token);
        pendingAuth.current = { token, user: userData };
      }
    } catch (error: any) {
      throw new Error(error.response?.data?.error || "Erreur de connexion");
    }
  };

  const finalizeAuth = () => {
    if (pendingAuth.current && isMounted.current) {
      setUser(parseUserData(pendingAuth.current.user));
      pendingAuth.current = null;

      refreshUser();

      const pushTokenPromise = registerForPushNotificationsAsync();
      pushTokenPromise.then((pushToken) => {
        if (pushToken) {
          ApiService.updatePushToken(pushToken).catch((e) =>
            console.warn("Failed to register push token:", e)
          );
        }
      });
    }
  };

  const register = async (data: RegisterData) => {
    try {
      await ApiService.register(data);
      if (isMounted.current) {
        setPendingLocation(true);
      }
    } catch (error: any) {
      throw new Error(error.response?.data?.error || "Erreur d'inscription");
    }
  };

  const logout = async () => {
    await clearStoredAuth();
    if (isMounted.current) setUser(null);
  };

  const updateHealthRecord = async (data: { weight?: string; blood_pressure?: string; blood_sugar?: string }) => {
    try {
      await ApiService.updateHealthRecord(data);
      await refreshUser();
    } catch (error: any) {
      throw new Error(error.response?.data?.error || "Erreur lors de la mise à jour");
    }
  };

  const updateProfile = async (data: { name?: string; phone?: string; photoUrl?: string; email?: string }) => {
    try {
      const apiData: { name?: string; phone?: string; photo_url?: string; email?: string } = {};
      if (data.name) apiData.name = data.name;
      if (data.phone) apiData.phone = data.phone;
      if (data.photoUrl) apiData.photo_url = data.photoUrl;
      if (data.email) apiData.email = data.email;
      
      const updatedUser = await ApiService.updateProfile(apiData);
      if (isMounted.current) {
        setUser(parseUserData(updatedUser));
      }
    } catch (error: any) {
      throw new Error(error.response?.data?.error || "Erreur lors de la mise à jour du profil");
    }
  };

  const clearPendingLocation = () => {
    if (isMounted.current) setPendingLocation(false);
  };

  const deleteAccount = async () => {
    try {
      await ApiService.deleteAccount();
      await clearStoredAuth();
      if (isMounted.current) {
        setUser(null);
        pendingAuth.current = null;
      }
    } catch (error: any) {
      throw new Error(error.response?.data?.error || "Erreur lors de la suppression");
    }
  };

  const refreshUser = async () => {
    try {
      const userData = await ApiService.getProfile();
      if (isMounted.current) {
        setUser(parseUserData(userData));
      }
    } catch (error) {
      console.error("Error refreshing user:", error);
    }
  };

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user, isLoading, pendingLocation, clearPendingLocation, login, register, finalizeAuth, logout, updateHealthRecord, updateProfile, refreshUser, deleteAccount }}>
      {children}
    </AuthContext.Provider>
  );
};