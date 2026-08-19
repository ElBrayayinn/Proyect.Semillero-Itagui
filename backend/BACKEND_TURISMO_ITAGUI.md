# Backend — Turismo Itagüí

Implementa el backend completo y la capa de datos del portal turístico del municipio de
Itagüí (Antioquia, Colombia). El frontend ya existe en **React + CSS**, construido a partir
de un diseño aprobado de 37 vistas. Tu trabajo es darles funcionalidad real.

---

## 0. Stack y estructura

**Todo en JavaScript (ESM). Sin TypeScript, sin archivos `.ts`, sin tipos ni interfaces.**
Usa JSDoc en los services si necesitas documentar formas de datos.

- Node.js + Express
- MySQL con Prisma como ORM
- Validación con zod
- Autenticación con JWT

```
/backend
  /src
    /modules              ← un módulo por dominio, no por capa técnica
      /auth               ← controller, service, repository, validators, routes
      /usuarios
      /sitios
      /categorias
      /eventos
      /recorridos
      /planificador
      /solicitudes
      /pqrs
      /media
      /galeria
      /resenas
      /busqueda
      /analitica
      /configuracion
      /boletin
      /rutas-arcgis
    /shared
      /middleware         ← auth, roles, errores, rate limit, uploads, auditoría
      /lib                ← cliente ArcGIS, almacenamiento, correo, logger, slug
      /errors             ← clases de error de dominio
      /utils              ← horarios, distancias, días hábiles, radicados
    /config               ← variables de entorno validadas con zod al arrancar
    app.js
    server.js
  /prisma
    schema.prisma
    /migrations
    seed.js
  .env.example
  README.md
```

Regla de arquitectura: el **controller** valida y delega, el **service** decide, el
**repository** habla con la base de datos. Nada de lógica de negocio en los controladores
ni consultas de Prisma fuera de los repositories.

---

## 1. Conceptos del dominio

Antes de modelar, ten claros estos conceptos porque el diseño los distingue:

| Concepto | Qué es |
|---|---|
| **Sitio** | Punto de interés del inventario turístico municipal. Incluye parques, patrimonio, cultura, gastronomía, alojamiento, naturaleza, compras y deporte. |
| **Recorrido** | Itinerario curado por la Secretaría que encadena varios sitios. Puede ofrecer guía municipal. |
| **Mi recorrido** | Itinerario generado por el visitante con el planificador. Se guarda con un código y se comparte. |
| **Evento** | Actividad de la agenda municipal, con fecha, lugar y programación por bloques. |
| **Solicitud de registro** | Petición de un comercio para entrar al inventario. Radicado `TUR-AAAA-NNNN`. Tiene flujo de verificación en campo. |
| **PQRS** | Petición, queja, reclamo, sugerencia o felicitación. Radicado `PQRS-AAAA-NNNN`. Tiene plazos de ley distintos. |

**Solicitudes y PQRS son flujos separados**, con series de radicado distintas, plazos
distintos y bandejas distintas en el panel. No los unifiques.

---

## 2. Modelo de datos

### Sitio
```
id, slug (único, generado del nombre, editable como "URL amigable")
nombre, entradilla (máx 180 caracteres), descripcionLarga (texto enriquecido)
categoriaId, comuna, direccion, latitud, longitud
duracionSugerida, telefono, correo, sitioWeb
redes (JSON: instagram, facebook, whatsapp)
horarios (JSON por día: {dia, abre, cierra, cerrado})
tarifas (JSON), entradaLibre (bool)
servicios (JSON de banderas: entradaLibre, accesibleEnSilla, ciclorruta,
           banosPublicos, parqueadero, wifi, mascotas, ...)
imagenPortadaId, destacado (bool)
estado: BORRADOR | EN_REVISION | PUBLICADO | ARCHIVADO
visibleDesde, autorId, version (entero)
calificacionPromedio, totalResenas, totalVisitas
seoTitulo, seoDescripcion
atributos (JSON validado según categoría)
```

