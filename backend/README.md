# API de Turismo Itagüí

Backend del portal turístico del municipio de Itagüí. Node.js + Express, MySQL con
Prisma, validación con zod y autenticación con JWT. Todo en JavaScript (ESM).

## Puesta en marcha

```bash
cd backend
npm install
cp .env.example .env        # revisa DATABASE_URL y los secretos JWT
npm run prisma:generar
npm run db:preparar         # aplica migraciones y siembra datos de Itagüí
npm run dev                 # http://localhost:4000
```

Requisitos: Node.js 20 o superior y MySQL 8.

Comprobación rápida: `curl http://localhost:4000/api/salud`.

### Cuenta inicial

La siembra crea un ADMIN con las credenciales de `.env` (`ADMIN_CORREO` y
`ADMIN_CONTRASENA`) y cuatro cuentas de ejemplo, una por rol, con la contraseña
`Turismo2026*`:

| Correo | Rol | Dependencia |
|---|---|---|
| `admin@itagui.gov.co` | ADMIN | TIC |
| `paula.restrepo@itagui.gov.co` | EDITOR | Turismo |
| `camilo.estrada@itagui.gov.co` | EDITOR | Comunicaciones |
| `yeison.hurtado@itagui.gov.co` | VERIFICADOR | Desarrollo Económico |
| `marta.rios@itagui.gov.co` | CONSULTA | Cultura |

Solo se admiten correos `@itagui.gov.co` en el panel.

## Comandos

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor con recarga automática |
| `npm start` | Servidor en producción |
| `npm run prisma:generar` | Genera el cliente de Prisma |
| `npm run prisma:migrar` | Crea una migración a partir del esquema |
| `npm run prisma:desplegar` | Aplica las migraciones pendientes |
| `npm run seed` | Siembra los datos (idempotente) |
| `npm run db:preparar` | Migra y siembra de una vez |
| `npm test` | Pruebas unitarias de la lógica de negocio |

## Variables de entorno

Todas se validan con zod al arrancar: si falta una o viene mal, el proceso no
levanta y dice cuál es. `.env.example` trae la lista completa comentada.

| Variable | Para qué |
|---|---|
| `DATABASE_URL` | Conexión a MySQL |
| `PUERTO`, `NODE_ENV`, `ZONA_HORARIA` | Entorno del proceso |
| `ORIGEN_FRONTEND`, `URL_PORTAL`, `URL_API` | CORS y enlaces de los correos |
| `JWT_SECRETO`, `JWT_SECRETO_REFRESCO`, `JWT_EXPIRA` | Firma de tokens |
| `ADMIN_CORREO`, `ADMIN_CONTRASENA` | Cuenta inicial de la siembra |
| `ALMACENAMIENTO`, `ALMACENAMIENTO_RUTA`, `ALMACENAMIENTO_CUOTA_GB` | Archivos y cuota |
| `SMTP_*`, `CORREO_REMITENTE` | Correo transaccional |
| `CORREO_MOVILIDAD` | Destinatario del aviso de cierre de vías |
| `ARCGIS_API_KEY`, `ARCGIS_*` | Proxy de rutas |

Sin `SMTP_HOST` los correos no se pierden: se imprimen en la consola con su
asunto y destinatario, para poder probar los flujos de radicación.
La clave de ArcGIS vive solo aquí y nunca llega al cliente.

## Arquitectura

Un directorio por dominio, no por capa técnica: la estructura grita de qué trata
el sistema antes que con qué está hecho.

```
src/
  modules/          un módulo por dominio
    auth/             controller · service · repository · validators · routes
    categorias/  sitios/  eventos/  recorridos/  resenas/
    galeria/  conoce/  busqueda/  analitica/  configuracion/
    solicitudes/  pqrs/  media/  usuarios/  plantillas/
    auditoria/  panel/  rutas/  planificador/
    estadisticas/  informes/
  shared/
    middleware/     autenticación, permisos, errores, validación, límites,
                    subidas, auditoría, mantenimiento
    lib/            prisma, jwt, permisos, seo, almacenamiento, imágenes,
                    adjuntos, correo, plantillas de correo, auditoría,
                    programador, logger, slug
    errors/         clases de error de dominio
    utils/          fechas, festivos, días hábiles, horarios, distancias,
                    radicados, respuestas
  config/           entorno validado con zod
  app.js            cadena de middleware y montaje de módulos
  server.js         arranque, comprobaciones y apagado ordenado
prisma/
  schema.prisma · migrations/ · seed.js · datos/
```

