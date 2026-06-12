import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { config } from "../config";
import { AuthPayload, JwtPayload, UserRole } from "../types";

declare global {
  namespace Express {
    interface Request {
      user?: AuthPayload;
    }
  }
}

export function authenticateToken(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  // #region debug-point H1:auth-middleware
  (() => {
    const u = "http://127.0.0.1:7777/event",
      s = "parent-auth-crash";
    fetch(u, {
      method: "POST",
      body: JSON.stringify({
        sessionId: s,
        runId: "pre-fix",
        hypothesisId: "H1",
        location: "middleware/auth.ts:14",
        msg: "[DEBUG] authenticateToken called",
        data: {
          path: req.path,
          authHeader: req.headers["authorization"],
          hasToken: !!(
            req.headers["authorization"] &&
            (req.headers["authorization"] as string).startsWith("Bearer ")
          ),
        },
        ts: Date.now(),
      }),
    }).catch(() => {});
  })();
  // #endregion
  const authHeader = req.headers["authorization"];
  const token =
    authHeader && authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;

  if (!token) {
    // #region debug-point H1:auth-middleware-no-token
    (() => {
      const u = "http://127.0.0.1:7777/event",
        s = "parent-auth-crash";
      fetch(u, {
        method: "POST",
        body: JSON.stringify({
          sessionId: s,
          runId: "pre-fix",
          hypothesisId: "H1",
          location: "middleware/auth.ts:18",
          msg: "[DEBUG] authenticateToken no token, returning 401",
          data: { path: req.path },
          ts: Date.now(),
        }),
      }).catch(() => {});
    })();
    // #endregion
    res.status(401).json({ error: "未提供认证令牌" });
    return;
  }

  try {
    const decoded = jwt.verify(token, config.jwtSecret) as JwtPayload;
    req.user = {
      userId: decoded.userId,
      role: decoded.role,
      name: decoded.name,
    };
    // #region debug-point H1:auth-middleware-success
    (() => {
      const u = "http://127.0.0.1:7777/event",
        s = "parent-auth-crash";
      fetch(u, {
        method: "POST",
        body: JSON.stringify({
          sessionId: s,
          runId: "pre-fix",
          hypothesisId: "H1",
          location: "middleware/auth.ts:29",
          msg: "[DEBUG] authenticateToken success",
          data: { user: req.user, path: req.path },
          ts: Date.now(),
        }),
      }).catch(() => {});
    })();
    // #endregion
    next();
  } catch (err) {
    // #region debug-point H1:auth-middleware-error
    (() => {
      const u = "http://127.0.0.1:7777/event",
        s = "parent-auth-crash";
      fetch(u, {
        method: "POST",
        body: JSON.stringify({
          sessionId: s,
          runId: "pre-fix",
          hypothesisId: "H1",
          location: "middleware/auth.ts:32",
          msg: "[DEBUG] authenticateToken error",
          data: { error: String(err), path: req.path },
          ts: Date.now(),
        }),
      }).catch(() => {});
    })();
    // #endregion
    res.status(403).json({ error: "认证令牌无效或已过期" });
  }
}

export function requireRole(...roles: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: "未登录" });
      return;
    }
    if (!roles.includes(req.user.role)) {
      res.status(403).json({ error: "权限不足" });
      return;
    }
    next();
  };
}