Campos en `atributos`, validados según la categoría:
- **Alojamiento**: `rnt`, `rntVigenteHasta`, `numeroHabitaciones`, `precioDesde`, `servicios[]`
- **Gastronomía**: `tipoCocina`, `rangoPrecio` (`$`|`$$`|`$$$`), `menuUrl`, `domicilios`

### SitioVersion
```
id, sitioId, version, contenido (JSON con el snapshot completo)
autorId, resumenCambio ("horarios", "4 fotos nuevas", "descripción")
fechaCreacion
```
Se crea una versión en cada guardado. El editor muestra el historial y permite
restaurar una versión anterior.

### SitioTraduccion
```
id, sitioId, idioma (ES | EN), nombre, entradilla, descripcionLarga, estado
```
El portal soporta español e inglés. El panel debe poder informar cuántas fichas
están traducidas sobre el total.

### Categoria
```
id, slug, nombre, descripcion, icono, color, orden, activa, tipo
```
Categorías del diseño: Parques, Patrimonio, Cultura, Gastronomía, Naturaleza,
Compras, Deporte, Alojamiento.

### Evento
```
id, slug, titulo, descripcion, imagenPortadaId
fecha, horaInicio, duracionMinutos, todoElDia
sitioId (lugar registrado) o lugarTexto, direccionTexto
categoriaEvento: MUSICA | DEPORTE | INFANTIL | FERIA | CULTURAL | CIUDADANO
entradaLibre, costo, aforo, requiereInscripcion, urlInscripcion
publico, organizador
programacion (JSON: [{hora, descripcion}])
destacadoEnPortada, enviarAlBoletin
cierreDeVias (JSON: {aplica, tramo, notificadoAMovilidad})
estado: BORRADOR | PROGRAMADO | PUBLICADO | CANCELADO
publicarEl (fecha de publicación programada)
```

### Recorrido
```
id, slug, nombre, descripcion, imagenPortadaId
tipo: CULTURAL | GASTRONOMICO | NATURAL | CON_NINOS | DEPORTIVO | CORTO | ACCESIBLE
dificultad: BAJA | MEDIA | ALTA
duracionDeclaradaMinutos, distanciaCalculadaMetros
duracionCaminataMinutos, tiempoEnSitiosMinutos, duracionCalculadaMinutos
ofreceGuia (bool), guiaDias, guiaHora, guiaCupoMaximo
estado, destacado
```

### RecorridoParada
```
id, recorridoId, sitioId, orden, tiempoEstanciaMinutos, notas
```

### MiRecorrido
```
id, codigo (único, compartible, sin autenticación)
fechaVisita, duracionDisponibleMinutos
compania: SOLO | PAREJA | FAMILIA | GRUPO
intereses (array de slugs de categoría)
preferencias (JSON: soloAccesibles, evitarCaminatasLargas, incluirComida)
paradas (JSON: [{sitioId, orden, horaLlegada, minutosEstancia}])
totalMinutos, distanciaMetros, costoEstimado
avisos (JSON: [{tipo, mensaje}])
fechaCreacion, fechaExpiracion
```
No requiere cuenta de usuario. El código es la única llave.

### SolicitudRegistro
```
id, radicado (TUR-AAAA-NNNN, generado en el servidor)
nombreSitio, categoriaId, entradilla (máx 600), direccion, comuna
telefono, correo, horarioTexto, sitioWebORed
solicitanteNombre, solicitanteRol, solicitanteDocumento
rnt, camaraComercioMediaId, autorizacionImagenesMediaId
fotos (relación con Media, mínimo 3, máximo 10)
estado: BORRADOR | NUEVA | EN_VERIFICACION | APROBADA | RECHAZADA | CORRECCION_SOLICITADA
asignadoAId, fechaVisitaAgendada
listaVerificacion (JSON: direccionEnMunicipio, camaraComercio,
                   autorizacionImagenes, visitaRealizada, horarioConfirmado)
notaVerificacion, motivoRechazo
sitioCreadoId (cuando se aprueba)
aceptaTratamientoDatos (bool, obligatorio, Ley 1581 de 2012)
fechaRadicacion, fechaLimite (5 días hábiles), fechaResolucion
```

