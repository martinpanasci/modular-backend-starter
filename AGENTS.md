# Modular Backend Starter · Guía del servidor

## Desarrollo diario

Al finalizar cada tarea ejecutá `npm run check`. ESLint y Prettier revisan los archivos nuevos y modificados, incluidos los preparados para commit. Sin .git revisan todo el proyecto. TypeScript siempre verifica el proyecto con `tsc --noEmit`.

En desarrollo local, solo creá, modificá o ejecutá pruebas por pedido explícito del usuario. Esto incluye pruebas unitarias, de integración, arquitectura y E2E. Las pautas de testing de esta guía aplican únicamente en ese caso. GitHub Actions conserva las pruebas automáticas. Reservá el build para pedidos explícitos o cambios que lo justifiquen, como configuración, estructura o dependencias. La instalación y la auditoría no forman parte del cierre diario.

Trabajá en la raíz del servidor. Consultá [README](README.md) para la instalación, [módulos](src/modules/README.md) para ejemplos y [base de datos](src/database/README.md) para Prisma. Esta guía define las reglas del repositorio. Los ejemplos de negocio son ilustrativos.

## 1. Principios

- Mantené un monolito modular con dependencias hacia adentro. Cada módulo es dueño de sus reglas y escrituras.
- Elegí la estructura mínima que proteja esas reglas. Evitá bases genéricas, abstracciones sin consumidor, dependencias circulares y servicios con varias responsabilidades.
- Antes de sumar dependencias, verificá si el stack actual resuelve el problema. Justificá el costo y revisá compatibilidad, mantenimiento y licencia. Conservá versiones exactas y el lockfile. No fuerces la resolución de npm.

## 2. Estructura

- Creá cada capacidad en `src/modules/<nombre>/`. Agrupá por negocio. Creá carpetas únicamente cuando haya código que alojar.
- Una operación de catálogo puede usar casos de uso, puertos y adaptadores. Agregá dominio cuando aparezcan invariantes o comportamiento. Una sonda técnica como `health` puede permanecer plana.
- `<nombre>.module.ts` conecta dependencias. Usá inyección por constructor y proveedores singleton por defecto. Usá `useExisting` para compartir una instancia y `useFactory` para construir casos de uso puros.
- Reservá `common` para mecanismos técnicos transversales. Bootstrap configura Nest, config valida el entorno y database administra la conexión. Incorporá colas solo cuando haya trabajo asíncrono concreto.

## 3. Dependencias

| Origen         | Dependencias permitidas                                                    |
| -------------- | -------------------------------------------------------------------------- |
| domain         | Dominio propio y TypeScript                                                |
| application    | Dominio, puertos y tipos propios de aplicación                             |
| infrastructure | Capas internas propias, bibliotecas técnicas y contratos públicos externos |
| Módulo Nest    | Proveedores propios y módulos importados explícitamente                    |

Usá rutas relativas ESM con extensión `.js`. Las reglas también aplican a tipos y reexportaciones. En pruebas del núcleo se permite `@jest/globals`. Mantené las pruebas de adaptadores fuera del núcleo. Corregí el límite ante una infracción de ESLint. No lo desactives para resolver un import.

## 4. Dominio

Modelá invariantes en entidades, objetos de valor o funciones puras. Conservá independencia de Nest, HTTP y Prisma. Representá errores esperables con tipos de negocio y códigos estables. No uses modelos generados como sustituto de entidades con comportamiento.

## 5. Aplicación

Un caso de uso coordina una intención y recibe entradas propias. Definí puertos pequeños cerca del consumidor para persistencia o efectos externos. Usá clases abstractas como tokens o interfaces con tokens declarados en composición. Evitá decoradores, DTOs HTTP y tipos del ORM en esta capa.

## 6. Infraestructura

Los controladores validan y adaptan el transporte. Los repositorios implementan persistencia y los servicios técnicos envuelven integraciones externas. Mapeá tipos cuando los contratos difieran. Nunca resuelvas reglas de negocio dentro de un controlador o una consulta.

## 7. Comunicación entre módulos

