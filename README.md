# X Visibility Checker — MVP

Primera versión del proyecto: interfaz en español + API Cloudflare Worker.

## Qué hace esta versión
- Acepta nombres públicos de X (sin contraseña).
- Valida el formato del nombre de usuario.
- Intenta consultar la página pública de búsqueda de X desde el Worker.
- Distingue entre una página accesible y una consulta no verificable.
- Deja como "Inconclusas" las pruebas que todavía no tienen un método fiable.

**Importante:** una respuesta HTTP bloqueada por X no demuestra que la cuenta analizada tenga shadowban. Esta versión es un punto de partida técnico, no una réplica completa de los tests de Yuzurisa.

## Archivos
- `index.html`: interfaz.
- `worker.js`: API.
- `wrangler.toml`: configuración de despliegue.

## Probar localmente
Necesitas Node.js y Wrangler:

```bash
npm install -g wrangler
wrangler dev
```

Abre la URL local que indique Wrangler. El Worker sirve la API en `/api/check`; para servir también el HTML en desarrollo, puedes usar Cloudflare Pages o añadir un directorio de assets en Wrangler.

## Publicar con Cloudflare
1. Crea un Worker en Cloudflare.
2. Pega el contenido de `worker.js`.
3. Configura el Worker para servir `index.html` como asset estático (Workers Static Assets) o publica `index.html` en Cloudflare Pages y conecta `/api/*` con el Worker.
4. Prueba `/api/check?username=jenrom65`.

## Siguiente etapa
Implementar pruebas de visibilidad basadas en observaciones públicas reproducibles:
- búsqueda exacta de publicaciones recientes,
- comparación entre búsqueda por usuario y URL directa,
- comprobación de respuestas en hilos públicos,
- registro de hora y evidencia de cada prueba.

No se deben etiquetar cuentas como "baneadas" sin evidencia suficiente.