Regla de capas: el **controller** valida y delega, el **service** decide, el
**repository** habla con la base de datos. No hay lógica de negocio en los
controladores ni consultas de Prisma fuera de los repositories.

Un dominio con panel guarda su parte administrativa en el mismo módulo, con el
sufijo `.admin.` (`sitios.admin.service.js`, `eventos.admin.routes.js`). El
editor de fichas vive junto a la ficha pública, no en una carpeta `admin/`
aparte: lo que cambia entre las dos es quién entra, no de qué tratan.

### Respuestas

Los listados responden `{datos, paginacion:{pagina, limite, total, totalPaginas}}`.
Los detalles responden el objeto. Los errores, siempre:

```json
{ "error": { "codigo": "DATOS_INVALIDOS", "mensaje": "Revisa los datos del formulario",
             "detalles": { "correo": "Usa tu correo institucional @itagui.gov.co" } } }
```

`detalles` trae un mensaje por campo, que es lo que el formulario necesita para
marcar el input. Los errores de validación son **422**.

### Permisos

La matriz del diseño vive en un único mapa de capacidades
(`src/shared/lib/permisos.js`) y se verifica en el service, no solo en la ruta.

| Acción | Admin | Editor | Verificador | Consulta |
|---|:---:|:---:|:---:|:---:|
| Crear y editar sitios | ✔ | ✔ | ✔ | ✘ |
| Publicar y despublicar | ✔ | ✘ | ✘ | ✘ |
| Aprobar solicitudes | ✔ | ✘ | ✔ | ✘ |
| Responder PQRS | ✔ | ✔ | ✘ | ✘ |
| Gestionar usuarios y configuración | ✔ | ✘ | ✘ | ✘ |
| Moderar reseñas y aportes | ✔ | ✔ | ✘ | ✘ |
| Subir y organizar multimedia | ✔ | ✔ | ✔ | ✘ |
| Eliminar archivos multimedia | ✔ | ✘ | ✘ | ✘ |
| Consultar la auditoría | ✔ | ✘ | ✘ | ✘ |
| Consultar estadísticas | ✔ | ✔ | ✔ | ✔ |
| Generar informes y exportaciones | ✔ | ✔ | ✘ | ✘ |

El login devuelve las capacidades del rol para que el panel pinte su menú; la
decisión real la sigue tomando el servidor.

## Endpoints disponibles

### Servicio y autenticación

| Método | Ruta | Notas |
|---|---|---|
| GET | `/api/salud` | Estado del servicio; nunca se apaga por mantenimiento |
| GET | `/api/configuracion/publica` | Banderas y datos que el portal necesita |
| POST | `/api/auth/login` | Acceso de 15 min + refresco en cookie httpOnly |
| POST | `/api/auth/refresh` | Rota el refresco; reusar uno viejo cierra la sesión |
| POST | `/api/auth/logout` | |
| POST | `/api/auth/recuperar` | Responde igual exista o no la cuenta |
| POST | `/api/auth/restablecer` | Token de un solo uso, válido una hora |
| POST | `/api/auth/aceptar-invitacion` | Activa una cuenta invitada |
| POST | `/api/auth/cambiar-contrasena` | Cierra las demás sesiones |
| GET | `/api/auth/yo` | Perfil y capacidades de la sesión |

### Inventario

| Método | Ruta | Consulta |
|---|---|---|
| GET | `/api/categorias` | Con el número de sitios publicados de cada una |
| GET | `/api/sitios` | `categoria` `comuna` `q` `destacado` `accesible` `pagina` `limite` |
| GET | `/api/sitios/comunas` | Comunas con sitios, para armar el filtro |
| GET | `/api/sitios/:slug` | Ficha completa, con horarios, galería y bloque `seo` |
| GET | `/api/sitios/:slug/cercanos` | `radio` en metros (100–5000, por defecto 1000) |
| GET | `/api/sitios/:slug/resenas` | `pagina` `limite`; incluye el histograma de estrellas |
| POST | `/api/sitios/:slug/resenas` | Queda PENDIENTE de moderación |
| GET | `/api/mapa/sitios` | Capa ligera: id, nombre, lat, lng, categoría, color |
| GET | `/api/alojamiento` | `comuna` `precioMax` `servicios` `q` |
| GET | `/api/gastronomia` | `comuna` `tipoCocina` `rangoPrecio` `q` |

### Agenda y recorridos

