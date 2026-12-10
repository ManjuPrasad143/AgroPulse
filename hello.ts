const handler = {
  async fetch(request: Request): Promise<Response> {
    if (request.method !== "GET") {
      return new Response("Method Not Allowed", {
        status: 405,
        headers: { Allow: "GET" },
      });
    }

    return new Response("AgroPulse Neon Functions ready", {
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  },
};

export default handler;
