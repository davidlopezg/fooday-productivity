# Cómo distinguir objetivos, proyectos y metas

Esta guía describe el modelo actual de FOODAY Productivity. No propone invertir ni sustituir sus relaciones.

## La idea en una frase

- **Objetivo anual:** el resultado estratégico que queremos conseguir durante un ejercicio.
- **Proyecto:** el contenedor que agrupa un trabajo relacionado y las metas que forman parte de esa iniciativa.
- **Meta:** un resultado concreto que queremos alcanzar y cuyo avance podemos medir mediante Key Results (KR).

Cada elemento responde a una pregunta distinta.

## Flujo visual

```
OBJETIVO ANUAL
¿Qué cambio o resultado importante quiero conseguir este año?
        │
        │ se vincula a una o varias metas existentes
        ▼
META
¿Qué resultado concreto demostraría que estoy avanzando?
        │
        ├── pertenece opcionalmente a un PROYECTO
        │       ¿Qué iniciativa agrupa este trabajo y sus metas?
        │
        ▼
KEY RESULTS (KR)
¿Qué indicador y valor verificable medirán el resultado?
        │
        ▼
PERIODOS (trimestres / meses)
¿Para cuándo debe alcanzarse o revisarse cada KR?
        │
        ▼
TAREAS
¿Qué acción concreta tengo que ejecutar?
```

**Importante sobre la relación actual:** en la aplicación, un proyecto puede agrupar varias metas (`metas.proyecto_id`). Una meta puede existir sin proyecto. Los KR pertenecen a una meta y se asignan a uno o varios periodos. Las tareas pueden vincularse a una meta, un KR o directamente a un proyecto, según el caso.

La estrategia anual añade una capa superior: sus objetivos se vinculan a las metas operativas existentes. No crea una segunda copia de las metas ni cambia la relación proyecto → metas.

## Las preguntas para decidir qué crear

### 1. ¿Es un objetivo anual?

- ¿Describe un cambio o resultado importante que quiero conseguir durante este año?
- ¿Tiene sentido evaluarlo al cerrar el ejercicio?
- ¿Es suficientemente relevante como para orientar varias decisiones y prioridades?
- ¿Puedo explicar por qué importa, más allá de las tareas que haré?

Si la respuesta es sí, probablemente es un **objetivo anual**.

Ejemplo: «Conseguir que FOODAY genere ingresos recurrentes y rentables».

No es un objetivo anual: «Enviar diez correos», «rediseñar la web» o «hacer una campaña». Son acciones o iniciativas.

### 2. ¿Es una meta?

- ¿Expresa un resultado concreto que quiero alcanzar?
- ¿Puedo saber objetivamente cuándo está conseguido?
- ¿Puedo medir su progreso mediante uno o varios KR?
- ¿Tiene entidad propia aunque cambie el proyecto o las tareas que la impulsan?

Si la respuesta es sí, probablemente es una **meta**.

Ejemplo: «Conseguir cinco clientes de consultoría activos».

Una meta puede estar vinculada a un proyecto o mantenerse independiente. No hay que crear un proyecto solo para poder registrar una meta.

### 3. ¿Es un proyecto?

- ¿Agrupa un conjunto de trabajo relacionado que requiere coordinación?
- ¿Tiene un principio, un desarrollo y un cierre reconocibles?
- ¿Contiene varias metas o entregables que forman parte de una misma iniciativa?
- ¿Me ayuda a organizar y consultar ese trabajo como un conjunto?

Si la respuesta es sí, probablemente es un **proyecto**.

Ejemplo: «Lanzamiento del servicio de diagnóstico de rentabilidad».

Un proyecto no es por sí mismo una medida de éxito. Su avance se entiende observando las metas que agrupa y, por separado, las tareas ejecutadas. Completar muchas tareas no significa necesariamente haber conseguido las metas.

## Un ejemplo completo

- **Objetivo anual:** conseguir ingresos recurrentes y rentables.
- **Proyecto:** lanzamiento y comercialización del servicio de diagnóstico.
- **Metas del proyecto:** conseguir cinco clientes; validar una oferta con margen suficiente.
- **KR de una meta:** número de clientes activos, con valor actual y objetivo.
- **Periodo del KR:** T2 para los primeros clientes y T4 para el objetivo anual, si esa es la planificación acordada.
- **Tareas:** definir la oferta, preparar el caso de muestra, contactar con posibles clientes y realizar reuniones.

El proyecto agrupa las metas; las metas expresan los resultados; los KR permiten comprobarlos; los periodos indican cuándo se esperan; las tareas representan el trabajo.

## Fechas y trimestres: dónde ponerlos

| Elemento | Referencia temporal |
|---|---|
| Objetivo anual | Ejercicio al que pertenece. Se revisa durante el año y al cierre. |
| Proyecto | Puede tener inicio y cierre previstos si ayudan a organizar la iniciativa. No sustituye las fechas de sus metas o KR. |
| Meta | Usa su fecha objetivo cuando existe un plazo real para conseguir el resultado. |
| KR | Se asigna al trimestre, mes o periodo en el que debe medirse o alcanzarse. Un KR puede estar en varios periodos. |
| Tarea | Lleva fecha cuando hay un compromiso o una necesidad concreta de ejecución. |

**Regla práctica:** asigna el trimestre al KR cuando puedas definir qué valor esperas conseguir en ese periodo. Si solo sabes que una meta debe estar terminada antes de una fecha, utiliza la fecha objetivo de la meta. No inventes fechas para rellenar campos.

Un trimestre es una previsión revisable, no una promesa inamovible. Si cambia, actualiza la planificación; no cambies el objetivo anual automáticamente.

## Reglas para evitar duplicidades

1. No crees una meta nueva si ya existe una que representa el mismo resultado. Vincula la existente.
2. No conviertas cada meta en un proyecto. Los proyectos son contenedores opcionales de trabajo relacionado.
3. No uses las tareas como sustituto de metas: completar acciones no demuestra por sí solo un resultado.
4. No dupliques metas dentro de la estrategia anual. El objetivo anual debe referenciar la meta operativa que ya vive en la aplicación.
5. Una meta puede no tener proyecto y seguir siendo válida.
6. Si un proyecto agrupa varias metas, mide su avance por el progreso de esas metas, no solo por el porcentaje de tareas cerradas.

## Cómo usarlo al capturar una idea

1. **¿Qué quiero conseguir?** Si es un resultado concreto y medible, es una meta.
2. **¿Qué iniciativa agrupa ese trabajo y varias metas relacionadas?** Si existe una respuesta clara, es un proyecto.
3. **¿Qué resultado estratégico del ejercicio justifica esa meta?** Si es una prioridad anual, vincúlala al objetivo anual correspondiente.
4. **¿Cómo comprobaré el avance y cuándo?** Define KR y asígnale periodo.
5. **¿Cuál es la siguiente acción física y concreta?** Regístrala como tarea.

Si todavía no puedes responder, déjalo sin clasificar o en captura. Es mejor aclararlo después que crear registros duplicados o forzar una relación incorrecta.