| Método | Ruta | Consulta |
|---|---|---|
| GET | `/api/eventos` | `mes` `anio` `categoria` `sitioId` `destacado` `proximos` |
| GET | `/api/eventos/:slug` | Programación, aviso de cierre de vías y relacionados |
| GET | `/api/eventos/:slug/ics` | «Añadir al calendario» |
| GET | `/api/recorridos` | `tipo` `dificultad` `accesible` `destacado` |
| GET | `/api/recorridos/:slug` | Paradas ordenadas y comparación de duraciones |

### Buscador y analítica

| Método | Ruta | Consulta |
|---|---|---|
| GET | `/api/buscar` | `q` `tipo` (`todo`\|`sitio`\|`evento`\|`recorrido`) `pagina` |
| GET | `/api/buscar/sugerencias` | `q` `limite`; autocompletado del encabezado |
| GET | `/api/buscar/populares` | `dias` `limite`; «lo más buscado» |
| POST | `/api/analitica` | Registro no bloqueante; responde 204 |

El buscador registra cada término y, cuando no encuentra nada, lo registra como
`BUSQUEDA_SIN_RESULTADO`: es así como el panel descubre qué falta en el
inventario. Las sugerencias **no** registran analítica —se disparan en cada
pulsación y ensuciarían la estadística—, y `/api/analitica` solo acepta los
tipos que el navegador puede conocer de primera mano (`LLEGADA_RUTA`,
`RECORRIDO_CREADO`, `DESCARGA_MEDIA`); las vistas de ficha las cuenta el
servidor al servirlas.

Las sugerencias devuelven el texto partido en fragmentos
(`partes: [{texto, coincide}]`) en vez de HTML con `<mark>`: resaltar es cosa de
la vista, y el frontend no tiene que confiar en marcado que llega del servidor.

### Rutas y navegación

El backend es el proxy de ArcGIS: la clave vive solo en el servidor y el
navegador nunca la ve. Todo el módulo va limitado a **30 peticiones por sesión
y hora**, contadas por la cabecera `x-sesion`.

| Método | Ruta | Notas |
|---|---|---|
| POST | `/api/rutas/calcular` | `{origen:{lat,lng}, destinoSitioId, modo}` · registra `INICIO_RUTA` |
| POST | `/api/rutas/recalcular` | Igual, para cuando el visitante se desvía |
| POST | `/api/rutas/recorrido/:id` | Multiparada, en el orden que fijó el recorrido |
| POST | `/api/rutas/optimizar` | Reordena las paradas del planificador |
| GET | `/api/rutas/matriz` | `sitioIds=3,7,11` · tiempos entre paradas |
| POST | `/api/rutas/llegada` | El frontend confirma: registra `LLEGADA_RUTA` |

Modos: `PIE`, `BICICLETA` y `VEHICULO`. La bicicleta se calcula sobre la red
peatonal a 15 km/h, que es lo más parecido a pedalear por ciudad sin mandar a
nadie por una autopista.

**Caché.** Cada respuesta se guarda 24 horas con la llave
`modo | origen redondeado a 3 decimales | destinos`. Tres decimales son unos
110 m: dos visitantes en la misma cuadra reciben la misma ruta y se paga una
sola consulta. Las entradas vencidas se barren a las 03:15.

**Degradación.** Si ArcGIS no responde —o no hay clave configurada— la
respuesta trae la distancia en línea recta con `rutaAproximada: true` y un
`aviso` en español, para que el mapa dibuje algo y lo advierta en vez de
quedarse en blanco. Ese respaldo **no se cachea**: guardarlo condenaría a esa
ruta a mostrar una línea recta durante 24 horas aunque el servicio vuelva a los
dos minutos.

La capa base del mapa es la cartografía municipal del IGAC y viaja en
`/api/mapa/sitios` dentro del bloque `cartografia`, junto al encuadre inicial.
Sale de la configuración: cambiar de capa es cambiar una clave desde el panel.

### Planificador de visita y «Mi recorrido»

| Método | Ruta | Notas |
|---|---|---|
| POST | `/api/planificador/generar` | Fecha, duración, compañía, intereses y preferencias |
| GET | `/api/planificador/:codigo` | El plan guardado |
| PATCH | `/api/planificador/:codigo` | Reordenar, quitar paradas o cambiar la hora |
| GET | `/api/planificador/:codigo/pdf` | El plan en una hoja, para llevarlo impreso |

