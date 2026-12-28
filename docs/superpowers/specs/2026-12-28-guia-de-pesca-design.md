# Guía de pesca — Diseño

Fecha: 2026-12-28 · Estado: aprobado en la conversación («Guía escrita por ti»)

## Por qué
Resolver dudas en plena jornada y que los menos expertos del grupo se defiendan solos, sin salir de
la app ni necesitar cobertura. (El porqué es lectura nuestra; el grupo no lo ha matizado.)

## Qué se verá
- **Guía** (`/guia`): buscador y siete secciones: Nudos, Montajes, Técnicas, Cebos y señuelos,
  Equipo, Mar y tiempo, Seguridad y ley. Se entra desde la cabecera de la Pescadex; la barra
  inferior no cambia.
- **Artículo** (`/guia/:id`): texto corto, pasos y enlaces a lo relacionado. Los 8 nudos van
  dibujados paso a paso; los montajes, pieza a pieza.
- **Ficha de cada pez → «Cómo pescarlo»**: dónde buscarlo, mejor momento, cebos, montaje, técnica y
  un consejo. Se ve aunque no se haya capturado.

## Reglas
- Protegidas: nunca cebo, montaje ni técnica. Solo cómo reconocerlas y cómo soltarlas.
- Peces añadidos por el grupo: sin ese apartado.
- Tallas, cupos, vedas y tasas no se escriben: cambian. Se enlaza a BOE, MAPA y Junta.
- El buscador ignora tildes y encuentra artículos, peces y cebos. La búsqueda va en la dirección,
  para que siga puesta al volver.
- Todo va dentro de la app: funciona sin cobertura y no toca la base de datos.

## Fuera de alcance
Trucos escritos por el grupo (posible segunda fase), vídeos y fotos de terceros.

## Enfoques
| Enfoque | A favor | En contra |
|---|---|---|
| **Contenido en el código (elegido)** | Completa desde el primer día, sin cobertura, sin SQL | Corregir un texto exige publicar |
| Contenido en Supabase, editable por el grupo | Más vuestra | Tablas, permisos, formularios; empieza vacía |
| Enlazar a webs externas | Sin trabajo | No funciona sin cobertura; enlaces que mueren |
