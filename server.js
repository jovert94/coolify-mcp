import express from "express";
import fetch from "node-fetch";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 4000;
const COOLIFY_URL = process.env.COOLIFY_URL;
const COOLIFY_API_KEY = process.env.COOLIFY_API_KEY;

// 🧠 Endpoint raíz de prueba
app.get("/", (req, res) => {
  res.json({ status: "ok", message: "Servidor MCP de Coolify activo 🚀" });
});

// 🔹 Listar aplicaciones desplegadas en Coolify
app.get("/apps", async (req, res) => {
  try {
    const response = await fetch(`${COOLIFY_URL}/api/v1/applications`, {
      headers: { Authorization: `Bearer ${COOLIFY_API_KEY}` },
    });
    const data = await response.json();
    res.json(data);
  } catch (error) {
    console.error("Error al obtener aplicaciones:", error.message);
    res.status(500).json({ error: "No se pudieron obtener las aplicaciones." });
  }
});

// 🔹 Desplegar una aplicación por ID o nombre
app.post("/deploy", async (req, res) => {
  const { id } = req.body;
  if (!id) return res.status(400).json({ error: "Falta el ID de la app" });

  try {
    const response = await fetch(
      `${COOLIFY_URL}/api/v1/applications/${id}/deploy`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${COOLIFY_API_KEY}` },
      }
    );
    const data = await response.json();
    res.json({ message: "Despliegue iniciado 🚀", data });
  } catch (error) {
    console.error("Error al desplegar:", error.message);
    res.status(500).json({ error: "Error al iniciar el despliegue." });
  }
});

// 🔹 Obtener logs de una app
app.get("/logs/:id", async (req, res) => {
  const { id } = req.params;
  try {
    const response = await fetch(
      `${COOLIFY_URL}/api/v1/applications/${id}/logs`,
      { headers: { Authorization: `Bearer ${COOLIFY_API_KEY}` } }
    );
    const data = await response.json();
    res.json(data);
  } catch (error) {
    console.error("Error al obtener logs:", error.message);
    res.status(500).json({ error: "No se pudieron obtener los logs." });
  }
});

app.listen(PORT, () => {
  console.log(`✅ MCP server activo en http://localhost:${PORT}`);
});
