import { Request, Response, NextFunction } from "express";
import { User } from "../types/index";
export interface AuthRequest extends Request {
    user?: User;
    userId?: number;
}
export declare const authMiddleware: (req: AuthRequest, res: Response, next: NextFunction) => Response<any, Record<string, any>> | undefined;
export declare const generateToken: (user: User) => string;
export declare const generateRefreshToken: (user: User) => string;
//# sourceMappingURL=auth.d.ts.map