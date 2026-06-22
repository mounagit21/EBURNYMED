import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { User } from "../types/index";
import { JWT_SECRET } from "../config/env";

export interface AuthRequest extends Request {
  user?: User;
  userId?: number;
}

export const authMiddleware = (req: AuthRequest, res: Response, next: NextFunction) => {
  const token = req.header("Authorization")?.replace("Bearer ", "");

  if (!token) {
    return res.status(401).json({ error: "Accès refusé. Token requis." });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as User & { id: number };
    req.user = decoded;
    req.userId = decoded.id;
    next();
  } catch (error) {
    return res.status(401).json({ error: "Token invalide ou expiré." });
  }
};

export const isAdmin = (req: AuthRequest, res: Response, next: NextFunction) => {
  if (req.user?.role !== "admin") {
    return res.status(403).json({ error: "Accès refusé. Réservé aux administrateurs." });
  }
  next();
};

export const generateToken = (user: User): string => {
  return jwt.sign(
    { id: user.id, email: user.email, name: user.name, role: user.role },
    JWT_SECRET,
    { expiresIn: "7d" }
  );
};

export const generateRefreshToken = (user: User): string => {
  return jwt.sign(
    { id: user.id },
    JWT_SECRET + "_refresh",
    { expiresIn: "30d" }
  );
};