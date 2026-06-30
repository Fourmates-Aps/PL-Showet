const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

function success (message: string | null, status = 200) {
  return new Response(message, { status, headers });
};

function error (e: unknown, status = 500) {
  if (e instanceof Error) {
    return new Response(e.message, { status, headers });
  }

  return new Response("Unknown error", { status, headers });
};

export const res = {
  success,
  error,
}