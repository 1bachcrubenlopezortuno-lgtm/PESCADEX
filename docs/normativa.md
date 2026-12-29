# Normativa de pesca: de dónde sale cada dato

Revisada el 29 de diciembre de 2026. Los datos están en `src/catalog/rules.ts` y los avisos en `src/catalog/species.json`.

| Tema | Fuente | Versión leída |
| --- | --- | --- |
| Tallas mínimas en el mar | [Tabla de la Junta](https://www.juntadeandalucia.es/sites/default/files/inline-files/2026/04/v1%20Tallas%20minimas%202026.pdf), contrastada con el [RD 560/1995](https://www.boe.es/buscar/act.php?id=BOE-A-1995-8639) | Abril de 2026 / 1-11-2025 |
| Aguas interiores: prohibidas, cupos, aparejos, declaración | [Decreto 205/2023](https://www.juntadeandalucia.es/boja/2023/169/1), arts. 9, 11-13, 17 y anexos I y III | Texto original |
| Aguas exteriores, PescaREC y autorizaciones | [RD 347/2011](https://www.boe.es/buscar/act.php?id=BOE-A-2011-6099), art. 3 bis y anexos I y II | 20-11-2026 |
| Topes en aguas exteriores | [Orden de 26-2-1999](https://www.boe.es/buscar/doc.php?id=BOE-A-1999-5160), art. 4, vigente por la transitoria del RD 347/2011 | |
| Río y embalse | [Orden de 13-1-2023](https://www.juntadeandalucia.es/boja/2023/15/BOJA23-015-00027-1274-01_00276351.pdf), arts. 2, 4, 6-10 | Texto original |
| Pulpo | Decreto 205/2023, art. 11, y [Orden APA/973/2002](https://www.boe.es/buscar/doc.php?id=BOE-A-2002-8534) | |
| Pez espada | [Orden AAA/658/2014](https://www.boe.es/buscar/act.php?id=BOE-A-2014-4514), Decreto 205/2023 (anexo I) y preguntas frecuentes del Ministerio | |
| Voraz en Alborán | [Reglamento (UE) 2026/266](https://www.boe.es/buscar/doc.php?id=DOUE-L-2026-80130), art. 19.5 | Solo 2026 |
| Atún rojo | [Resolución de 28-5-2026](https://www.boe.es/diario_boe/txt.php?id=BOE-A-2026-12503) y [cierres del Ministerio](https://www.mapa.gob.es/es/pesca/temas/control-inspeccion-lucha-pesca-ilegal/aperturasycierres) | Solo 2026 |

## Decisiones con matiz

- **Especies prohibidas:** se pueden registrar si caen sin querer. Dan XP, se desbloquean y salen como «Liberado» (las invasoras, «Retirado del agua»). No cuentan en el total hasta que te cae una.
- **Pulpo:** la única vía legal que queda es desde barco en aguas exteriores del Golfo de Cádiz (mínimo 1 kg).
- **Pez espada:** la norma europea deja que cada país autorice la pesca recreativa, y sigue en el anexo II del RD 347/2011. España la prohíbe a los barcos fuera del censo de palangre, y así lo dice el Ministerio.
- **Tallas:** la tabla de la Junta es informativa. Donde el RD 560/1995 es más bajo que el reglamento europeo, se usa la más alta.
- **Gobio:** la orden de 2023 no lo incluye entre las especies pescables ni aclara qué hacer si cae.

## Cuándo revisarla

Cada enero (reglamentos europeos de posibilidades de pesca), en abril (tabla de tallas de la Junta) y en junio (atún rojo).
Al cambiar algo: `REVIEWED` en `rules.ts`, la fecha del artículo «Licencias y normas» y esta página. Si cambia qué está prohibido, hace falta también un SQL para Supabase.