**El código es la credencial.** El portal público no tiene cuentas, así que el
plan se guarda con un código de ocho caracteres de un alfabeto sin `O`, `0`,
`I` ni `1` —se dicta por teléfono y se copia a mano— con 32⁸ combinaciones.
Vive 90 días; una tarea diaria barre los caducados a las 03:30.

**Cómo se arma** (§6.4 del diseño, en `planificador.itinerario.js`, sin base de
datos de por medio para poder probarlo):

1. Se descartan los candidatos que no sirven: sin ubicación, sin acceso en
   silla si se pidió, o cerrados ese día a esa hora.
2. Se ordenan por cercanía con el mismo algoritmo de las rutas: fuerza bruta
   hasta seis paradas, vecino más cercano con 2-opt por encima.
3. Se recorta lo que no cabe en el tiempo disponible.
4. Con `incluirComida` se inserta el almuerzo entre 12:00 y 14:00 y el café
   entre 15:30 y 17:00, eligiendo el sitio más cercano a la parada anterior.
5. Se asignan horas sumando caminata real y estancia.
6. Se revisan los choques: si el sitio abre más tarde o ese día hay misa a las
   doce, la parada se mueve **y se explica por qué**.
7. Se estima el costo con la tarifa más barata de cada ficha y un precio de
   referencia por rango para las comidas.

Con `evitarCaminatasLargas` ninguna etapa pasa de 800 m. Lo que queda fuera
por esa regla se reintenta desde cada parada nueva —a trasmano desde una
puede quedar al lado de la siguiente— y lo que aun así no entra se dice en los
avisos, con el número de paradas descartadas.

Todo lo que el plan decide por su cuenta va en `avisos`, redactado en español:
un plan que cambia una hora sin decir por qué parece un error del sistema.

### Trámites ciudadanos

| Método | Ruta | Notas |
|---|---|---|
| POST | `/api/solicitudes` | Multipart; mínimo 3 fotos. Devuelve `TUR-AAAA-NNNN` |
| GET | `/api/solicitudes/:radicado/estado` | Consulta pública, sin sesión |
| POST | `/api/pqrs` | Hasta 5 adjuntos de 5 MB. Devuelve `PQRS-AAAA-NNNN` |
| GET | `/api/pqrs/:radicado/estado` | Consulta pública, sin sesión |

### Bandejas del panel

| Método | Ruta | Capacidad |
|---|---|---|
| GET | `/api/admin/solicitudes` | `solicitudes.ver` · filtros `estado` `categoriaId` `asignadoA` `sinAsignar` `porVencer` `q` |
| GET | `/api/admin/solicitudes/:id` | `solicitudes.ver` |
| PATCH | `/api/admin/solicitudes/:id/asignar` | `solicitudes.verificar` |
| PATCH | `/api/admin/solicitudes/:id/verificacion` | `solicitudes.verificar` |
| POST | `/api/admin/solicitudes/:id/visita` | `solicitudes.verificar` |
| POST | `/api/admin/solicitudes/:id/corregir` | `solicitudes.verificar` |
| POST | `/api/admin/solicitudes/asignar-lote` | `solicitudes.verificar` |
| POST | `/api/admin/solicitudes/:id/aprobar` | `solicitudes.aprobar` · crea el sitio en BORRADOR |
| POST | `/api/admin/solicitudes/:id/rechazar` | `solicitudes.aprobar` · exige motivo |
| GET | `/api/admin/pqrs` | `pqrs.ver` · filtros `estado` `tipo` `asignadoA` `sinAsignar` `porVencer` `q` |
| GET | `/api/admin/pqrs/plantillas` | `pqrs.ver` |
| GET | `/api/admin/pqrs/informe-mensual` | `pqrs.ver` · `mes` `anio` |
| GET | `/api/admin/pqrs/:id` | `pqrs.ver` |
| PATCH | `/api/admin/pqrs/:id/asignar` | `pqrs.responder` |
| POST | `/api/admin/pqrs/:id/responder` | `pqrs.responder` · envía correo y cierra |
| POST | `/api/admin/pqrs/:id/trasladar` | `pqrs.responder` |

### Plazos y radicados

Dos series independientes, con consecutivo propio que se reinicia cada año:
`TUR-AAAA-NNNN` para solicitudes y `PQRS-AAAA-NNNN` para PQRS. El número lo
asigna el servidor dentro de la misma transacción que crea la fila, con un
`SELECT … FOR UPDATE`: seis radicaciones simultáneas reciben seis consecutivos
distintos.