- Exponé operaciones de negocio mediante una fachada o un contrato en `public.ts` y exportá el proveedor desde el módulo Nest. El consumidor importa el módulo en composición y adapta la operación a un puerto local.
- No cruces repositorios, entidades, DTOs internos ni clientes de persistencia. Evitá reexportar implementaciones privadas a través del contrato público.
- Preferí llamadas explícitas si el resultado condiciona la operación. Usá eventos para efectos independientes, definiendo reintentos e idempotencia. Ante ciclos, revisá la responsabilidad de la coordinación antes de usar `forwardRef`.

## 8. Persistencia y transacciones

- Importá `DatabaseModule` explícitamente donde se requiera `PrismaService`. Centralizá las consultas en adaptadores del módulo dueño. Evitá N+1 y seleccioná solo los campos necesarios.
- Si varias escrituras locales deben confirmarse juntas, definí un puerto de unidad de trabajo para esa operación. La infraestructura abre la transacción y entrega adaptadores ligados a la misma conexión transaccional. Mantené el cliente Prisma fuera del núcleo.
- Protegé el stock con escrituras condicionales o controles equivalentes y probá concurrencia y rollback. Usá claves de idempotencia ante reintentos. No mantengas una transacción abierta mientras esperás una pasarela externa. Definí compensación o conciliación para efectos externos.
- Editá `prisma/schema.prisma`, regenerá el cliente y creá una migración si corresponde. Revisá el SQL, adaptadores y contratos afectados. Nunca edites migraciones compartidas ni `src/generated/prisma` a mano.

## 9. Contratos HTTP

Usá el prefijo `/api`, DTOs de clase con class-validator y el ValidationPipe global con whitelist, forbidNonWhitelisted y transform. Reservá Zod para configuración. Documentá Swagger y probá las respuestas.

Cada módulo HTTP mantiene un `API.md` enlazado desde su README. Actualizá ambos contratos, Swagger y API.md, junto con cualquier cambio observable. Incluí método, ruta, autenticación, permisos, parámetros, query, body, límites, valores por defecto, nulabilidad, tipos TypeScript del JSON, fechas ISO y ejemplos completos válidos de éxito y errores. Separá lo implementado de lo pendiente. Evitá duplicar el contrato en el cliente.

## 10. Errores y logging

El adaptador HTTP del módulo traduce errores conocidos a excepciones Nest. El filtro global normaliza la respuesta. Usá 404 para recursos ausentes, 409 para conflictos de estado y 422 para una operación semánticamente inválida. Conservá 400 para DTOs inválidos. No conviertas fallos desconocidos en errores de negocio.

Usá Pino y el request ID existente. No registres credenciales, cookies, cuerpos sensibles ni URLs con datos privados. No expongas trazas, mensajes internos, errores crudos del ORM ni detalles arbitrarios en respuestas 5xx.

## 11. Seguridad y operación

Conservá Helmet, CORS explícito con credenciales, validación al arrancar y Swagger fuera de producción. Aplicá guards y autorización sobre el recurso cuando existan permisos. Cerrá recursos en el lifecycle de Nest ante SIGINT y SIGTERM.

`GET /api/health/live` solo confirma que responde el proceso. `GET /api/health/ready` comprueba dependencias imprescindibles y devuelve 503 al fallar. Evitá depender de integraciones opcionales.

## 12. Pruebas

Colocá `*.spec.ts` junto al código y `*.e2e-spec.ts` en `test/`. Probá invariantes, errores y casos de uso con dobles de puertos. Para HTTP, usá Nest TestingModule, configuración real y Supertest. Probá persistencia crítica contra una base aislada. Usá `npm run test:cov` para detectar huecos sin perseguir un porcentaje arbitrario.

## 13. Convenciones

TypeScript estricto, tipos de entrada y salida claros, nombres en inglés y archivos en kebab-case. Respetá el formato existente. Evitá any, aserciones para silenciar errores, promesas sin manejar y logs de consola. No versionés secretos, builds, cobertura, artefactos generados ni dependencias instaladas.

## 14. Antes de entregar

- Ejecutá `npm run check` desde la raíz. Revisá contratos, documentación y migraciones pertinentes. Informá qué quedó sin validar.
- Conservá CI y Dependabot en `.github/` de la raíz y Husky en `.husky/`. No modifiques el cliente como parte de un cambio exclusivo del servidor.
