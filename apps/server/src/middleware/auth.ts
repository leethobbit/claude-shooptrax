import type { FastifyRequest, FastifyReply } from "fastify";

export async function apiKeyAuth(request: FastifyRequest, reply: FastifyReply): Promise<void> {
  const apiKey = process.env["API_KEY"];
  if (!apiKey) {
    // No key configured = open access (dev mode warning)
    console.warn("WARNING: API_KEY not set. Server is unauthenticated.");
    return;
  }

  const authHeader = request.headers["authorization"];
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    reply.code(401).send({ error: "Missing Authorization header" });
    return;
  }

  const token = authHeader.slice("Bearer ".length).trim();
  if (token !== apiKey) {
    reply.code(401).send({ error: "Invalid API key" });
    return;
  }
}