El plazo se calcula en días hábiles colombianos (Ley 51 de 1983 para los
festivos) y se deduce del tipo, nunca se escribe a mano:

| Trámite | Plazo |
|---|---|
| Solicitud de registro | 5 días hábiles |
| Petición de interés general | 15 días |
| Queja, reclamo o solicitud de información | 10 días |
| Consulta especializada | 30 días |

Se guarda como el **último minuto de ese día en hora de Colombia**: quien tiene
plazo hasta el 24 lo tiene hasta que el 24 termine. Un job diario a las 00:30
refresca `diasHabilesRestantes` para poder ordenar y filtrar en SQL, pero las
etiquetas del panel se recalculan en cada consulta: un plazo de ley no puede
depender de que un job haya corrido.

### Contenido del portal

| Método | Ruta | Consulta |
|---|---|---|
| GET | `/api/galeria` | `categoria` `tipo` `coleccionId` `pagina` |
| GET | `/api/galeria/kit-prensa` | Material de libre uso periodístico |
| GET | `/api/galeria/colecciones` | |
| POST | `/api/galeria/aportes` | Multipart; exige autorizar el tratamiento de datos |
| GET | `/api/conoce` | Historia, cifras, hitos, comunas y datos útiles |
| GET | `/api/pie-de-pagina` | Enlaces y textos legales |
| GET | `/api/portada` | Anuncios, presentación, cifras, pasos, aliados y testimonios |
| POST | `/api/boletin/suscribir` | `correo` y `sitioWeb` (campo trampa) |
| GET | `/api/boletin/baja/:token` | Redirige al portal con la baja hecha |
| GET | `/api/configuracion/publica` | Banderas, cartografía, datos institucionales y `totales` |

Sin filtro de fecha, `/api/eventos` devuelve el mes en curso y añade un bloque
`mes` con los días que tienen actividad: son las marcas del calendario.

`/api/portada` mezcla dos orígenes en una misma respuesta y lo declara: cada
cifra lleva `fuente: 'panel'` si la escribió un funcionario o `fuente: 'portal'`
si la contó la base en el momento. Los testimonios son reseñas aprobadas de
verdad, no texto de ejemplo.

`/api/configuracion/publica` añade `totales` con el inventario publicado:
`sitios`, `recorridos` y `eventosProximos`. La última cuenta desde hoy hacia
adelante —el menú anuncia lo que queda por venir, no lo ya celebrado—.

**Suscribirse al boletín siempre responde lo mismo**, exista o no el correo. Si
distinguiera, el formulario sería un oráculo para averiguar si una persona
concreta lee el boletín del municipio. La baja es de un clic desde el enlace del
correo: sin sesión y sin pantalla de confirmación, porque una pantalla de por
medio consigue que la gente marque el correo como spam en vez de darse de baja.

### Vocabulario servido

Ningún texto visible se escribe en el frontend, así que la API acompaña cada
valor de enum con su versión legible:

| Recurso | Campo crudo | Campo legible |
|---|---|---|
| Sitio | `servicios` (banderas) | `serviciosTexto` — `{clave, texto, icono}`, solo las activas |
| Recorrido | `tipo`, `dificultad` | `tipoTexto`, `dificultadTexto` |
| Evento | `categoria` | `categoriaTexto` |

`serviciosTexto` encabeza la lista con la duración sugerida cuando existe: es lo
primero que decide si el plan cabe en la tarde.

### Editores del panel

