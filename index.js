#!/usr/bin/env node

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import fetch from "node-fetch";
import dotenv from "dotenv";

dotenv.config();

const COOLIFY_URL = process.env.COOLIFY_URL;
const COOLIFY_API_KEY = process.env.COOLIFY_API_KEY;

if (!COOLIFY_URL || !COOLIFY_API_KEY) {
  console.error(
    "Error: COOLIFY_URL y COOLIFY_API_KEY deben estar configurados en las variables de entorno"
  );
  process.exit(1);
}

const server = new Server(
  {
    name: "coolify-mcp",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// Definir las herramientas disponibles
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "list_apps",
        description:
          "Lista todas las aplicaciones desplegadas en Coolify. Retorna información detallada de cada aplicación incluyendo nombre, ID, estado y configuración.",
        inputSchema: {
          type: "object",
          properties: {},
          required: [],
        },
      },
      {
        name: "deploy_app",
        description:
          "Inicia el despliegue de una aplicación en Coolify usando su ID. El ID puede obtenerse usando list_apps.",
        inputSchema: {
          type: "object",
          properties: {
            id: {
              type: "string",
              description: "El ID de la aplicación a desplegar",
            },
          },
          required: ["id"],
        },
      },
      {
        name: "get_logs",
        description:
          "Obtiene los logs de una aplicación específica en Coolify. Útil para debugging y monitoreo.",
        inputSchema: {
          type: "object",
          properties: {
            id: {
              type: "string",
              description: "El ID de la aplicación de la cual obtener logs",
            },
          },
          required: ["id"],
        },
      },
    ],
  };
});

// Manejar las llamadas a las herramientas
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    switch (name) {
      case "list_apps": {
        const response = await fetch(`${COOLIFY_URL}/api/v1/applications`, {
          headers: { Authorization: `Bearer ${COOLIFY_API_KEY}` },
        });

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(data, null, 2),
            },
          ],
        };
      }

      case "deploy_app": {
        const { id } = args;

        if (!id) {
          throw new Error("Se requiere el ID de la aplicación");
        }

        const response = await fetch(
          `${COOLIFY_URL}/api/v1/applications/${id}/deploy`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${COOLIFY_API_KEY}`,
              "Content-Type": "application/json"
            },
          }
        );

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();

        return {
          content: [
            {
              type: "text",
              text: `Despliegue iniciado exitosamente para la aplicación ${id}\n\n${JSON.stringify(data, null, 2)}`,
            },
          ],
        };
      }

      case "get_logs": {
        const { id } = args;

        if (!id) {
          throw new Error("Se requiere el ID de la aplicación");
        }

        const response = await fetch(
          `${COOLIFY_URL}/api/v1/applications/${id}/logs`,
          {
            headers: { Authorization: `Bearer ${COOLIFY_API_KEY}` },
          }
        );

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(data, null, 2),
            },
          ],
        };
      }

      default:
        throw new Error(`Herramienta desconocida: ${name}`);
    }
  } catch (error) {
    return {
      content: [
        {
          type: "text",
          text: `Error: ${error.message}`,
        },
      ],
      isError: true,
    };
  }
});

// Iniciar el servidor
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("Servidor MCP de Coolify iniciado");
}

main().catch((error) => {
  console.error("Error fatal:", error);
  process.exit(1);
});
