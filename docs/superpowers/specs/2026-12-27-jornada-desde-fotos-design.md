# Jornada pasada rellenada desde las fotos — Diseño

Fecha: 2026-12-27 · Estado: pendiente de aprobación

## Por qué

Las 7 jornadas registradas se apuntaron después de pescar, y las 10 capturas llevan foto. El
formulario de jornada pasada es la entrada real de la app, pero hay que teclear lo que las fotos
ya saben, y todos los peces se guardan con la hora de inicio de la jornada.

**Éxito:** apuntar una jornada con varios peces cuesta menos, y cada pez queda con su hora y su marea.

## Qué se verá

    Jornada pasada
    [ Elegir las fotos del día ]
      6 fotos. Día y horas puestos según las fotos: corrígelos si no cuadran.
    Día 26/12/2026   Desde 09:12   Hasta 12:40
    Modalidad: Spinning (la última que usaste)
    Sitio, equipo, tiempo, participantes: como ahora

    Lo que pescaste
      Pez 1 [foto]  Hora 09:12   Especie, peso, medida, cebo
      Pez 2 [foto]  Hora 09:15   [Es el mismo pez que el anterior]

## Reglas

**Fotos**
- Elegir fotos es opcional; el formulario se puede seguir rellenando a mano.
- Se crea un pez por foto, en orden de hora. «Es el mismo pez que el anterior» pasa sus fotos al
  pez de arriba y quita la fila; si la fila tenía datos escritos, los de arriba mandan y solo se
  rellenan los huecos. No se juntan fotos solas: dos peces pueden salir en un minuto.
- Las fotos que no son de un pez se quitan con «Quitar», que ya existe.
- Solo se usa la hora en que se hizo la foto (EXIF `DateTimeOriginal`), leída como hora local. No
  se usa la fecha del archivo: al elegir o reenviar una foto puede ser la de hoy.
- Foto sin hora (p. ej. de WhatsApp): crea su pez al final con la hora vacía y un aviso.
- Si las fotos abarcan más de 18 h, se queda el bloque con más fotos (a igualdad, el más
  reciente) y se avisa: «2 fotos son de otro día y no se han añadido».

**Día y horas**
- «Desde» es la primera foto y «Hasta» la última. Con una sola hora, «Hasta» queda vacío.
- Lo que la persona haya escrito no se pisa, tampoco al añadir más fotos.
- Cada pez tiene «Hora», opcional. Vacía, se guarda la hora de inicio, como ahora.
- En una jornada nocturna, una hora de pez anterior a «Desde» es del día siguiente.

**Sitio**
- Si una foto trae GPS y no hay punto marcado, se marca ese punto.
- Si no lo trae, al elegir el nombre de un sitio donde ya tienes una jornada propia con punto
  exacto, se marca el de la más reciente. Nunca se usa el punto de otra persona.
- Las fotos se leen en el móvil. Se siguen subiendo sin metadatos, y el punto exacto conserva las
  reglas de privacidad actuales.

**Marea de cada pez**
- Se calcula con la hora y la zona del pez, y se muestra en la captura. No se calcula en embalse
  ni río, ni cuando casi no hay carrera de marea.
- Se obtiene al subir la captura, así que también vale para «Registrar captura» y sin cobertura.
  Si falla la consulta, la captura se sube igual, sin marea.
- Se guarda, en vez de consultarse cada vez: el servicio no conserva las mareas antiguas (tiene
  las de marzo de 2026, pero no las de agosto de 2025).
- Al cambiar la hora de una captura se recalcula; si no se puede, se vacía.
- A Open-Meteo solo se le manda la zona de ~5 km, como hasta ahora.

**Tres arreglos**
- **Nocturnas:** si «Hasta» es anterior a «Desde», termina al día siguiente, y se dice bajo el
  campo. Horas iguales o más de 18 h dan error. Vale también al editar.
- **Modalidad:** por defecto la de tu última jornada; sin ninguna, surfcasting. En los dos formularios.
- **Botones:** «Empezar jornada» y «Apuntar jornada pasada» con el mismo peso visual.

## Fuera de alcance

Reconocer la especie, estadísticas, aviso «¿Pescaste algo?» a etiquetados, y rellenar la marea de
las capturas ya guardadas.

## Enfoques

| Enfoque | A favor | En contra |
|---|---|---|
| **Ampliar el formulario actual (elegido)** | Una sola pantalla conocida; todo se puede corregir; las fotos son opcionales | El formulario crece algo |
| Asistente nuevo por pasos | Más guiado | Duplica el formulario y alarga las jornadas en blanco (5 de 7) |
| Tomar solo la hora al añadir foto a cada pez | Cambio mínimo | Sigue siendo pez a pez y no rellena día ni horas |

El usuario eligió rellenar la jornada desde las fotos con los tres arreglos incluidos. Ampliar el
formulario actual, y no hacer un asistente, es propuesta del asistente.

## Decisiones técnicas (del asistente)

- Lectura de EXIF con `exifr` (JPEG y HEIC), incluida en la app para que funcione sin cobertura.
  La agrupación de fotos y el cálculo de horas van en funciones puras, aparte del formulario.
- Columna nueva `catches.tide`, opcional y limitada a los cuatro valores de marea, con su
  migración y `supabase/actualizacion-8-marea-por-captura.sql`; regenerar la instalación completa.
- **Orden de publicación:** primero el SQL en Supabase y después la app. Al revés, fallaría
  guardar capturas.
- Pruebas: agrupación, foto sin hora, medianoche, no pisar lo escrito, unir peces, privacidad del
  sitio, marea con y sin red, y restricción de la columna.

## Por comprobar

Que los móviles del grupo conservan la hora al elegir fotos desde la app instalada. Se prueba con
una foto real en iPhone y Android. Si alguno la borra, allí las fotos crean los peces sin hora y
el resto se rellena a mano.
