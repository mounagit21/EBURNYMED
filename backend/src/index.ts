import "./config/env";
import express from "express";
import cors from "cors";
import multer from "multer";
import path from "path";
import fs from "fs";
import routes from "./routes/routes";
import prisma from "./config/prisma";
import { startAppointmentReminderCron } from "./services/cronService";
import { PORT, BASE_URL } from "./config/env";

startAppointmentReminderCron();

const app = express();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, "../uploads");
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  },
});

const upload = multer({ storage });

// Middleware
app.use(cors({
  origin: "*",
  methods: ["GET", "POST", "PUT", "DELETE"],
  allowedHeaders: ["Content-Type", "Authorization"],
}));
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));

const mimeTypes: Record<string, string> = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.pdf': 'application/pdf',
  '.mp4': 'video/mp4',
  '.m4a': 'audio/mp4',
  '.webm': 'audio/webm',
  '.wav': 'audio/wav',
  '.3gp': 'audio/3gpp',
};

app.use("/uploads", (req, res, next) => {
  const filePath = path.join(__dirname, "../uploads", req.path);
  const ext = path.extname(filePath).toLowerCase();
  if (mimeTypes[ext]) {
    res.setHeader('Content-Type', mimeTypes[ext]);
  }
  next();
}, express.static(path.join(__dirname, "../uploads")));

// Upload endpoint (for React Native)
app.post("/api/upload", express.json({ limit: "50mb" }), async (req, res) => {
  try {
    let { uri, type } = req.body;
    
    if (!uri || typeof uri !== "string") {
      return res.status(400).json({ error: "URI invalide" });
    }
    
    const uploadDir = path.join(__dirname, "../uploads");
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    
    let buffer: Buffer;
    let ext = type === "video" ? "mp4" : 
              type === "document" ? "pdf" : 
              type === "voice" || type === "audio" ? "m4a" : "jpg";
    
    // Case 1: Base64 data URI
    const base64Match = /data:([^;]+);base64,(.+)/.exec(uri);
    if (base64Match) {
      const mimeType = base64Match[1];
      buffer = Buffer.from(base64Match[2], "base64");
      // Only override extension if it's a known image type
      if (mimeType.startsWith("image/") && mimeType !== "image/svg+xml") {
        ext = mimeType.split("/")[1]?.replace("jpeg", "jpg") || ext;
      }
    } 
    // Case 2: HTTP URL
    else if (uri.startsWith("http://") || uri.startsWith("https://")) {
      try {
        const axios = require("axios");
        const response = await axios.get(uri, { responseType: "arraybuffer" });
        buffer = Buffer.from(response.data);
        if (!ext || ext === "jpg") ext = type === "video" ? "mp4" : "jpg";
      } catch (err: any) {
        console.error("Download error:", err.message);
        return res.status(400).json({ error: "Impossible de télécharger" });
      }
    }
    // Case 3: React Native asset URI (starts with ph:// or file://)
    else if (uri.startsWith("ph://") || uri.startsWith("file://") || uri.startsWith("/")) {
      return res.status(400).json({ error: "Format non supporté" });
    }
    // Unknown
    else {
      return res.status(400).json({ error: "Format non supporté" });
    }
    
    if (!buffer) {
      return res.status(400).json({ error: "Aucune données" });
    }
    
    const filename = Date.now() + "-" + Math.round(Math.random() * 1e9) + "." + ext;
    const filepath = path.join(uploadDir, filename);
    fs.writeFileSync(filepath, buffer);
    res.json({ url: `${BASE_URL}/uploads/${filename}` });
  } catch (error) {
    console.error("Upload error:", error);
    res.status(500).json({ error: "Erreur lors de l'upload" });
  }
});

// Routes
app.use("/api", routes);

// Health check
app.get("/", (req, res) => {
  res.json({ status: "OK", message: "Eburny Med API is running" });
});