### Pqrs
```
id, radicado (PQRS-AAAA-NNNN)
tipo: PETICION | QUEJA | RECLAMO | SUGERENCIA | FELICITACION
subtipo: INTERES_GENERAL | SOLICITUD_INFORMACION | CONSULTA_ESPECIALIZADA
nombreCompleto, documento, correo, telefono
asunto, descripcion, sitioRelacionadoId
adjuntos (relación con Media, hasta 5 archivos de 5 MB)
estado: RECIBIDA | ASIGNADA | RESPONDIDA | TRASLADADA | CERRADA
asignadoAId, respuesta, respondidoPorId, fechaRespuesta
dependenciaTraslado
aceptaTratamientoDatos (bool, obligatorio)
fechaRadicacion, fechaLimite, diasHabilesRestantes (calculado)
```

**Plazos legales, calculados en días hábiles colombianos** (excluye sábados, domingos
y festivos de ley — implementa el calendario de festivos colombianos con la Ley 51 de 1983):

| Tipo | Plazo |
|---|---|
| Petición de interés general | 15 días |
| Queja o reclamo | 10 días |
| Solicitud de información | 10 días |
| Consulta especializada | 30 días |

### PlantillaRespuesta
```
id, nombre, cuerpo, tipoAplicable, activa
```
El panel ofrece plantillas al responder una PQRS (ejemplo: "servicio temporal",
"traslado a otra dependencia").

### Usuario
```
id, nombreCompleto, correo (solo dominio @itagui.gov.co), hashContrasena
rol: ADMIN | EDITOR | VERIFICADOR | CONSULTA
dependencia (Turismo, Cultura, Desarrollo Económico, Comunicaciones, TIC)
activo, ultimoAcceso, invitacionToken, invitacionExpira
fechaCreacion, creadoPorId
```

### Media
```
id, url, urlMiniatura, nombreArchivo, mimeType, tamanoBytes, ancho, alto
tipo: FOTOGRAFIA | VIDEO | DOCUMENTO
textoAlternativo (nulo = marcado como "sin alt")
coleccionId, categoriaGaleria, credito, anio, esKitPrensa (bool)
contadorUsos (calculado), subidoPorId, fechaCreacion
```

### Coleccion
```
id, nombre, descripcion, portadaMediaId
```

### Resena
```
id, sitioId, calificacion (1–5), comentario, nombreVisitante, correoVisitante
estado: PENDIENTE | APROBADA | RECHAZADA
moderadaPorId, fechaCreacion
```

### AporteFotografico
```
id, nombreAutor, correoAutor, mensaje, archivos (relación con Media)
estado: PENDIENTE | APROBADO | RECHAZADO
fechaCreacion
```

### EventoAnalitica
```
id, tipo: VISTA_SITIO | VISTA_EVENTO | VISTA_RECORRIDO | BUSQUEDA |
          BUSQUEDA_SIN_RESULTADO | INICIO_RUTA | LLEGADA_RUTA |
          RECORRIDO_CREADO | DESCARGA_MEDIA
entidadId, termino (para búsquedas), sesionId (anónimo)
dispositivo: MOVIL | ESCRITORIO | TABLETA
procedencia (ciudad aproximada), duracionSegundos, fecha
```
Sin IP ni identificadores personales. Solo agregados.

### Configuracion
Tabla clave-valor tipada, editable desde el panel:
```
datosInstitucionales (nombre del portal, dependencia, correo, teléfono, dirección)
mostrarAbiertoAhora (bool)
permitirResenas (bool)
registroPublicoHabilitado (bool)
versionInglesActiva (bool)
modoMantenimiento (bool)
integraciones (JSON de estado: cartografiaIGAC, analitica, boletin, ventanillaUnica)
```
Los colores institucionales son fijos, definidos por el manual de marca: no se editan.

### SuscriptorBoletin
```
id, correo, activo, tokenBaja, fechaSuscripcion, fechaBaja
```

