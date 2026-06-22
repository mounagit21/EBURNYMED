import cron from "node-cron";
import prisma from "../config/prisma";
import { sendPushNotification } from "./notificationService";

export const startAppointmentReminderCron = () => {
  cron.schedule("*/15 * * * *", async () => {
    console.log("[CRON] Checking for upcoming appointments...");

    try {
      const now = new Date();
      const inTwoHours = new Date(now.getTime() + 2 * 60 * 60 * 1000);

      const targetHour = inTwoHours.getHours();
      const targetMinute = inTwoHours.getMinutes();
      const targetDateStr = inTwoHours.toISOString().split("T")[0];

      const appointments = await prisma.appointment.findMany({
        where: {
          status: "confirme",
          reminderSent: false,
        },
        include: {
          patient: { select: { id: true, name: true, pushToken: true } },
          doctor: { select: { id: true, name: true, pushToken: true } },
        },
      });

      for (const appointment of appointments) {
        const appointmentDateStr = appointment.date.toISOString().split("T")[0];

        if (appointmentDateStr !== targetDateStr) continue;

        const appointmentTimeMinutes = parseInt(appointment.time.split(":")[0]) * 60 + parseInt(appointment.time.split(":")[1]);
        const targetMinutes = targetHour * 60 + targetMinute;

        if (appointmentTimeMinutes !== targetMinutes) continue;

        const formattedDate = new Date(appointment.date).toLocaleDateString("fr-FR", {
          weekday: "long",
          year: "numeric",
          month: "long",
          day: "numeric",
        });

        const reminderMessage = `Rappel : Votre rendez-vous EburnyMED commence dans 2 heures (${formattedDate} à ${appointment.time}).`;

        if (appointment.patient.pushToken) {
          await sendPushNotification({
            to: appointment.patient.pushToken,
            title: "Rappel de RDV",
            body: `Bonjour ${appointment.patient.name}, ${reminderMessage}`,
            data: { type: "appointment_reminder", appointmentId: appointment.id },
          });
        }

        if (appointment.doctor.pushToken) {
          await sendPushNotification({
            to: appointment.doctor.pushToken,
            title: "Rappel de RDV",
            body: `Dr ${appointment.doctor.name}, ${reminderMessage}`,
            data: { type: "appointment_reminder", appointmentId: appointment.id },
          });
        }

        await prisma.appointment.update({
          where: { id: appointment.id },
          data: { reminderSent: true },
        });

        console.log(`[CRON] Sent reminder for appointment ${appointment.id}`);
      }
    } catch (error: any) {
      console.error("[CRON] Error sending reminders:", error.message);
    }
  });

  console.log("[CRON] Appointment reminder job scheduled (every 15 minutes)");
};
