# Jornada desde las fotos — Plan

**Goal:** apuntar una jornada pasada a partir de las fotos, con hora y marea por pez.
**Architecture:** lectura de EXIF y agrupación en módulos propios; el formulario actual los usa; la marea se resuelve al subir la captura.
**Tech Stack:** React, TypeScript, Supabase, `exifr`.
**Spec:** `docs/superpowers/specs/2026-12-27-jornada-desde-fotos-design.md`

## Restricciones globales
- Límite de 18 h por jornada. Lo escrito a mano no se pisa.
- A Open-Meteo solo va la zona de ~5 km. El punto de otra persona nunca se copia.
- El SQL se ejecuta en Supabase antes de publicar la app.

## Review Focus
- Fotos sin EXIF o ilegibles: crean pez sin hora, sin bloquear.
- Día escrito a mano distinto al de las fotos: aviso.
- Añadir fotos en dos tandas, o repetir las mismas: no duplica ni mezcla días.
- Hora de un pez justo antes de «Desde» en una nocturna: no salta al día siguiente.
- Fallo de Open-Meteo: la captura se sube igual.

## Tareas
- [x] **1. Horas** — `src/outings/times.ts`: `localDateTime`, `dayOf`, `timeOf`, `outingRange(day, from, to) → {start, end, overnight, error?}`, `fishTime(range, day, time) → Date`. Test: `times.test.ts`.
- [x] **2. Fotos** — `src/data/photoInfo.ts`: `readPhotoInfo(file) → {file, takenAt, at}`; `src/outings/photoDay.ts`: `pickDay(infos, existing: Date[]) → {kept, dropped}`. Tests: `photoDay.test.ts` y `photoInfo.browser.test.ts` con EXIF real.
- [x] **3. Formulario** — `PastOutingForm`, `StartOutingForm`, `NotebookPage`, `MapPicker`: fotos del día, hora por pez, unir peces, sitio conocido, última modalidad, botones. Test: `photoOuting.test.tsx`.
- [x] **4. Marea** — `fetchTide(at, iso)` en `openMeteo.ts`; `NewCatch.tideAt`, `Catch.tide`; cálculo en `sync.ts` y al cambiar la hora en `api.ts`; se ve en `CatchPage`. Tests: `weather.test.ts`, `offline.test.ts`.
- [x] **5. Base de datos** — migración `20261229000000_marea_por_captura.sql`, `actualizacion-8-marea-por-captura.sql`, instalación completa y `tide.test.sql`.
- [x] **6. Verificación** — tests, navegador, base de datos, lint, build y prueba real en Chromium.