| Método | Ruta | Capacidad |
|---|---|---|
| GET · POST | `/api/admin/sitios` | `panel.ver` · `sitios.escribir` |
| GET · PATCH · DELETE | `/api/admin/sitios/:id` | `sitios.escribir` · borrar exige `sitios.publicar` |
| PATCH | `/api/admin/sitios/:id/estado` | `sitios.publicar` · bloquea por debajo del 60 % de calidad |
| GET | `/api/admin/sitios/:id/versiones` | `panel.ver` |
| POST | `/api/admin/sitios/:id/versiones/:v/restaurar` | `sitios.escribir` |
| GET | `/api/admin/sitios/:id/calidad` | `panel.ver` · porcentaje y lista de faltantes |
| POST | `/api/admin/sitios/:id/traducciones` | `sitios.traducir` |
| GET · POST | `/api/admin/eventos` | `eventos.escribir` |
| GET · PATCH · DELETE | `/api/admin/eventos/:id` | `eventos.escribir` · borrar exige `eventos.publicar` |
| PATCH | `/api/admin/eventos/:id/estado` | `eventos.publicar` · avisa a Movilidad si cierra vías |
| POST | `/api/admin/eventos/:id/programar` | `eventos.publicar` |
| GET | `/api/admin/eventos/:id/prepublicacion` | `panel.ver` · lista de verificación |
| GET · POST | `/api/admin/recorridos` | `recorridos.escribir` |
| GET · PATCH · DELETE | `/api/admin/recorridos/:id` | `recorridos.escribir` · borrar exige `recorridos.publicar` |
| PATCH | `/api/admin/recorridos/:id/paradas` | `recorridos.escribir` · reordenamiento por arrastre |
| GET | `/api/admin/recorridos/:id/calculo` | `panel.ver` · real contra declarado |
| PATCH | `/api/admin/recorridos/:id/estado` | `recorridos.publicar` |
| GET · POST · PATCH · DELETE | `/api/admin/categorias` | `categorias.escribir` |
| PATCH | `/api/admin/categorias/orden` | `categorias.escribir` |
| GET | `/api/admin/contenido/:pagina` | `panel.ver` · páginas `portada`, `conoce`, `pie` |
| PUT · DELETE | `/api/admin/contenido/:pagina/:bloque` | `contenido.escribir` |
| PATCH | `/api/admin/contenido/:pagina/orden` | `contenido.escribir` |
| GET · POST | `/api/admin/media` | `media.escribir` · subida múltiple, filtro `sinAlt` |
| GET | `/api/admin/media/almacenamiento` | `media.escribir` · usado, cuota y aviso |
| GET | `/api/admin/media/:id/usos` | `media.escribir` · dónde aparece el archivo |
| PATCH · DELETE | `/api/admin/media/:id` | `media.escribir` · borrar exige `media.eliminar` |
| GET · POST · PATCH · DELETE | `/api/admin/media/colecciones` | `media.escribir` |

### Moderación y administración

| Método | Ruta | Capacidad |
|---|---|---|
| GET | `/api/admin/resenas` | `resenas.moderar` · filtros `estado` `sitioId` `calificacion` |
| PATCH | `/api/admin/resenas/:id/moderar` | `resenas.moderar` · recalcula la calificación del sitio |
| POST | `/api/admin/resenas/moderar-lote` | `resenas.moderar` |
| GET | `/api/admin/aportes` | `resenas.moderar` |
| POST | `/api/admin/aportes/:id/aprobar` | `resenas.moderar` · publica las fotos en la galería |
| POST | `/api/admin/aportes/:id/rechazar` | `resenas.moderar` |
| GET · POST | `/api/admin/usuarios` | `usuarios.gestionar` · el alta invita por correo |
| PATCH | `/api/admin/usuarios/:id` | `usuarios.gestionar` · cambiar el rol cierra sus sesiones |
| PATCH | `/api/admin/usuarios/:id/activo` | `usuarios.gestionar` |
| POST | `/api/admin/usuarios/:id/reinvitar` | `usuarios.gestionar` |
| GET · POST · PATCH · DELETE | `/api/admin/plantillas` | `pqrs.ver` · escribir exige `pqrs.responder` |
| GET · PATCH | `/api/admin/configuracion` | `configuracion.gestionar` |
| GET | `/api/admin/auditoria` | `auditoria.ver` · filtros `usuario` `entidad` `accion` `desde` `hasta` |
| GET | `/api/admin/resumen` | `panel.ver` · tarjetas, tareas de hoy y actividad reciente |
| GET | `/api/admin/carga` | `panel.ver` · reparto del trabajo abierto |

### Estadísticas, informes y exportaciones

| Método | Ruta | Capacidad |
|---|---|---|
| GET | `/api/admin/estadisticas` | `estadisticas.ver` · `periodo=7d\|30d\|60d\|12m` |
| GET | `/api/admin/estadisticas/comparativo` | `estadisticas.ver` · este año contra el anterior |
| GET | `/api/admin/estadisticas/sin-resultado` | `estadisticas.ver` · lo que se buscó y no existe |
| GET | `/api/admin/informes` | `informes.generar` · catálogo de informes y formatos |
| POST | `/api/admin/informes` | `informes.generar` · devuelve el archivo |
| GET | `/api/admin/exportar/sitios` | `informes.generar` · CSV del inventario |

**Nada identifica a nadie.** Todo sale agregado. La sesión es un identificador
anónimo que genera el navegador y aquí solo sirve para contar visitantes
distintos frente a clics.

