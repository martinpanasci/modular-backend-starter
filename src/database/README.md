# Database

Importá `DatabaseModule` en los módulos que necesiten persistencia. Es el único proveedor de `PrismaService` y administra la desconexión durante el cierre.

Si falta `DATABASE_URL`, el proveedor devuelve `null`. En los adaptadores usá `@Inject(PrismaService)` con el tipo `PrismaService | null` y comprobá la disponibilidad antes de consultar.

No contiene queries específicas de negocio. Los repositories pertenecen al módulo dueño del dominio:

```text
Incorrecto: database/user.repository.ts
Correcto:   modules/users/infrastructure/repositories/user.repository.ts
```

Flujo de generación y uso:

```text
prisma/schema.prisma
→ npm run prisma:generate
→ src/generated/prisma
→ repositories de cada módulo
```

Nunca modifiques manualmente `src/generated/prisma`.

Comandos frecuentes:

```bash
npm run prisma:generate
npm run prisma:migrate -- --name <name>
```

Los módulos acceden a Prisma desde repositories o servicios de infrastructure, no desde domain, application o controllers.