### RegistroAuditoria
```
id, usuarioId, accion, entidad, entidadId, cambios (JSON), ip, fecha
```
Toda acción de escritura en el panel queda registrada. La vista de Configuración
expone una pestaña de auditoría.

---

## 3. Matriz de permisos

Esta matriz está definida en el diseño y es normativa. Impleméntala como un mapa de
capacidades, no como comparaciones sueltas de rol dispersas por el código.

| Acción | Admin | Editor | Verificador | Consulta |
|---|:---:|:---:|:---:|:---:|
| Crear y editar sitios | ✔ | ✔ | ✔ | ✘ |
| Publicar y despublicar | ✔ | ✘ | ✘ | ✘ |
| Aprobar solicitudes | ✔ | ✘ | ✔ | ✘ |
| Responder PQRS | ✔ | ✔ | ✘ | ✘ |
| Gestionar usuarios y configuración | ✔ | ✘ | ✘ | ✘ |

El rol **Consulta** solo lee. Verifica el permiso en el service, no solo en el
middleware de ruta: el frontend nunca es la fuente de verdad.

---

## 4. API pública (sin autenticación)

```
GET  /api/sitios                  ?categoria&comuna&q&destacado&accesible&pagina&limite
GET  /api/sitios/:slug            ← ficha completa
GET  /api/sitios/:slug/cercanos   ?radio=1000
GET  /api/sitios/:slug/resenas    ?pagina
POST /api/sitios/:slug/resenas    ← queda PENDIENTE de moderación
GET  /api/categorias
GET  /api/mapa/sitios             ← id, nombre, lat, lng, categoría, comuna (ligero)

GET  /api/eventos                 ?mes&anio&categoria&sitioId
GET  /api/eventos/:slug
GET  /api/eventos/:slug/ics       ← "Añadir al calendario"

GET  /api/recorridos              ?tipo&dificultad&accesible
GET  /api/recorridos/:slug        ← con paradas ordenadas y sitios expandidos

GET  /api/alojamiento             ?comuna&precioMax&servicios
GET  /api/gastronomia             ?tipoCocina&rangoPrecio&comuna

GET  /api/galeria                 ?categoria&tipo&pagina
GET  /api/galeria/kit-prensa      ← alta resolución
POST /api/galeria/aportes         ← envío ciudadano de fotografías

GET  /api/buscar                  ?q&tipo&pagina
GET  /api/buscar/sugerencias      ?q          ← autocompletado del header
GET  /api/buscar/populares                    ← "lo más buscado"

POST /api/planificador/generar    ← devuelve un MiRecorrido con código
GET  /api/planificador/:codigo
PATCH /api/planificador/:codigo   ← cambiar hora, añadir o quitar parada
GET  /api/planificador/:codigo/pdf

POST /api/solicitudes             ← devuelve radicado TUR-AAAA-NNNN
GET  /api/solicitudes/:radicado/estado    ← consulta pública, sin sesión
POST /api/pqrs                    ← devuelve radicado PQRS-AAAA-NNNN
GET  /api/pqrs/:radicado/estado           ← consulta pública, sin sesión

GET  /api/conoce                  ← historia, cifras, hitos, comunas, datos útiles
GET  /api/configuracion/publica   ← banderas que el frontend necesita
POST /api/boletin/suscribir
GET  /api/boletin/baja/:token
POST /api/analitica               ← registro no bloqueante
```

### Reglas de las respuestas públicas

1. **Nunca** exponer registros en `BORRADOR`, `EN_REVISION` o `ARCHIVADO`.
2. **La tarjeta muestra lo puntual; la ficha muestra todo.** El listado devuelve solo
   `id, slug, nombre, entradilla, imagenPortada, categoria, comuna, calificacion,
   totalResenas, abiertoAhora`. La descripción larga, la galería, los horarios completos,
   el contacto, las tarifas, los servicios y las reseñas **solo** se devuelven en el
   endpoint de detalle.