**Toda cifra viene con su comparación** contra la ventana anterior del mismo
largo. Y se distingue «no había nada antes» de «no cambió»: pasar de 0 a 300
no es un aumento infinito, es contenido nuevo, y así se dice.

**Las series se agrupan en días de Bogotá**, no en días UTC, y se rellenan los
días sin actividad: un hueco en la serie no es lo mismo que un cero.

**Los informes se declaran una sola vez** en `informes.definiciones.js` —título,
columnas y cómo sale cada fila— y los tres formatos leen de ahí, así que una
columna nueva aparece en los tres a la vez:

| Informe | Rango | Qué trae |
|---|---|---|
| `inventario` | No | Fichas con estado, calidad, contacto y coordenadas |
| `eventos` | Sí | Agenda con estado, aforo y cierres de vía |
| `solicitudes` | Sí | Radicados, plazos y cumplimiento |
| `pqrs` | Sí | Radicados, plazos de ley y días hábiles de respuesta |
| `resenas` | Sí | Opiniones recibidas y su moderación |

- **XLSX**: dos hojas —«Resumen» y «Datos»— con filtro y fila congelada, para
  que el archivo se abra listo para trabajar y no listo para formatear.
- **PDF**: apaisado, con el resumen arriba y la cabecera de la tabla repetida
  en cada página. Si sobran columnas se recortan las últimas y el documento lo
  dice, en vez de encogerlas hasta que no se lean.
- **CSV**: con BOM de UTF-8 y separador `;`. Sin el BOM, Excel en Windows abre
  «Itagüí» como «ItagÃ¼Ã­» y quien recibe el archivo dirá que el portal exporta
  mal.

Generar un informe queda en la auditoría: uno de PQRS lleva nombres y correos
de ciudadanos, y tiene que constar quién lo sacó.

### Reglas del panel

- **Publicar es una capacidad aparte de editar.** Guardar una ficha exige
  `sitios.escribir`; sacarla al portal, `sitios.publicar`. Por eso el cambio de
  estado tiene su propio endpoint.
- **Nada incompleto sale al portal.** Una ficha por debajo del 60 % de calidad
  no se publica y la respuesta dice qué falta; un evento sin fecha, hora, lugar
  o portada tampoco.
- **Cada guardado de ficha crea una versión.** Restaurar no borra historial:
  guarda el contenido antiguo como una versión nueva. El estado de publicación
  no se restaura, para que recuperar un texto viejo no despublique la ficha.
- **Lo publicado se archiva, no se borra.** Fichas y recorridos publicados se
  archivan; los eventos se cancelan, para que quien ya tenía el plan se entere.
- **Un cierre de vías avisa a Movilidad.** Al publicar el evento sale el correo
  y queda anotado con su fecha. Si el correo falla, el evento se publica igual
  y la respuesta lo dice.
- **Nadie crea contraseñas ajenas.** Las cuentas nacen sin contraseña, con una
  invitación de siete días. Nunca circula una clave temporal.
- **Siempre queda un administrador.** No se puede desactivar ni degradar al
  último ADMIN activo, ni desactivarse uno mismo.
- **No se borra lo que está en uso.** Un archivo con usos, una categoría con
  fichas o una colección con archivos se rechazan explicando dónde aparecen.
- **El resumen se adapta al rol.** Cada tarjeta y cada tarea se filtran por
  capacidades: mostrar cifras sobre las que no se puede actuar es ruido.

El resto de la API se monta en los bloques siguientes; el inventario completo
de rutas está en `BACKEND_TURISMO_ITAGUI.md`.

## SEO

Cada ficha viaja con su bloque `seo` ya resuelto: título con la marca,
descripción recortada sin partir palabras, URL canónica absoluta, Open Graph,
tarjeta de Twitter, `hreflang` —solo declara la versión en inglés si existe de
verdad— y JSON-LD (`TouristAttraction`, `Event`, `TouristTrip` y las migas como
`BreadcrumbList`). El frontend pinta lo que recibe; cambiar un horario en el
panel cambia también lo que ve Google.

### Sitemap y robots

Cuelgan de la raíz, fuera de `/api`, porque los rastreadores piden rutas fijas.
Van también fuera del middleware de mantenimiento: un portal caído unas horas no
debería desaparecer del índice.

