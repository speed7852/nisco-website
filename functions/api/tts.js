export async function onRequestGet() {
  return new Response(JSON.stringify({ ok: true, service: "Zain Quran chapter narration", voice: "Charon" }), {
    status: 200,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
  });
}

export async function onRequestPost({ request, env }) {
  const headers = { "Content-Type": "application/json", "Cache-Control": "no-store" };
  if (!env.AI) return new Response(JSON.stringify({ error: "The Charon voice service is not enabled yet. Configure the Workers AI binding named AI in Cloudflare Pages." }), { status: 503, headers });
  try {
    const body = await request.json();
    const text = typeof body.text === "string" ? body.text.trim() : "";
    if (!text || text.length > 10000) return new Response(JSON.stringify({ error: "Chapter text must contain between 1 and 10,000 characters." }), { status: 400, headers });
    const result = await env.AI.run("google/gemini-3.8-flash-lite-tts", { text, voice: "Charon" });
    const audio = result?.audio;
    if (typeof audio !== "string" || !audio) return new Response(JSON.stringify({ error: "The voice service did not return audio." }), { status: 502, headers });
    return new Response(JSON.stringify({ audio }), { status: 200, headers });
  } catch {
    return new Response(JSON.stringify({ error: "Voice generation failed. Please try again shortly." }), { status: 502, headers });
  }
}