// Page de vérification d'ordonnance par QR Code
const verificationHtml = (data: any) => `
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Vérification d'ordonnance - EburnyMed</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: linear-gradient(135deg, #fce4ec, #ffffff, #e8f5e9); min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 20px; }
    .card { background: white; border-radius: 24px; padding: 40px; max-width: 480px; width: 100%; box-shadow: 0 10px 40px rgba(0,0,0,0.08); text-align: center; }
    .logo { font-size: 24px; font-weight: bold; color: #E11D48; margin-bottom: 8px; }
    .subtitle { color: #666; font-size: 14px; margin-bottom: 32px; }
    .badge { display: inline-flex; align-items: center; gap: 8px; padding: 12px 24px; border-radius: 50px; font-size: 16px; font-weight: 600; margin-bottom: 24px; }
    .badge.success { background: #D1FAE5; color: #059669; }
    .badge.warning { background: #FEF3C7; color: #D97706; }
    .badge.error { background: #FEE2E2; color: #DC2626; }
    .icon { font-size: 48px; margin-bottom: 16px; }
    .info { text-align: left; background: #f8f9fa; border-radius: 16px; padding: 20px; margin-bottom: 24px; }
    .info-row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #eee; }
    .info-row:last-child { border-bottom: none; }
    .label { color: #666; font-size: 13px; }
    .value { color: #1a1a1a; font-weight: 600; font-size: 14px; }
    .footer { color: #999; font-size: 12px; margin-top: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="logo">EburnyMed</div>
    <div class="subtitle">Vérification d'authenticité d'ordonnance</div>
    <div class="icon">${data.badge === 'success' ? '✅' : data.badge === 'warning' ? '⚠️' : '❌'}</div>
    <div class="badge ${data.badge}">${data.message}</div>
    <div class="info">
      <div class="info-row"><span class="label">N° Ordonnance</span><span class="value">${data.prescription?.uniqueId || 'N/A'}</span></div>
      <div class="info-row"><span class="label">Patient</span><span class="value">${data.prescription?.patientName || 'N/A'}</span></div>
      <div class="info-row"><span class="label">Médecin</span><span class="value">${data.prescription?.doctorName || 'N/A'}${data.prescription?.doctorSpeciality ? ' (' + data.prescription.doctorSpeciality + ')' : ''}</span></div>
      <div class="info-row"><span class="label">Date</span><span class="value">${data.prescription?.date ? new Date(data.prescription.date).toLocaleDateString('fr-FR') : 'N/A'}</span></div>
      <div class="info-row"><span class="label">Statut</span><span class="value" style="color: ${data.badge === 'success' ? '#059669' : data.badge === 'warning' ? '#D97706' : '#DC2626'}">${data.prescription?.status || 'N/A'}</span></div>
    </div>
    <div class="footer">EburnyMed - Plateforme de Télémédecine</div>
  </div>
</body>
</html>`;

app.get("/verify-prescription/:uniqueId", async (req, res) => {
  try {
    const { uniqueId } = req.params;
    const prescription = await prisma.prescription.findUnique({
      where: { uniqueId },
      include: {
        doctor: { select: { name: true, speciality: true } },
        patient: { select: { name: true } },
      },
    });

    let data: any;
    if (!prescription) {
      data = {
        valid: false,
        message: "Ordonnance non valide",
        badge: "error",
        status: "invalide",
        prescription: { uniqueId, patientName: "N/A", doctorName: "N/A", doctorSpeciality: "", date: null, status: "Invalide" },
      };
    } else {
      const isExpired = prescription.status === "Expirée";
      const isRevoked = prescription.status === "Révoquée";
      const isValid = prescription.status === "Valide";
      let badge = "error", message = "";
      if (isValid) { badge = "success"; message = "Ordonnance authentique et vérifiée"; }
      else if (isExpired) { badge = "warning"; message = "Ordonnance expirée"; }
      else if (isRevoked) { badge = "error"; message = "Ordonnance révoquée"; }

      data = {
        valid: isValid,
        message,
        badge,
        status: prescription.status,
        prescription: {
          uniqueId: prescription.uniqueId,
          patientName: prescription.patientName,
          doctorName: prescription.doctorName,
          doctorSpeciality: prescription.doctorSpeciality,
          date: prescription.createdAt,
          status: prescription.status,
        },
      };
    }

    res.send(verificationHtml(data));
  } catch (error) {
    res.status(500).send("Erreur de vérification");
  }
});

// Error handling
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error(err.stack);
  res.status(500).json({ error: "Erreur serveur interne" });
});

app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});

export default app;