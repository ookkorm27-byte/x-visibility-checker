/**
 * X Visibility Checker — Cloudflare Worker API
 *
 * Current MVP: validates the username and checks whether X's public web
 * search endpoint is reachable from the Worker. This is NOT a shadowban
 * verdict. X may block automated requests or change its public HTML at any time.
 *
 * Later iterations can add carefully validated public-search tests and
 * optional official API integration without changing the frontend contract.
 */
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type"
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...corsHeaders }
  });
}

function validUsername(value) {
  return typeof value === "string" && /^[A-Za-z0-9_]{1,15}$/.test(value);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
    if (url.pathname !== "/api/check") {
      if (env && env.ASSETS) return env.ASSETS.fetch(request);
      return new Response("Not found", { status: 404 });
    }

    const username = (url.searchParams.get("username") || "").replace(/^@/, "").trim();
    if (!validUsername(username)) {
      return json({ error: "Nombre de usuario no válido." }, 400);
    }

    const searchUrl = `https://x.com/search?q=${encodeURIComponent(`from:${username}`)}&src=typed_query&f=live`;
    let searchStatus = "unknown";
    let searchDetail = "X no permitió obtener una respuesta pública verificable.";

    try {
      const response = await fetch(searchUrl, {
        method: "GET",
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; VisibilityChecker/1.0)",
          "Accept": "text/html,application/xhtml+xml"
        },
        redirect: "follow"
      });
      const html = await response.text();

      if (response.ok && html.length > 5000 && !/login to x|something went wrong|rate limit|challenge/i.test(html)) {
        searchStatus = "available";
        searchDetail = "La página pública de búsqueda respondió. Esto no confirma que todas las publicaciones de la cuenta aparezcan en los resultados.";
      } else if (response.status === 401 || response.status === 403 || response.status === 429) {
        searchStatus = "unavailable";
        searchDetail = `X respondió con HTTP ${response.status}; puede ser una restricción de acceso automatizado, no de la cuenta analizada.`;
      } else {
        searchStatus = "unknown";
        searchDetail = `La respuesta de X no permitió verificar los resultados (HTTP ${response.status}).`;
      }
    } catch (e) {
      searchStatus = "unavailable";
      searchDetail = "No se pudo conectar con la búsqueda pública de X desde el servidor.";
    }

    const checks = [
      {
        id: "search-access",
        title: "Acceso a la búsqueda pública de X",
        status: searchStatus,
        description: searchDetail
      },
      {
        id: "search-suggestion",
        title: "Search Suggestion",
        status: "unknown",
        description: "Pendiente: requiere una comprobación independiente de sugerencias de búsqueda; no se infiere a partir de la respuesta anterior."
      },
      {
        id: "search-ban",
        title: "Search Visibility",
        status: "unknown",
        description: "Pendiente: para confirmar la aparición de publicaciones hacen falta resultados de búsqueda observables y repetibles."
      },
      {
        id: "reply-visibility",
        title: "Reply Visibility",
        status: "unknown",
        description: "Pendiente: la visibilidad de respuestas debe contrastarse desde una sesión o fuente pública independiente."
      }
    ];

    const summary = checks.every(c => c.status === "available")
      ? "Pruebas accesibles"
      : "No hay datos suficientes para concluir";

    return json({
      username,
      checkedAt: new Date().toISOString(),
      summary,
      checks,
      disclaimer: "Importante: esta versión inicial comprueba el acceso técnico a una página pública y muestra qué pruebas aún no pueden concluirse. Un bloqueo de X al servidor, una página de inicio de sesión o un error HTTP no demuestran que la cuenta tenga shadowban. No es una herramienta oficial de X."
    });
  }
};
