import piSessionHandler from "../../api/auth/pi-session.js";

// Adapt the existing Vercel-style handler to Netlify's Request/Response API.
// Keeping the authentication logic in one place avoids divergent security fixes.
export default async function handler(request) {
  const responseHeaders = new Headers();
  let statusCode = 200;
  let responseBody = { error: "Pi sign-in could not be completed." };

  const req = {
    method: request.method,
    headers: Object.fromEntries(request.headers.entries())
  };

  const res = {
    setHeader(name, value) {
      responseHeaders.set(name, String(value));
      return this;
    },
    status(code) {
      statusCode = code;
      return this;
    },
    json(body) {
      responseBody = body;
      return this;
    }
  };

  try {
    await piSessionHandler(req, res);
  } catch (error) {
    console.error("KAVESO Netlify Pi function adapter failed:", error);
    statusCode = 500;
    responseBody = { error: "Could not complete secure Pi sign-in." };
  }

  responseHeaders.set("Content-Type", "application/json; charset=utf-8");
  responseHeaders.set("Cache-Control", "no-store");

  return new Response(JSON.stringify(responseBody), {
    status: statusCode,
    headers: responseHeaders
  });
}
