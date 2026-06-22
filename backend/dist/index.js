"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const dotenv_1 = __importDefault(require("dotenv"));
const multer_1 = __importDefault(require("multer"));
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
const routes_1 = __importDefault(require("./routes/routes"));
dotenv_1.default.config();
const app = (0, express_1.default)();
const PORT = process.env.PORT || 3000;
const BASE_URL = process.env.BASE_URL || `http://localhost:${PORT}`;
// Configure multer for file uploads
const storage = multer_1.default.diskStorage({
    destination: (req, file, cb) => {
        const uploadDir = path_1.default.join(__dirname, "../uploads");
        if (!fs_1.default.existsSync(uploadDir)) {
            fs_1.default.mkdirSync(uploadDir, { recursive: true });
        }
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
        cb(null, uniqueSuffix + path_1.default.extname(file.originalname));
    },
});
const upload = (0, multer_1.default)({ storage });
// Middleware
app.use((0, cors_1.default)({
    origin: "*",
    methods: ["GET", "POST", "PUT", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
}));
app.use(express_1.default.json({ limit: "50mb" }));
app.use(express_1.default.urlencoded({ extended: true, limit: "50mb" }));
const mimeTypes = {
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
    const filePath = path_1.default.join(__dirname, "../uploads", req.path);
    const ext = path_1.default.extname(filePath).toLowerCase();
    if (mimeTypes[ext]) {
        res.setHeader('Content-Type', mimeTypes[ext]);
    }
    next();
}, express_1.default.static(path_1.default.join(__dirname, "../uploads")));
// Upload endpoint (for React Native)
app.post("/api/upload", express_1.default.json({ limit: "50mb" }), async (req, res) => {
    try {
        let { uri, type } = req.body;
        if (!uri || typeof uri !== "string") {
            return res.status(400).json({ error: "URI invalide" });
        }
        const uploadDir = path_1.default.join(__dirname, "../uploads");
        if (!fs_1.default.existsSync(uploadDir)) {
            fs_1.default.mkdirSync(uploadDir, { recursive: true });
        }
        let buffer;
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
                if (!ext || ext === "jpg")
                    ext = type === "video" ? "mp4" : "jpg";
            }
            catch (err) {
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
        const filepath = path_1.default.join(uploadDir, filename);
        fs_1.default.writeFileSync(filepath, buffer);
        res.json({ url: `${BASE_URL}/uploads/${filename}` });
    }
    catch (error) {
        console.error("Upload error:", error);
        res.status(500).json({ error: "Erreur lors de l'upload" });
    }
});
// Routes
app.use("/api", routes_1.default);
// Health check
app.get("/", (req, res) => {
    res.json({ status: "OK", message: "Eburny Med API is running" });
});
// Error handling
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ error: "Erreur serveur interne" });
});
app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
});
exports.default = app;
//# sourceMappingURL=index.js.map