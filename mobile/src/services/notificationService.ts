import { isRunningInExpoGo } from "expo";
import * as Device from "expo-device";

/** Push distant non supporté dans Expo Go (SDK 53+). Utiliser un development build. */
const isExpoGo = isRunningInExpoGo();

async function getNotificationsModule() {
  if (isExpoGo) return null;
  return import("expo-notifications");
}

export const registerForPushNotificationsAsync = async (): Promise<string | null> => {
  if (isExpoGo) {
    return null;
  }

  if (!Device.isDevice) {
    console.log("Not a physical device, push notifications disabled");
    return null;
  }

  const Notifications = await getNotificationsModule();
  if (!Notifications) return null;

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
    }),
  });

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== "granted") {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== "granted") {
    console.log("Push notification permission not granted");
    return null;
  }

  try {
    const tokenData = await Notifications.getExpoPushTokenAsync({
      projectId: "70ee013f-0759-4ad2-ba20-3ddc8b23e6a1",
    });
    return tokenData.data;
  } catch (error) {
    console.log("Error getting push token:", error);
    return null;
  }
};

export const setupNotificationListeners = (
  onReceived: (notification: import("expo-notifications").Notification) => void,
  onResponseReceived: (response: import("expo-notifications").NotificationResponse) => void
) => {
  if (isExpoGo) {
    return () => {};
  }

  let cleanup: (() => void) | null = null;

  getNotificationsModule().then((Notifications) => {
    if (!Notifications) return;
    const notificationListener = Notifications.addNotificationReceivedListener(onReceived);
    const responseListener = Notifications.addNotificationResponseReceivedListener(onResponseReceived);
    cleanup = () => {
      Notifications.removeNotificationSubscription(notificationListener);
      Notifications.removeNotificationSubscription(responseListener);
    };
  });

  return () => cleanup?.();
};

export const scheduleLocalNotification = async (
  title: string,
  body: string,
  data?: Record<string, any>
) => {
  if (isExpoGo) return;

  const Notifications = await getNotificationsModule();
  if (!Notifications) return;

  await Notifications.scheduleNotificationAsync({
    content: { title, body, data },
    trigger: null,
  });
};