| Ruta | Qué devuelve |
|---|---|
| `GET /robots.txt` | `text/plain` |
| `GET /sitemap.xml` | Índice de mapas |
| `GET /sitemap-:seccion.xml` | `paginas`, `sitios`, `eventos`, `recorridos`, `categorias` |

El XML se escribe a mano —cinco etiquetas no justifican una dependencia—, se
cachea cinco minutos en memoria y se invalida al publicar, despublicar o
archivar un sitio, un evento o un recorrido, y al guardar un bloque de contenido
editorial (de ahí sale el `lastmod` de las páginas estáticas). Cada `urlset`
declara hasta 50 000 URL, el tope del protocolo.

Un `<xhtml:link hreflang>` solo aparece si existe de verdad una traducción
publicada: anunciar una versión en inglés que devuelve español es una penalización,
no una mejora. Los eventos pasados siguen en el mapa con `changefreq: yearly` y
prioridad 0.3 —la página existe y se sigue buscando—, y un evento cancelado
también, porque quien lo tenía en el calendario necesita encontrarlo.

`robots.txt` cierra el sitio entero (`Disallow: /`) fuera de producción o en modo
mantenimiento. En producción abre el portal y veta `/admin`, `/api/admin`,
`/mi-recorrido`, `/confirmacion`, `/boletin`, `/componentes`, `/pantallas` y
`/carga`: son páginas personales, de un solo uso o del sistema de diseño.

## Seguridad

- bcrypt con 12 rondas; el hash nunca sale del repository.
- Acceso de 15 minutos en `Authorization: Bearer`; refresco en cookie httpOnly,
  guardado como hash y revocable desde el servidor.
- Rotación del refresco en cada uso. Reutilizar uno ya gastado revoca todas las
  sesiones de esa cuenta.
- Login limitado a 5 intentos fallidos por IP cada 15 minutos.
- Helmet, CORS restringido a `ORIGEN_FRONTEND` y compresión.
- Toda escritura del panel queda en la bitacora de auditoría.
- En producción no sale ninguna traza en las respuestas.

## Pruebas

`npm test` cubre la lógica que no perdona errores: el calendario de festivos
colombianos y los plazos de ley, el cálculo de «abierto ahora», la matriz de
permisos, las distancias geográficas, el archivo `.ics` de la agenda, los
metadatos de SEO, el orden de los resultados del buscador, los plazos y
radicados de los trámites, las reglas de calidad de la ficha y la lista de
verificación previa a publicar un evento, la redacción del panel —el resumen
del cambio en el historial, los marcadores de las plantillas de respuesta y las
frases de la auditoría—, el proxy de rutas —la llave de caché, el orden de las
paradas y la estimación en línea recta de cada modo—, el planificador —los
filtros de candidatos, los ajustes por horario y por evento, las paradas de
comida, el código del plan y la lectura de las fechas de formulario— y los
informes: el escapado del CSV, el rango de fechas, el nombre del archivo y el
cálculo de las variaciones. Añade el `sitemap.xml` —el escapado del XML, el tope
de 50 000 URL, las rutas que nunca deben ofrecerse y las que nunca deben vedarse
a la vez— y el editor de contenido con el boletín: las páginas editables, la
forma de un bloque, la normalización del correo y la longitud del token de baja.

## Frontend

El portal vive en `../frontend` (React 18 + Vite, CSS propio, sin librerías de
componentes) y consume esta API sin excepción: no queda ningún texto, foto,
cifra ni enlace escrito en el código de las vistas públicas.

Piezas que hacen esa promesa posible:

- **`compartido/datos/api.js`** — único punto donde se sabe dónde vive la API.
  El mensaje de error lo escribe el servidor, en español y listo para pintar.
  Guarda el token de acceso del panel en memoria (nunca en `localStorage`) y
  reintenta una vez tras refrescar cuando un 401 es sólo un token vencido.
- **`useConsulta`** — lecturas con esqueleto, cancelación por `AbortController`
  y 300 ms de visibilidad mínima para que el esqueleto no parpadee.
- **`useAccion`** — escrituras con candado contra el doble envío y `detalles`
  por campo para marcar los inputs con lo que respondió zod.
- **`useSeo`** — vuelca el bloque `seo` de la API en el `<head>`: título,
  canónica, `hreflang`, Open Graph, Twitter y JSON-LD, todo etiquetado
  `data-seo` y retirado al desmontar.

Los filtros de las vistas viajan en la URL (`/sitios?categoria=parques&q=ditaires`),
de modo que un resultado se comparte por enlace y «atrás» devuelve la misma
búsqueda.
