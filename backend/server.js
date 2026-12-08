const http = require("node:http");
const { Pool } = require("pg");
const { config } = require("dotenv");

config();

const port = Number(process.env.PORT) || 3000;
const pool = new Pool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT) || 5432,
  user: process.env.DB_USER || "user",
  password: process.env.DB_PASSWORD || 'projects',
  database: process.env.DB_NAME || "user",
});

const server = http.createServer(async (request, response) => {
  if (request.method === "GET" && request.url === "/health") {
    try {
      await pool.query("SELECT 1");
      response.writeHead(200, { "Content-Type": "application/json" });
      response.end(JSON.stringify({ status: "ok", database: "connected" }));
    } catch (error) {
      console.error("Health check database query failed:", error);
      response.writeHead(503, { "Content-Type": "application/json" });
      response.end(
        JSON.stringify({ status: "error", database: "disconnected" }),
      );
    }
    return;
  }

  if (request.method === "GET" && request.url === "/api/message") {
    response.writeHead(200, { "Content-Type": "application/json" });
    response.end(JSON.stringify({ message: "Hello from the backend API!" }));
    return;
  }

  response.writeHead(404, { "Content-Type": "application/json" });
  response.end(JSON.stringify({ error: "Not found" }));
});

server.listen(port, "0.0.0.0", () => {
  console.log(`Backend listening on port ${port}`);
});
