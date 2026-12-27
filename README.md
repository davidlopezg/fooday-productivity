# fooday-productivity

Sistema operativo personal con **menos fricción** que los comandos y agentes:
una **app web (Next.js)** con **base de datos en Supabase**.

> **Propósito, valores, visión, metas/OKR, tareas, rituales, plan semanal y plan diario** en un solo sitio, accesible desde cualquier dispositivo.

✍️ **Elaborado por [David López](https://github.com/davidlopezg).**

---

## 🧭 Principio rector

> **Supabase es la fuente de verdad de los datos operativos.**
> El repositorio `fooday-intelligence-core` pasa a ser el **cerebro** (agentes, conocimiento, análisis) y **origen de una migración puntual**, no la base de datos.

```
   APP WEB (esta)  ──supabase-js──►  SUPABASE  ◄──MCP──  agente (cerebro)
```

---

## 🚀 Quickstart

### 1. Configurar variables de entorno

```bash
cp .env.local.example .env.local
# Rellena NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_ANON_KEY
```

### 2. Crear el esquema en Supabase

Opción A (CLI):
```bash
npx supabase link --project-ref <tu-project-ref>
npx supabase db push
```

Opción B (dashboard): pega el contenido de `supabase/migrations/0001_init.sql`
en el SQL Editor de Supabase.

### 3. Migrar los datos desde el repo de inteligencia

```bash
FOODAY_CORE_DIR="C:/Users/David/Projects/fooday-intelligence-core" \
FOODAY_OWNER_ID="<uuid-de-tu-usuario>" \
python scripts/etl/import_from_core.py
```

Esto genera `supabase/seed/001_seed_from_core.sql`. Ejecútalo en Supabase
(SQL Editor o `db push`). Detalle en [`docs/MIGRACION.md`](docs/MIGRACION.md).

### 4. Arrancar

```bash
npm run dev
# http://localhost:3000
```

---

## 🗺️ Pantallas

| Ruta | Pantalla | Qué hace |
|:---|:---|:---|
| `/` | **Hoy** | Semáforo + plan del día + contadores |
| `/captura` | **Captura** | Inbox rápido (vaciar cabeza) |
| `/tareas` | **Tareas** | Pendientes, marcar hechas |
| `/tareas/inbox` | **Inbox** | Tareas sin asignar a meta o trimestre (triaje) |
| `/calendario` | **Calendario** | Time-blocking: 4 bloques fijos × 7 días |
| `/focus` | **Focus** | Pomodoro + pre-flight check (silenciar / cerrar email / criterio) |
| `/semana` | **Semana** | Pipeline semanal con drag & drop |
| `/metas` | **Metas / OKR** | Cards de metas |
| `/metas/plan` | **Plan trimestral** | Q1–Q4 con scorecard de KRs y proyección lineal |
| `/estatus` | **Estatus diario** | 9 hábitos + cierre cognitivo + auditoría 20/80 |
| `/pipeline` | **Pipeline** | Kanban por prioridad + motor IA de priorización |
| `/plan-diario` | **Plan diario** | Estado emocional + plan generado por IA |
| `/informes` | **Informes** | KPIs + heatmap de foco |
| `/norte` | **Norte** | Propósito, valores, visión |
| `/docs` | **Metodología** | Los 5 pilares (Deep Work, Metas, Tiempo, Hábitos, Descanso) |

### No listadas (existen y funcionan)

| Ruta | Qué hace |
|:---|:---|
| `/metas/{nueva,detalle,plan,agente,auditoria}` | Alta de metas, detalle con KRs, plan trimestral, agente, auditoría |
| `/tareas/{inbox,completadas,pendientes-respuesta}` | Triaje, histórico y panel de "esperando respuesta" |
| `/plan-diario/{detalle,historico}` | Informe del día e histórico de planes |
| `/estatus/{nuevo,editar,ver}` | Entradas de estatus diario |
| `/escenarios` | Análisis de escenarios por proyecto |
| `/dashboard-emocional` | Tendencias de estado emocional |
| `/agente` | Entrada unificada: la IA clasifica (proyecto / meta / captura) |
| `/metodologia` | Arquitectura de WIGs / GTD |
| `/configuracion` | API key, modelo, tema, prompt de pagos y **perfil para la IA** |

## 🧪 Tests

```bash
npm test         # 8 ficheros, ~106 aserciones. Sin dependencias extra.
npm run typecheck # tsc --noEmit
```

Los tests usan un harness propio (sin framework) y ejecutan el código real de
`src/` directamente: `scripts/test-alias.mjs` resuelve el alias `@/…` y las
rutas relativas sin extensión que Next/Webpack resuelven en build pero Node no.
Ambos comandos corren en CI (`.github/workflows/test.yml`) en cada push a
`main` y en cada PR.

---

## 📚 Documentación

- [`docs/ARQUITECTURA.md`](docs/ARQUITECTURA.md) — capas y decisiones
- [`docs/proceso.md`](docs/proceso.md) — cómo se trabaja aquí con los agentes (auditoría → issue → plan → PR → merge)
- [`docs/lecciones.md`](docs/lecciones.md) — lo que el sistema ha aprendido de los ciclos anteriores
- [`docs/ESTRATEGIA-ANUAL-MODELO.md`](docs/ESTRATEGIA-ANUAL-MODELO.md) — modelo estratégico anual genérico y contenido importado de Intelligence Core
- [`docs/MODELO-DATOS.md`](docs/MODELO-DATOS.md) — esquema de tablas
- [`docs/CONCEPTOS-OBJETIVOS-PROYECTOS-METAS.md`](docs/CONCEPTOS-OBJETIVOS-PROYECTOS-METAS.md) — diferencia entre objetivos anuales, proyectos, metas, KR, periodos y tareas
- [`docs/MIGRACION.md`](docs/MIGRACION.md) — ETL desde `fooday-intelligence-core`
- [`docs/CONFIGURACION.md`](docs/CONFIGURACION.md) — Supabase paso a paso
- [`docs/DESPLIEGUE.md`](docs/DESPLIEGUE.md) — publicar en GitHub Pages + app móvil (PWA)
- [`docs/CAPACITOR.md`](docs/CAPACITOR.md) — APK / IPA nativos con Capacitor
- [`docs/NIGHTLY-PREPARACION-FASE0.md`](docs/NIGHTLY-PREPARACION-FASE0.md) — auditoría técnica del asistente nocturno de preparación de tareas (issue #120)
- [`docs/NIGHTLY-N8N-RPC.md`](docs/NIGHTLY-N8N-RPC.md) — contrato de las funciones RPC que llama el flujo de n8n
- [`docs/NIGHTLY-REVISION-N8N.md`](docs/NIGHTLY-REVISION-N8N.md) — revisión de los workflows de n8n y qué hay que arreglar antes de activarlos
- [`n8n/workflows/`](n8n/workflows/) — copia versionada de los workflows de n8n (D9)

---

## 🔐 Seguridad

- El navegador usa **solo la `anon` key** + **Row Level Security (RLS)**.
- La `service_role` **nunca** va al cliente; solo en scripts de migración.
- Cada tabla de datos tiene RLS `owner_id = auth.uid()`. Cada usuario ve solo lo suyo.

### ⚠️ Dos avisos honestos sobre el estado de seguridad

1. **La API key de la IA viaja al navegador.** La app es un export estático
   (`output: "export"`), sin servidor, así que las llamadas al LLM se hacen
   desde el cliente con `Authorization: Bearer <key>` y la key además se
   guarda en `localStorage` y en la tabla `configuracion`. **No es un
   secreto**: cualquiera con DevTools puede leerla. Arreglarlo requiere mover
   las llamadas a una Edge Function de Supabase (imposible mientras el
   despliegue sea estático puro).
2. **Este proyecto SÍ almacena datos financieros.** El README decía lo
   contrario. Existe el schema `pagos` con 4 tablas (`pagos`, `recurrentes`,
   `movimientos`, `adjuntos`): importes, proveedores, vencimientos, métodos de
   pago, pagos parciales y facturas PDF. También datos de salud (hábitos,
   peso/IMC, estado emocional) y familiares. Todo con RLS por `owner_id`, pero
   es información sensible y conviene no exponer la app a terceros.

---

## 🧱 Stack

- **Next.js 16** (App Router, TypeScript, Tailwind v4)
- **Supabase** (`@supabase/supabase-js`, PostgreSQL + RLS)
- **Python** (solo para el ETL de migración)

## 📱 Móvil

La app es **PWA instalable** (manifest + icono) y además se puede compilar
como **app nativa Android / iOS con Capacitor**:

- **PWA rápida** → desplegar en GitHub Pages, abrir en el móvil y
  "Añadir a pantalla de inicio". Cero fricción.
- **APK / iOS nativo** → `npm run cap:build:android` (o `:ios`) genera
  el proyecto nativo listo para Android Studio / Xcode.
  Ver [`docs/CAPACITOR.md`](docs/CAPACITOR.md).