3. Todo listado responde `{datos, paginacion:{pagina, limite, total, totalPaginas}}`.
4. **`abiertoAhora` se calcula en el servidor**, comparando los horarios contra la hora
   actual en `America/Bogota`, y se devuelve resuelto junto con `cierraA` o `abreA`.
   El frontend no hace ese cálculo. Respeta la bandera `mostrarAbiertoAhora` de
   configuración.
5. El buscador registra el término. Si no hay resultados, registra
   `BUSQUEDA_SIN_RESULTADO` — el panel de estadísticas lo usa para detectar contenido
   faltante en el inventario.
6. Si `modoMantenimiento` está activo, todas las rutas públicas responden 503 con el
   aviso configurado, excepto las de salud.

---

## 5. API de administración (autenticada)

```
POST   /api/auth/login                 ← access token 15 min + refresh en cookie httpOnly
POST   /api/auth/refresh
POST   /api/auth/logout
POST   /api/auth/recuperar
POST   /api/auth/restablecer
GET    /api/auth/yo
POST   /api/auth/aceptar-invitacion
```

CRUD completo bajo `/api/admin` para: `sitios`, `categorias`, `eventos`, `recorridos`,
`media`, `colecciones`, `usuarios`, `resenas`, `plantillas`.

```
PATCH  /api/admin/sitios/:id/estado          ← publicar, despublicar, archivar
GET    /api/admin/sitios/:id/versiones
POST   /api/admin/sitios/:id/versiones/:v/restaurar
GET    /api/admin/sitios/:id/calidad         ← porcentaje + lista de faltantes
POST   /api/admin/sitios/:id/traducciones

PATCH  /api/admin/recorridos/:id/paradas     ← reordenamiento por arrastre
GET    /api/admin/recorridos/:id/calculo     ← distancia y tiempo reales vs declarados

PATCH  /api/admin/eventos/:id/estado
POST   /api/admin/eventos/:id/programar
GET    /api/admin/eventos/:id/prepublicacion ← lista de verificación previa

GET    /api/admin/solicitudes                ?estado&categoria&asignadoA&pagina
GET    /api/admin/solicitudes/:id
PATCH  /api/admin/solicitudes/:id/asignar
PATCH  /api/admin/solicitudes/:id/verificacion   ← lista de verificación y nota
POST   /api/admin/solicitudes/:id/visita         ← agendar visita
POST   /api/admin/solicitudes/:id/aprobar        ← crea el Sitio en BORRADOR y notifica
POST   /api/admin/solicitudes/:id/rechazar       ← exige motivo, notifica
POST   /api/admin/solicitudes/:id/corregir       ← "pedir corrección", notifica
POST   /api/admin/solicitudes/asignar-lote

GET    /api/admin/pqrs                       ?estado&tipo&asignadoA&porVencer
PATCH  /api/admin/pqrs/:id/asignar
POST   /api/admin/pqrs/:id/responder         ← envía correo y cierra
POST   /api/admin/pqrs/:id/trasladar
GET    /api/admin/pqrs/informe-mensual

GET    /api/admin/resumen                    ← tarjetas, tareas de hoy, actividad reciente
GET    /api/admin/estadisticas               ?periodo=7d|30d|12m
GET    /api/admin/estadisticas/comparativo   ← año actual vs anterior
GET    /api/admin/estadisticas/sin-resultado
POST   /api/admin/informes                   ← genera XLSX o PDF
GET    /api/admin/exportar/sitios            ← CSV del inventario

GET    /api/admin/media                      ?tipo&sinAlt&coleccion&pagina
POST   /api/admin/media                      ← subida múltiple
GET    /api/admin/media/almacenamiento       ← usado / cuota
GET    /api/admin/media/:id/usos             ← dónde se usa el archivo

GET    /api/admin/configuracion
PATCH  /api/admin/configuracion
GET    /api/admin/auditoria                  ?usuario&entidad&desde&hasta
```

---

## 6. Lógica de negocio no trivial

Estas son las partes donde el diseño impone reglas concretas. Impleméntalas con cuidado
y con pruebas unitarias.

