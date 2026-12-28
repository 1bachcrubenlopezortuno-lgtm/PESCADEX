# Guía de pesca — Plan

**Goal:** guía de pesca consultable en la app y «Cómo pescarlo» en cada pez.
**Architecture:** contenido tipado en `src/guide/`; dos pantallas (`GuidePage`, `ArticlePage`) y un bloque (`SpeciesGuide`) que la ficha del pez incrusta.
**Tech Stack:** React, TypeScript, SVG propio.
**Spec:** `docs/superpowers/specs/2026-12-28-guia-de-pesca-design.md`

## Restricciones globales
- Sin dependencias ni base de datos. Sin cifras de tallas, cupos, vedas o tasas.
- Protegidas sin cebo, montaje ni técnica.

## Review Focus
- Búsqueda sin tildes, con espacios o sin resultados: encuentra o lo dice, con salida.
- Dirección de artículo o sección que no existe: mensaje y enlace a la guía.
- Pez añadido por el grupo: la ficha se abre sin el apartado.
- Volver desde un artículo: la búsqueda sigue puesta.
- Enlace interno a un artículo inexistente: lo caza un test de contenido.

## Tareas
- [ ] **1. Contenido** — `types.ts`, `articles.ts` (`SECTIONS`, `ARTICLES`, `ARTICLE_BY_ID`), `speciesTips.ts` (`SPECIES_TIPS`). Test `content.test.ts`: ids únicos, enlaces válidos, todas las especies cubiertas, protegidas sin consejos de pesca.
- [ ] **2. Dibujos** — `KnotArt.tsx` (`KNOT_ART: Record<id, ReactNode[]>`, uno por paso) y `RigArt.tsx`. Test: tantos dibujos como pasos.
- [ ] **3. Pantallas** — `search.ts` (`searchGuide(q)`), `GuidePage`, `ArticlePage`, rutas, entrada en la Pescadex. Test `guide.test.tsx`.
- [ ] **4. Ficha del pez** — `SpeciesGuide.tsx` en `SpeciesPage`. Test: libre, protegida y añadida por el grupo.
- [ ] **5. Verificación** — tests, lint, build y revisión visual en Chromium a tamaño de móvil.
