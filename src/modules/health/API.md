# API de salud

Ambas rutas son públicas y devuelven JSON. No requieren permisos, parámetros, query ni cuerpo. El encabezado opcional `x-request-id` acepta de 1 a 128 caracteres alfanuméricos ASCII o los signos `._:-`. Si falta o es inválido, el servidor genera un UUID. La respuesta incluye el identificador en el mismo encabezado.

## GET /api/health/live

Comprueba que el proceso responde sin consultar PostgreSQL. Devuelve HTTP 200.

```json
{ "status": "ok" }
```

## GET /api/health/ready

Ejecuta una consulta mínima a PostgreSQL. Si responde, devuelve HTTP 200.

```json
{ "status": "ok", "database": "ok" }
```

Si falla la consulta, devuelve HTTP 503. Usá el código para distinguir este caso de otro fallo interno.

```json
{
  "statusCode": 503,
  "code": "DATABASE_UNAVAILABLE",
  "message": "Internal server error",
  "details": [{ "dependency": "database", "status": "error" }],
  "path": "/api/health/ready",
  "timestamp": "2026-12-17T12:00:00.000Z",
  "requestId": "probe-42"
}
```

## Tipos de respuesta

Los campos son obligatorios. Un error inesperado en cualquiera de las rutas se normaliza con el filtro global. El timestamp es una fecha ISO 8601 en UTC.

```ts
type Live = { status: 'ok' };
type Ready = { status: 'ok'; database: 'ok' };
type HealthError = {
  statusCode: number;
  code: string;
  message: string;
  details: unknown[];
  path: string;
  timestamp: string;
  requestId: string;
};
```

Ejemplo de HTTP 500 para un error inesperado en liveness.

```json
{
  "statusCode": 500,
  "code": "INTERNAL_SERVER_ERROR",
  "message": "Internal server error",
  "details": [],
  "path": "/api/health/live",
  "timestamp": "2026-12-17T12:00:00.000Z",
  "requestId": "probe-43"
}
```
