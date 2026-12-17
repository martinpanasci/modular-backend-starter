# Modules

Cada carpeta representa un dominio funcional. Esta guía permite crear un módulo nuevo sin depender de los ejemplos actuales.

## Estructura de referencia

```text
<domain>/
├── domain/
├── application/
│   ├── use-cases/
│   ├── ports/
│   └── types/
├── infrastructure/
│   ├── controllers/
│   ├── dto/
│   ├── repositories/
│   └── services/
└── <domain>.module.ts
```

Creá únicamente las carpetas que el módulo realmente necesite. Las dependencias apuntan hacia adentro:

```text
infrastructure → application → domain
```

Nunca al revés. Un módulo puede exponer una API intencional, pero no debe importar internals arbitrarios de otro dominio.

## `domain/`

Reglas puras del negocio: invariantes, entidades, value objects y errores de dominio.

Pregunta guía:

> Si cambio Nest, Prisma o PostgreSQL, ¿esta regla sigue existiendo?

Si la respuesta es sí, probablemente pertenece a domain. Ejemplos: stock insuficiente, cantidad inválida, una transición de estado prohibida o cualquier restricción propia del negocio.

Domain no conoce NestJS, HTTP, DTOs, Prisma, application ni infrastructure.

## `application/use-cases/`

Coordina acciones del sistema. Por ejemplo, `create-order.use-case.ts` puede:

- recibir input;
- consultar ports;
- ejecutar reglas del domain;
- coordinar persistencia;
- devolver output.

Un use case no conoce Prisma ni HTTP y no usa decorators de Nest.

## `application/ports/`

Contratos que application necesita del exterior. Ejemplos:

```text
OrderRepositoryPort
EmailSenderPort
FileStoragePort
```

Application define qué necesita; infrastructure define cómo se implementa. Nombrá las operaciones con lenguaje del dominio, no con detalles del proveedor.

## `application/types/`

Inputs, outputs y tipos propios de application. No son necesariamente iguales a los DTOs HTTP: representan boundaries distintos aunque algunos campos coincidan.

## `infrastructure/controllers/`

Entrada HTTP. Su recorrido debe ser pequeño:

```text
request → DTO → use case → response
```

Un controller puede traducir request, respuesta y errores HTTP. No contiene reglas de negocio, queries Prisma ni workflows complejos.

## `infrastructure/dto/`

Contratos HTTP de entrada y salida. Usá `class-validator` y `class-transformer`; agregá decorators de Swagger para que el contrato publicado se mantenga actualizado. Zod queda reservado para environment/config.

## `infrastructure/repositories/`

Persistencia del dominio. Aquí viven:

- queries Prisma;
- SQL directo cuando un proyecto realmente lo requiera;
- implementaciones de repository ports.

Domain y application nunca importan estos repositories.

## `infrastructure/services/`

Integraciones técnicas externas que no son persistencia. Ejemplos futuros: email, password hashing, storage, payments, cache o APIs externas. Normalmente implementan un port definido por application.

No uses `services/` como carpeta genérica: un caso de uso pertenece a application y la persistencia pertenece a repositories.

## `<domain>.module.ts`

Composition root del dominio. Conecta controllers, use cases, ports, repositories e infrastructure services mediante providers de Nest. No contiene lógica de negocio.

```text
Controller
↓
Use Case
↓
Port
↓
Repository / Service implementation
```

## ¿Dónde va esto?

| Necesidad                              | Ubicación                      |
| -------------------------------------- | ------------------------------ |
| Validar que haya stock suficiente      | `domain/`                      |
| Crear y guardar un pedido              | `application/use-cases/`       |
| Declarar que necesito buscar un pedido | `application/ports/`           |
| Ejecutar `prisma.order.findUnique`     | `infrastructure/repositories/` |
| Exponer `POST /orders`                 | `infrastructure/controllers/`  |
| Validar `quantity` recibido por HTTP   | `infrastructure/dto/`          |
| Enviar un email mediante un proveedor  | `infrastructure/services/`     |

## Pasos para crear un módulo

1. Identificá el dominio y su responsabilidad.
2. Definí las reglas de negocio puras.
3. Definí los casos de uso.
4. Definí los ports que application necesita.
5. Implementá repositories y servicios de infraestructura.
6. Creá controllers y DTOs HTTP.
7. Conectá providers en `<domain>.module.ts`.
8. Agregá unit tests y tests HTTP relevantes.
9. Verificá que Swagger refleje los contratos.
10. Ejecutá lint, typecheck, tests, build y Prisma generate.

En los módulos con endpoints, enlazá el contrato API.md desde el README del módulo. Para módulos internos, el README es opcional.

## Elegir el tamaño de un módulo

Una sonda técnica como health puede reunir controlador, servicio, puerto y adaptador en la misma carpeta. Para altas y consultas de categorías alcanza con un caso de uso y los adaptadores necesarios. Al incorporar una regla como impedir que un pedido cancelado vuelva a preparación, ubicá la transición en domain y probala sin Nest.

## Límites públicos

Si ventas necesita reservar stock, ventas define su puerto local. Un adaptador de ventas invoca la operación pública de inventario. Inventario exporta el proveedor desde su módulo Nest y declara el contrato en `public.ts`. Solo el archivo de composición importa el módulo Nest vecino. Nunca expongas su repositorio o su tabla para simplificar una llamada.

## Atomicidad e idempotencia

Cuando una venta deba registrar caja y descontar existencias en una sola base, el caso de uso define el alcance atómico. Implementá el puerto de unidad de trabajo en infraestructura y usá el mismo cliente transaccional en los adaptadores participantes. Si falla una escritura, revertí el conjunto. Verificá que dos ventas simultáneas no puedan consumir la última unidad.

Un pago remoto requiere una clave de idempotencia y un estado persistido que permita conciliar reintentos. Una reversión de PostgreSQL no revierte el cobro. Estos escenarios son criterios de diseño para módulos futuros.

## Traducción de errores

El dominio expresa el motivo y el adaptador HTTP elige el estado. Por ejemplo, producto ausente corresponde a 404, stock insuficiente o caja cerrada a 409 y cantidad incompatible con la presentación a 422. Un tipo inválido en el DTO da 400. El filtro global se ocupa del formato de respuesta. Probá cada traducción cuando se implemente la operación.
