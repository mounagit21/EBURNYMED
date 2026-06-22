import React from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createStackNavigator } from "@react-navigation/stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { useAuth } from "../contexts/AuthContext";
import { SearchProvider } from "../contexts/SearchContext";
import WelcomeScreen from "../screens/WelcomeScreen";
import LoginScreen from "../screens/LoginScreen";
import RegisterScreen from "../screens/RegisterScreen";
import PatientDashboardScreen from "../screens/PatientDashboardScreen";
import DoctorDashboardScreen from "../screens/DoctorDashboardScreen";
import SearchDoctorsScreen from "../screens/SearchDoctorsScreen";
import DoctorProfileScreen from "../screens/DoctorProfileScreen";
import AppointmentsScreen from "../screens/AppointmentsScreen";
import MessagesScreen from "../screens/MessagesScreen";
import ProfileScreen from "../screens/ProfileScreen";
import DoctorAgendaScreen from "../screens/DoctorAgendaScreen";
import PatientHealthRecordScreen from "../screens/PatientHealthRecordScreen";
import AvailabilityScreen from "../screens/AvailabilityScreen";
import AgendaHistoryScreen from "../screens/AgendaHistoryScreen";
import DoctorLocationScreen from "../screens/DoctorLocationScreen";
import PaymentScreen from "../screens/PaymentScreen";
import PatientLocationScreen from "../screens/PatientLocationScreen";
import PatientListScreen from "../screens/PatientListScreen";
import PrescriptionFormScreen from "../screens/PrescriptionFormScreen";
import PrescriptionViewScreen from "../screens/PrescriptionViewScreen";
import MyPrescriptionsScreen from "../screens/MyPrescriptionsScreen";
import ForgotPasswordEmailScreen from "../screens/ForgotPasswordEmailScreen";
import ForgotPasswordOTPScreen from "../screens/ForgotPasswordOTPScreen";
import ForgotPasswordNewPasswordScreen from "../screens/ForgotPasswordNewPasswordScreen";
import DoctorVerificationScreen from "../screens/DoctorVerificationScreen";
import SupportScreen from "../screens/SupportScreen";
import { StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";

export type RootStackParamList = {
  Welcome: undefined;
  Login: undefined;
  Register: undefined;
  ForgotPasswordEmail: undefined;
  ForgotPasswordOTP: { email: string };
  ForgotPasswordNewPassword: { email: string; code: string };
  Support: undefined;
  Main: undefined;
  DoctorProfile: { id: string };
  PatientHealthRecord: { patientId: number; patientName: string; patientPhoto?: string; patientAge?: number; patientSex?: string; fromPrescription?: boolean };
  Availability: undefined;
  AgendaHistory: undefined;
  DoctorLocation: undefined;
  Payment: undefined;
  PatientLocation: undefined;
  PatientList: undefined;
  PrescriptionForm: { patientId: number; patientName: string; patientAge?: number; patientSex?: string; patientPhoto?: string };
  PrescriptionView: { prescriptionId: number };
  DoctorVerification: undefined;
};

export type TabParamList = {
  Dashboard: undefined;
  Search: { specialty?: string };
  Appointments: undefined;
  Messages: undefined;
  Profile: undefined;
  Agenda: undefined;
};

const Stack = createStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<TabParamList>();

const TabNavigator = () => {
  const { user } = useAuth();

  const PatientTabs = () => (
    <Tab.Navigator
      detachInactiveScreens={false}
      screenOptions={{
        tabBarStyle: styles.tabBar,
        tabBarActiveTintColor: "#E11D48",
        tabBarInactiveTintColor: "#666",
        headerShown: false,
        freezeOnBlur: false,
      }}
    >
      <Tab.Screen
        name="Dashboard"
        component={PatientDashboardScreen}
        options={{
          tabBarIcon: ({ color, focused }) => <Ionicons name={focused ? "home" : "home-outline"} size={24} color={color} />,
          tabBarLabel: "Accueil",
        }}
      />
      <Tab.Screen
        name="Search"
        component={SearchDoctorsScreen}
        options={{
          tabBarIcon: ({ color, focused }) => <Ionicons name={focused ? "search" : "search-outline"} size={24} color={color} />,
          tabBarLabel: "Recherche",
        }}
      />
      <Tab.Screen
        name="Appointments"
        component={AppointmentsScreen}
        options={{
          tabBarIcon: ({ color, focused }) => <Ionicons name={focused ? "calendar" : "calendar-outline"} size={24} color={color} />,
          tabBarLabel: "RDV",
        }}
      />
      <Tab.Screen
        name="Messages"
        component={MessagesScreen}
        options={{
          tabBarIcon: ({ color, focused }) => <Ionicons name={focused ? "chatbubbles" : "chatbubbles-outline"} size={24} color={color} />,
          tabBarLabel: "Messages",
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          tabBarIcon: ({ color, focused }) => <Ionicons name={focused ? "person" : "person-outline"} size={24} color={color} />,
          tabBarLabel: "Profil",
        }}
      />
    </Tab.Navigator>
  );

  const DoctorTabs = () => (
    <Tab.Navigator
      detachInactiveScreens={false}
      screenOptions={{
        tabBarStyle: styles.tabBar,
        tabBarActiveTintColor: "#E11D48",
        tabBarInactiveTintColor: "#666",
        headerShown: false,
        freezeOnBlur: false,
      }}
    >
      <Tab.Screen
        name="Dashboard"
        component={DoctorDashboardScreen}
        options={{
          tabBarIcon: ({ color, focused }) => <Ionicons name={focused ? "home" : "home-outline"} size={24} color={color} />,
          tabBarLabel: "Accueil",
        }}
      />
      <Tab.Screen
        name="Agenda"
        component={DoctorAgendaScreen}
        options={{
          tabBarIcon: ({ color, focused }) => <Ionicons name={focused ? "calendar" : "calendar-outline"} size={24} color={color} />,
          tabBarLabel: "Agenda",
        }}
      />
      <Tab.Screen
        name="Messages"
        component={MessagesScreen}
        options={{
          tabBarIcon: ({ color, focused }) => <Ionicons name={focused ? "chatbubbles" : "chatbubbles-outline"} size={24} color={color} />,
          tabBarLabel: "Messages",
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          tabBarIcon: ({ color, focused }) => <Ionicons name={focused ? "person" : "person-outline"} size={24} color={color} />,
          tabBarLabel: "Profil",
        }}
      />
    </Tab.Navigator>
  );

  return user?.role === "medecin" ? <DoctorTabs /> : <PatientTabs />;
};

export default function AppNavigator() {
  const { isAuthenticated } = useAuth();

  return (
    <SearchProvider>
      <NavigationContainer>
        <Stack.Navigator
          detachInactiveScreens={false}
          initialRouteName={isAuthenticated ? undefined : "Welcome"}
          screenOptions={{ headerShown: false, freezeOnBlur: false }}
        >
          {!isAuthenticated ? (
            <>
              <Stack.Screen name="Welcome" component={WelcomeScreen} />
              <Stack.Screen name="Login" component={LoginScreen} />
              <Stack.Screen name="Register" component={RegisterScreen} />
              <Stack.Screen name="ForgotPasswordEmail" component={ForgotPasswordEmailScreen} />
              <Stack.Screen name="ForgotPasswordOTP" component={ForgotPasswordOTPScreen} />
              <Stack.Screen name="ForgotPasswordNewPassword" component={ForgotPasswordNewPasswordScreen} />
            </>
          ) : (
            <>
              <Stack.Screen name="Main" component={TabNavigator} />
              <Stack.Screen name="DoctorProfile" component={DoctorProfileScreen} />
              <Stack.Screen name="PatientHealthRecord" component={PatientHealthRecordScreen} />
              <Stack.Screen name="Availability" component={AvailabilityScreen} />
              <Stack.Screen name="AgendaHistory" component={AgendaHistoryScreen} />
              <Stack.Screen name="DoctorLocation" component={DoctorLocationScreen} />
              <Stack.Screen name="Payment" component={PaymentScreen} />
              <Stack.Screen name="PatientLocation" component={PatientLocationScreen} />
              <Stack.Screen name="PatientList" component={PatientListScreen} />
              <Stack.Screen name="PrescriptionForm" component={PrescriptionFormScreen} />
              <Stack.Screen name="PrescriptionView" component={PrescriptionViewScreen} />
              <Stack.Screen name="MyPrescriptions" component={MyPrescriptionsScreen} />
              <Stack.Screen name="DoctorVerification" component={DoctorVerificationScreen} />
              <Stack.Screen name="Support" component={SupportScreen} />
              <Stack.Screen name="ForgotPasswordEmail" component={ForgotPasswordEmailScreen} />
              <Stack.Screen name="ForgotPasswordOTP" component={ForgotPasswordOTPScreen} />
              <Stack.Screen name="ForgotPasswordNewPassword" component={ForgotPasswordNewPasswordScreen} />
            </>
          )}
        </Stack.Navigator>
      </NavigationContainer>
    </SearchProvider>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: "#fff",
    borderTopWidth: 1,
    borderTopColor: "#eee",
    paddingBottom: 8,
    paddingTop: 8,
    height: 60,
  },
});