import { Router } from "express";
import { authenticateToken } from "../middleware/auth";
import { login } from "../services/authService";

const router = Router();

router.post("/login", async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      res.status(400).json({ error: "用户名和密码不能为空" });
      return;
    }

    const result = await login(username, password);
    if (!result) {
      res.status(401).json({ error: "用户名或密码错误" });
      return;
    }

    res.json({
      token: result.token,
      user: result.user,
    });
  } catch (err) {
    console.error("登录错误:", err);
    res.status(500).json({ error: "登录失败" });
  }
});

router.get("/me", authenticateToken, async (req, res) => {
  // #region debug-point H1:auth-me-entry
  (() => {
    const u = "http://127.0.0.1:7777/event",
      s = "parent-auth-crash";
    fetch(u, {
      method: "POST",
      body: JSON.stringify({
        sessionId: s,
        runId: "post-fix",
        hypothesisId: "H1",
        location: "routes/auth.ts:30",
        msg: "[DEBUG] /api/auth/me called",
        data: {
          hasUser: !!req.user,
          user: req.user,
          authHeader: req.headers["authorization"],
        },
        ts: Date.now(),
      }),
    }).catch(() => {});
  })();
  // #endregion
  if (!req.user) {
    // #region debug-point H1:auth-me-no-user
    (() => {
      const u = "http://127.0.0.1:7777/event",
        s = "parent-auth-crash";
      fetch(u, {
        method: "POST",
        body: JSON.stringify({
          sessionId: s,
          runId: "post-fix",
          hypothesisId: "H1",
          location: "routes/auth.ts:32",
          msg: "[DEBUG] /api/auth/me no req.user, returning 401",
          data: {},
          ts: Date.now(),
        }),
      }).catch(() => {});
    })();
    // #endregion
    res.status(401).json({ error: "未登录" });
    return;
  }
  // #region debug-point H1:auth-me-success
  (() => {
    const u = "http://127.0.0.1:7777/event",
      s = "parent-auth-crash";
    fetch(u, {
      method: "POST",
      body: JSON.stringify({
        sessionId: s,
        runId: "post-fix",
        hypothesisId: "H1",
        location: "routes/auth.ts:36",
        msg: "[DEBUG] /api/auth/me success",
        data: { user: req.user },
        ts: Date.now(),
      }),
    }).catch(() => {});
  })();
  // #endregion
  res.json({ user: req.user });
});

export default router;
