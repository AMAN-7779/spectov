import express from "express";
import { randomBytes, randomUUID, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { SignJWT, jwtVerify } from "jose";
import { database, signingKey } from "../data/accountDatabase.js";

const hashPassword = promisify(scrypt);
const router = express.Router();
const cookieName = "webmorph_session";
const cookieOptions = { httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production", path: "/api" };
const lifetime = 8 * 60 * 60;
const issuer = "webmorph";
const audience = "payments-dashboard";
const now = () => Math.floor(Date.now() / 1000);

// Limit expensive password checks. Expired buckets are discarded every ten minutes.
const attempts = new Map();
setInterval(() => attempts.clear(), 600000).unref();
function limitAttempts(req, res, next) {
  const count = (attempts.get(req.ip) || 0) + 1;
  attempts.set(req.ip, count);
  if (count > 40) return res.status(429).json({error: "Too many attempts. Try again in ten minutes."});
  next();
}
const asyncRoute = handler => (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);

async function startSession(res, account) {
  const sessionId = randomUUID();
  const expires = now() + lifetime;
  const token = await new SignJWT({}).setProtectedHeader({ alg: "HS256" }).setIssuedAt()
    .setIssuer(issuer).setAudience(audience).setSubject(account.id).setJti(sessionId)
    .setExpirationTime(expires).sign(signingKey);
  database.prepare("DELETE FROM sessions WHERE expires <= ?").run(now());
  database.prepare("INSERT INTO sessions VALUES (?, ?, ?)").run(sessionId, account.id, expires);
  res.cookie(cookieName, token, { ...cookieOptions, maxAge: lifetime * 1000 });
  res.json({ user: { email: account.email } });
}

export const requireAccount = asyncRoute(async (req, res, next) => {
  const token = (req.headers.cookie || "").split(/;\s*/).find(item => item.startsWith(cookieName + "="))?.slice(cookieName.length + 1);
  let claims;
  try {
    claims = (await jwtVerify(token || "", signingKey, { algorithms: ["HS256"], issuer, audience,
      requiredClaims: ["sub", "exp", "jti"] })).payload;
  } catch { return res.status(401).json({ error: "Please sign in to open your dashboard." }); }
  const account = database.prepare(`SELECT accounts.id, accounts.email FROM accounts JOIN sessions
    ON accounts.id = sessions.account_id WHERE sessions.id=? AND accounts.id=? AND sessions.expires>?`).get(claims.jti, claims.sub, now());
  if (!account) return res.status(401).json({ error: "Your session has ended. Please sign in again." });
  req.account = account;
  req.sessionId = claims.jti;
  next();
});

for (const action of ["register", "login"]) {
  router.post("/" + action, limitAttempts, asyncRoute(async (req, res) => {
    const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const password = req.body.password;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || typeof password !== "string" ||
        password.length > 256 || !password.length || (action === "register" && password.length < 10)) {
      return res.status(400).json({ error: "Enter a valid email and password. New passwords need 10 to 256 characters." });
    }
    const existing = database.prepare("SELECT * FROM accounts WHERE email=?").get(email);
    if (action === "register") {
      const account = { id: randomUUID(), email };
      const salt = randomBytes(16).toString("hex");
      const hash = await hashPassword(password, salt, 64);
      const inserted = database.prepare("INSERT INTO accounts VALUES (?, ?, ?, ?) ON CONFLICT(email) DO NOTHING")
        .run(account.id, email, hash.toString("hex"), salt);
      if (!inserted.changes) return res.status(409).json({ error: "This account already exists. Sign in instead." });
      return startSession(res, account);
    }
    const actual = await hashPassword(password, existing?.salt || "missing-account-padding", 64);
    if (!existing || !timingSafeEqual(actual, Buffer.from(existing.password_hash, "hex"))) {
      return res.status(401).json({ error: "Email or password is incorrect." });
    }
    return startSession(res, existing);
  }));
}
router.get("/session", requireAccount, (req, res) => res.json({ user: { email: req.account.email } }));
router.post("/logout", requireAccount, (req, res) => {
  database.prepare("DELETE FROM sessions WHERE id=?").run(req.sessionId);
  res.clearCookie(cookieName, cookieOptions).json({ ok: true });
});
export default router;
