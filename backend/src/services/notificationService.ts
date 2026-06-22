import prisma from "../config/prisma";

const EXPO_PUSH_API = "https://exp.host/--/api/v2/push/send";

interface PushNotification {
  to: string;
  title: string;
  body: string;
  data?: Record<string, any>;
}

export const sendPushNotification = async (notification: PushNotification): Promise<boolean> => {
  try {
    const response = await fetch(EXPO_PUSH_API, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(notification),
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error("Expo push error:", errorData);
      return false;
    }

    console.log("Push notification sent:", notification.to);
    return true;
  } catch (error: any) {
    console.error("Push notification error:", error.message);
    return false;
  }
};

export const sendAppointmentReminder = async (appointmentId: number) => {
  try {
    const appointment = await prisma.appointment.findUnique({
      where: { id: appointmentId },
      include: {
        patient: { select: { id: true, name: true, pushToken: true } },
        doctor: { select: { id: true, name: true, pushToken: true } },
      },
    });

    if (!appointment) {
      console.log(`Appointment ${appointmentId} not found`);
      return;
    }

    const appointmentDate = new Date(appointment.date);
    const formattedDate = appointmentDate.toLocaleDateString("fr-FR", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });

    const reminderMessage = `Rappel : Votre rendez-vous EburnyMED commence dans 2 heures (${formattedDate} à ${appointment.time}).`;

    const notifications: PushNotification[] = [];

    if (appointment.patient.pushToken) {
      notifications.push({
        to: appointment.patient.pushToken,
        title: "Rappel de RDV",
        body: `Bonjour ${appointment.patient.name}, ${reminderMessage}`,
        data: { type: "appointment_reminder", appointmentId: appointment.id },
      });
    }

    if (appointment.doctor.pushToken) {
      notifications.push({
        to: appointment.doctor.pushToken,
        title: "Rappel de RDV",
        body: `Dr ${appointment.doctor.name}, ${reminderMessage}`,
        data: { type: "appointment_reminder", appointmentId: appointment.id },
      });
    }

    for (const notification of notifications) {
      await sendPushNotification(notification);
    }

    await prisma.appointment.update({
      where: { id: appointmentId },
      data: { reminderSent: true },
    });

    console.log(`Reminder sent for appointment ${appointmentId}`);
  } catch (error: any) {
    console.error("Send appointment reminder error:", error.message);
  }
};

export const sendChatNotification = async (
  receiverId: number,
  senderName: string,
  message: string
) => {
  try {
    const receiver = await prisma.user.findUnique({
      where: { id: receiverId },
      select: { pushToken: true },
    });

    if (!receiver?.pushToken) {
      console.log(`User ${receiverId} has no push token`);
      return;
    }

    const truncatedMessage = message.length > 100 ? message.substring(0, 100) + "..." : message;

    await sendPushNotification({
      to: receiver.pushToken,
      title: `Nouveau message de ${senderName}`,
      body: truncatedMessage,
      data: { type: "chat_message", fromUserId: receiverId },
    });

    console.log(`Chat notification sent to user ${receiverId}`);
  } catch (error: any) {
    console.error("Send chat notification error:", error.message);
  }
};
