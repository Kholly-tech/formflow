const http = require("node:http");
const { Pool } = require("pg");
const { config } = require("dotenv");

config();

const port = Number(process.env.PORT) || 3000;
const version = process.env.APP_VERSION || "development";
const password = process.env.DB_PASSWORD;

if (!password) {
  throw new Error("DB_PASSWORD environment variable is required");
}

const pool = new Pool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT) || 5432,
  user: "postgres",
  password:'',
  database: "postgres",
});

const server = http.createServer(async (request, response) => {
  if (request.method === "GET" && request.url === "/health/ready") {
    try {
      await pool.query("SELECT 1");
      response.writeHead(200, { "Content-Type": "application/json" });
      response.end(
        JSON.stringify({
          status: "ok",
          database: "connected",
          version,
        }),
      );
    } catch (error) {
      console.error("Health check database query failed:", error);
      response.writeHead(503, { "Content-Type": "application/json" });
      response.end(
        JSON.stringify({
          status: "error",
          database: "disconnected",
          version,
        }),
      );
    }
    return;
  }

  if (request.method === "GET" && request.url === "/health") {
    try {
      await pool.query("SELECT 1");
      response.writeHead(200, { "Content-Type": "application/json" });
      response.end(
        JSON.stringify({
          status: "ok",
          database: "connected",
          version,
        }),
      );
    } catch (error) {
      console.error("Health check database query failed:", error);
      response.writeHead(503, { "Content-Type": "application/json" });
      response.end(
        JSON.stringify({
          status: "error",
          database: "disconnected",
          version,
        }),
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