### 6.1 Cálculo de días hábiles y vencimientos
Calendario de festivos colombianos (Ley 51 de 1983, con traslado al lunes siguiente donde
aplica). Cada solicitud y cada PQRS calcula su `fechaLimite` al radicarse. Un job diario
recalcula `diasHabilesRestantes` y marca los registros por vencer. El panel muestra
"Vence hoy", "Vence en 2 días", y las tarjetas del resumen cuentan los que vencen
esta semana.

### 6.2 Aprobación de solicitud → creación de sitio
Al aprobar, se crea un `Sitio` en estado `BORRADOR` precargado con los datos declarados
y las fotografías aportadas, se enlaza `sitioCreadoId`, se notifica al solicitante por
correo y queda listo para que un Editor lo complete. Nunca se publica automáticamente.

### 6.3 Calidad de la ficha
Puntaje de 0 a 100 con reglas explícitas y lista de faltantes. Ejemplo del diseño:
descripción y entradilla completas, fotografías con texto alternativo, teléfono de
contacto directo, video de recorrido. Devuelve tanto el porcentaje como los ítems
pendientes redactados en español.

### 6.4 Planificador de visita
Entrada: fecha, duración disponible, compañía, intereses, preferencias.
Proceso:
1. Selecciona sitios candidatos por interés, comuna y `abiertoAhora` en la franja.
2. Filtra por accesibilidad si se pidió `soloAccesibles`.
3. Ordena las paradas resolviendo la ruta más corta (para pocas paradas basta fuerza
   bruta; a partir de seis, vecino más cercano con mejora 2-opt).
4. Si `evitarCaminatasLargas`, descarta candidatos a más de 800 m de la parada anterior.
5. Si `incluirComida`, inserta una parada de almuerzo y una de café en franjas coherentes.
6. Asigna horas de llegada sumando estancia y tiempo de caminata real (ArcGIS).
7. Genera avisos: si una parada choca con un horario de cierre o con un evento del sitio
   (por ejemplo, la misa de 12), ajusta la hora y explica el ajuste en lenguaje natural.
8. Estima el costo sumando tarifas y precios de referencia.

### 6.5 Discrepancia en recorridos
El admin declara una duración; el sistema calcula la real desde ArcGIS más los tiempos de
estancia. Si difieren en más de cinco minutos, devuelve una advertencia con ambos valores.

### 6.6 Cierre de vías
Si un evento marca `cierreDeVias.aplica`, al publicarlo se registra la notificación a
Movilidad y se expone el aviso en la ficha pública del evento.

### 6.7 Moderación
Las reseñas y los aportes fotográficos entran como `PENDIENTE` y solo aparecen en el
portal tras aprobación, respetando la bandera `permitirResenas`.

---

## 7. Integración con ArcGIS

El visitante no debe salir del portal para llegar a un sitio.

```
POST /api/rutas/calcular
  entrada: {origen:{lat,lng}, destinoSitioId, modo: PIE|BICICLETA|VEHICULO}
  salida:  {geometria, distanciaMetros, duracionSegundos,
            indicaciones:[{texto, distancia, maniobra}]}

POST /api/rutas/recalcular              ← cuando el usuario se desvía
POST /api/rutas/recorrido/:id           ← multiparada, respetando el orden
POST /api/rutas/optimizar               ← usado por el planificador
GET  /api/rutas/matriz                  ← tiempos entre paradas
```

Reglas obligatorias:

- La API key de ArcGIS vive **solo** en el servidor, en variable de entorno. Nunca se
  envía al cliente. El backend actúa como proxy.
- Cachea por par origen-redondeado / destino / modo durante 24 horas para no gastar
  créditos. Redondea el origen a 3 decimales.
- Ante fallo del servicio: devuelve distancia en línea recta con
  `rutaAproximada: true` para que el frontend lo indique, en vez de romper la vista.
- Rate limit de 30 peticiones por sesión y hora.
- Registra `INICIO_RUTA` al calcular y `LLEGADA_RUTA` cuando el frontend confirme.
- La capa base del mapa viene de la cartografía municipal (IGAC), configurada como
  integración.

