import express from "express";
import { fileURLToPath } from "node:url";
import apiRoutes from "./routes/api.js";
import authentication, { requireAccount } from "./routes/authentication.js";

const app = express();
const port = process.env.PORT || 5058;
app.use("/api", (req, res, next) => {
  res.set("Cache-Control", "no-store");
  if (req.method === "POST" && !req.is("application/json")) {
    return res.status(415).json({ error: "Send a JSON request." });
  }
  next();
});
app.use(express.json({limit: "16kb"}));
app.get("/api/health", (req, res) => res.json({status: "ok", service: "webmorph-backend"}));
app.use("/api/auth", authentication);
app.use("/api", requireAccount, apiRoutes);
if (process.env.NODE_ENV === "production") {
  const dashboard = fileURLToPath(new URL("../../frontend/dist/", import.meta.url));
  app.use(express.static(dashboard));
}
app.listen(port, () => console.log(`WebMorph backend running on http://localhost:${port}`));