---

## 8. Comportamientos del frontend a conectar

### 8.1 Skeleton loading
Nunca un spinner solo. El esqueleto conserva la forma exacta del contenido final:
mosaico de sitios, ficha, tarjeta lateral, tabla del panel. Pulso de **1,4 s**, sin texto
de "cargando". Duración mínima de 300 ms para evitar parpadeo.

Variantes que el diseño define y hay que respetar:
- **Esqueleto de forma** para carga inicial de contenido.
- **Carga puntual** (spinner pequeño en el botón) solo para acciones del usuario: enviar
  formulario, calcular ruta, guardar parada.
- **Barra de progreso** para cargas con final conocido: subida de fotos y documentos.
- **Píldora en línea** ("Buscando sitios…") sobre el mapa y el buscador, cuando el
  contenido previo sigue siendo válido.

Crea un hook `useConsulta` que exponga `{datos, cargando, error, recargar}` y úsalo en
todas las vistas.

### 8.2 Buscador del header
Colapsado muestra solo el icono. Al hacer clic o pulsar `⌘K` / `Ctrl+K` se despliega con
animación de ancho (200–300 ms, sin rebote) y toma el foco. Desde el segundo carácter
consulta sugerencias con debounce de 300 ms y abre el panel con:
- Sugerencias con el fragmento coincidente resaltado
- Búsquedas recientes (guardadas en el cliente)
- Lo más buscado (desde el servidor)

Cancela la petición anterior con `AbortController` en cada pulsación. `Escape` cierra y
colapsa. Navegación con flechas y Enter.

### 8.3 Buscador y filtros de la vista de sitios
- Campo vacío → se listan todos los sitios paginados.
- Al escribir → la lista actual **se desvanece** (opacidad a 0 en ~150 ms), se consulta
  con debounce de 300 ms, y los resultados coincidentes entran con desvanecido. Nunca un
  salto brusco.
- Al borrar → vuelve al listado completo con la misma transición.
- Los filtros se combinan con el texto y se reflejan en la URL
  (`?categoria=parques&q=ditaires`) para que la vista sea compartible y sobreviva al
  refresco.
- Contador de resultados que se actualiza con la consulta.
- Estado vacío de búsqueda sin resultados, **distinto** del estado de "aún no hay sitios
  registrados", con búsquedas relacionadas sugeridas.

### 8.4 Tarjeta contra ficha
La tarjeta del mosaico muestra imagen, nombre, categoría, comuna, calificación y estado
de apertura. Toda la demás información se carga solo al entrar a la ficha, con su propia
petición al endpoint de detalle. No precargues la ficha completa en el listado.

### 8.5 Subnav de fichas largas
Barra que aparece pegada bajo el header al llegar a la descripción y se mantiene visible.
Migas de pan de máximo cuatro niveles, donde el último nunca es enlace. Las pestañas son
anclas dentro de la misma página, no navegación. Máximo dos acciones: una primaria en
verde y una secundaria con contorno.

### 8.6 Navegación en vivo
Solicitud de permiso de geolocalización con modal previo. Si se deniega, ofrecer cálculo
desde un punto elegido en el mapa. Con permiso, `watchPosition` actualiza la posición; el
progreso se calcula sobre distancia recorrida contra total; la ETA se recalcula con la
velocidad promedio real. Desvío de más de 50 m durante más de 15 segundos ofrece
recalcular. A menos de 30 m del destino se dispara el estado de llegada. El panel conserva
su estado si el usuario navega dentro del portal: guárdalo en un contexto de React, no en
el estado local del componente.

### 8.7 Guardar y añadir al recorrido
Las acciones "Guardar" y "Añadir al recorrido" de la ficha funcionan sin cuenta: se
persisten en el cliente y se sincronizan con un `MiRecorrido` por código cuando el
visitante decide guardarlo o compartirlo.

### 8.8 Todo el contenido es administrable
No debe quedar **ningún** texto, imagen, cifra ni dato quemado en el frontend: sitios,
categorías, eventos, recorridos, galería, contenido de "Conoce Itagüí", datos de contacto,
enlaces del pie de página y textos legales salen todos de la API.

---

## 9. Requisitos transversales

- **Validación** con zod en cuerpo, parámetros y consulta. Los errores devuelven **422**
  con detalle por campo, en el formato que el frontend necesita para marcar los inputs.
- **Errores** con manejador centralizado y formato uniforme
  `{error:{codigo, mensaje, detalles}}`. Mensajes en español aptos para mostrar al
  usuario. Nunca filtrar trazas en producción.
- **Seguridad**: bcrypt con 12 rondas, JWT firmado, refresh en cookie httpOnly, rate limit
  en login (5 intentos por 15 minutos por IP), Helmet, CORS restringido al dominio del
  frontend, compresión.
- **Correo institucional obligatorio** en las cuentas del panel: solo `@itagui.gov.co`.
- **Uploads**: fotografías hasta 2 MB en el formulario público y 20 MB en el panel;
  documentos PDF hasta 5 MB; conversión a webp y miniatura; almacenamiento en disco local
  detrás de una abstracción que permita cambiar a S3 sin tocar los módulos; cuota total
  configurable (10 GB por defecto).
- **Datos personales**: la aceptación del tratamiento conforme a la Ley 1581 de 2012 es
  obligatoria en solicitudes, PQRS y aportes fotográficos, y se almacena con fecha.
- **Fechas** en UTC en la base de datos, servidas en `America/Bogota`.
- **Slugs** únicos automáticos con sufijo numérico ante colisión.
- **Auditoría** de toda escritura del panel.
- **Correos transaccionales**: radicado de solicitud, radicado de PQRS, respuesta de PQRS,
  aprobación o rechazo de solicitud, invitación de usuario, recuperación de contraseña,
  boletín semanal. Plantillas en HTML con la identidad del portal.

### Seed
Datos realistas de Itagüí, tomados del diseño:
- 8 categorías; 6 comunas y el corregimiento El Manzanillo
- Al menos 20 sitios, incluidos Parque Ditaires, Iglesia Nuestra Señora del Rosario,
  Casa de la Cultura, Zona gastronómica Calle 50, Alto de Manzanillo, Parque Obrero
  Simón Bolívar, Bulevar comercial calle 51, Mayorca Mega Plaza, y establecimientos de
  alojamiento y gastronomía con RNT
- 12 recorridos con sus paradas
- 28 eventos de agosto de 2026
- 7 solicitudes en distintos estados y 12 PQRS con distintos vencimientos
- 5 usuarios cubriendo los cuatro roles
- Contenido de "Conoce Itagüí": fundación en 1743, 21,09 km², 1.550 m de altitud,
  21 °C promedio, los cinco hitos históricos y las descripciones de las comunas
- Un ADMIN inicial con credenciales en `.env.example`

### README
En `/backend`: instalación, variables de entorno, comandos de migración y seed, y la
lista completa de endpoints.

---

## 10. Orden de trabajo

1. Esquema de Prisma completo, migraciones y seed.
2. Infraestructura compartida: config, errores, middleware, auth, matriz de permisos,
   utilidades de días hábiles y horarios.
3. Módulos públicos de lectura: categorías, sitios, eventos, recorridos, alojamiento,
   gastronomía, galería, conoce.
4. Búsqueda, sugerencias y analítica.
5. Solicitudes y PQRS, con radicados, plazos y correos.
6. Panel administrativo: resumen, CRUD, versionado, verificación, moderación, multimedia,
   usuarios, configuración, auditoría.
7. ArcGIS con caché y degradación ante fallos.
8. Planificador de visita y Mi recorrido.
9. Estadísticas, informes y exportaciones.
10. Conexión del frontend: `useConsulta`, esqueletos, buscadores, subnav y navegación.

Al terminar cada bloque, muestra los archivos creados y un resumen breve antes de seguir.
