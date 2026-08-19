-- CreateTable
CREATE TABLE `categorias` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `slug` VARCHAR(80) NOT NULL,
    `nombre` VARCHAR(120) NOT NULL,
    `descripcion` TEXT NULL,
    `icono` VARCHAR(60) NULL,
    `color` VARCHAR(20) NULL,
    `orden` INTEGER NOT NULL DEFAULT 0,
    `activa` BOOLEAN NOT NULL DEFAULT true,
    `tipo` VARCHAR(20) NOT NULL DEFAULT 'SITIO',
    `fechaCreacion` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `fechaActualizacion` DATETIME(3) NOT NULL,

    UNIQUE INDEX `categorias_slug_key`(`slug`),
    INDEX `categorias_activa_orden_idx`(`activa`, `orden`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `sitios` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `slug` VARCHAR(160) NOT NULL,
    `nombre` VARCHAR(200) NOT NULL,
    `entradilla` VARCHAR(180) NOT NULL,
    `descripcionLarga` LONGTEXT NULL,
    `categoriaId` INTEGER NOT NULL,
    `comuna` VARCHAR(120) NULL,
    `direccion` VARCHAR(255) NULL,
    `latitud` DECIMAL(10, 7) NULL,
    `longitud` DECIMAL(10, 7) NULL,
    `duracionSugerida` SMALLINT NULL,
    `telefono` VARCHAR(40) NULL,
    `correo` VARCHAR(160) NULL,
    `sitioWeb` VARCHAR(255) NULL,
    `redes` JSON NULL,
    `horarios` JSON NULL,
    `tarifas` JSON NULL,
    `entradaLibre` BOOLEAN NOT NULL DEFAULT false,
    `servicios` JSON NULL,
    `atributos` JSON NULL,
    `imagenPortadaId` INTEGER NULL,
    `destacado` BOOLEAN NOT NULL DEFAULT false,
    `estado` ENUM('BORRADOR', 'EN_REVISION', 'PUBLICADO', 'ARCHIVADO') NOT NULL DEFAULT 'BORRADOR',
    `visibleDesde` DATETIME(3) NULL,
    `version` INTEGER NOT NULL DEFAULT 1,
    `autorId` INTEGER NULL,
    `calificacionPromedio` DECIMAL(3, 2) NOT NULL DEFAULT 0,
    `totalResenas` INTEGER NOT NULL DEFAULT 0,
    `totalVisitas` INTEGER NOT NULL DEFAULT 0,
    `seoTitulo` VARCHAR(70) NULL,
    `seoDescripcion` VARCHAR(180) NULL,
    `fechaCreacion` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `fechaActualizacion` DATETIME(3) NOT NULL,

    UNIQUE INDEX `sitios_slug_key`(`slug`),
    INDEX `sitios_estado_destacado_idx`(`estado`, `destacado`),
    INDEX `sitios_categoriaId_estado_idx`(`categoriaId`, `estado`),
    INDEX `sitios_comuna_idx`(`comuna`),
    FULLTEXT INDEX `sitios_nombre_entradilla_idx`(`nombre`, `entradilla`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `sitios_media` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `sitioId` INTEGER NOT NULL,
    `mediaId` INTEGER NOT NULL,
    `orden` INTEGER NOT NULL DEFAULT 0,

    INDEX `sitios_media_sitioId_orden_idx`(`sitioId`, `orden`),
    UNIQUE INDEX `sitios_media_sitioId_mediaId_key`(`sitioId`, `mediaId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `sitios_versiones` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `sitioId` INTEGER NOT NULL,
    `version` INTEGER NOT NULL,
    `contenido` JSON NOT NULL,
    `autorId` INTEGER NULL,
    `resumenCambio` VARCHAR(255) NULL,
    `fechaCreacion` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `sitios_versiones_sitioId_version_idx`(`sitioId`, `version`),
    UNIQUE INDEX `sitios_versiones_sitioId_version_key`(`sitioId`, `version`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `sitios_traducciones` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `sitioId` INTEGER NOT NULL,
    `idioma` ENUM('ES', 'EN') NOT NULL,
    `nombre` VARCHAR(200) NOT NULL,
    `entradilla` VARCHAR(180) NOT NULL,
    `descripcionLarga` LONGTEXT NULL,
    `estado` ENUM('BORRADOR', 'EN_REVISION', 'PUBLICADO', 'ARCHIVADO') NOT NULL DEFAULT 'BORRADOR',
    `fechaCreacion` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `fechaActualizacion` DATETIME(3) NOT NULL,

    UNIQUE INDEX `sitios_traducciones_sitioId_idioma_key`(`sitioId`, `idioma`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `eventos` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `slug` VARCHAR(160) NOT NULL,
    `titulo` VARCHAR(200) NOT NULL,
    `descripcion` LONGTEXT NULL,
    `imagenPortadaId` INTEGER NULL,
    `fecha` DATETIME(3) NOT NULL,
    `horaInicio` VARCHAR(5) NULL,
    `duracionMinutos` SMALLINT NULL,
    `todoElDia` BOOLEAN NOT NULL DEFAULT false,
    `sitioId` INTEGER NULL,
    `lugarTexto` VARCHAR(200) NULL,
    `direccionTexto` VARCHAR(255) NULL,
    `categoriaEvento` ENUM('MUSICA', 'DEPORTE', 'INFANTIL', 'FERIA', 'CULTURAL', 'CIUDADANO') NOT NULL,
    `entradaLibre` BOOLEAN NOT NULL DEFAULT true,
    `costo` DECIMAL(12, 2) NULL,
    `aforo` INTEGER NULL,
    `requiereInscripcion` BOOLEAN NOT NULL DEFAULT false,
    `urlInscripcion` VARCHAR(255) NULL,
    `publico` VARCHAR(160) NULL,
    `organizador` VARCHAR(160) NULL,
    `programacion` JSON NULL,
    `destacadoEnPortada` BOOLEAN NOT NULL DEFAULT false,
    `enviarAlBoletin` BOOLEAN NOT NULL DEFAULT false,
    `cierreDeVias` JSON NULL,
    `estado` ENUM('BORRADOR', 'PROGRAMADO', 'PUBLICADO', 'CANCELADO') NOT NULL DEFAULT 'BORRADOR',
    `publicarEl` DATETIME(3) NULL,
    `seoTitulo` VARCHAR(70) NULL,
    `seoDescripcion` VARCHAR(180) NULL,
    `fechaCreacion` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `fechaActualizacion` DATETIME(3) NOT NULL,

    UNIQUE INDEX `eventos_slug_key`(`slug`),
    INDEX `eventos_estado_fecha_idx`(`estado`, `fecha`),
    INDEX `eventos_categoriaEvento_fecha_idx`(`categoriaEvento`, `fecha`),
    INDEX `eventos_destacadoEnPortada_fecha_idx`(`destacadoEnPortada`, `fecha`),
    FULLTEXT INDEX `eventos_titulo_idx`(`titulo`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `recorridos` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `slug` VARCHAR(160) NOT NULL,
    `nombre` VARCHAR(200) NOT NULL,
    `descripcion` LONGTEXT NULL,
    `imagenPortadaId` INTEGER NULL,
    `tipo` ENUM('CULTURAL', 'GASTRONOMICO', 'NATURAL', 'CON_NINOS', 'DEPORTIVO', 'CORTO', 'ACCESIBLE') NOT NULL,
    `dificultad` ENUM('BAJA', 'MEDIA', 'ALTA') NOT NULL DEFAULT 'BAJA',
    `duracionDeclaradaMinutos` INTEGER NULL,
    `distanciaCalculadaMetros` INTEGER NULL,
    `duracionCaminataMinutos` INTEGER NULL,
    `tiempoEnSitiosMinutos` INTEGER NULL,
    `duracionCalculadaMinutos` INTEGER NULL,
    `ofreceGuia` BOOLEAN NOT NULL DEFAULT false,
    `guiaDias` VARCHAR(120) NULL,
    `guiaHora` VARCHAR(5) NULL,
    `guiaCupoMaximo` SMALLINT NULL,
    `estado` ENUM('BORRADOR', 'EN_REVISION', 'PUBLICADO', 'ARCHIVADO') NOT NULL DEFAULT 'BORRADOR',
    `destacado` BOOLEAN NOT NULL DEFAULT false,
    `seoTitulo` VARCHAR(70) NULL,
    `seoDescripcion` VARCHAR(180) NULL,
    `fechaCreacion` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `fechaActualizacion` DATETIME(3) NOT NULL,

    UNIQUE INDEX `recorridos_slug_key`(`slug`),
    INDEX `recorridos_estado_destacado_idx`(`estado`, `destacado`),
    INDEX `recorridos_tipo_estado_idx`(`tipo`, `estado`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `recorridos_paradas` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `recorridoId` INTEGER NOT NULL,
    `sitioId` INTEGER NOT NULL,
    `orden` INTEGER NOT NULL,
    `tiempoEstanciaMinutos` INTEGER NOT NULL DEFAULT 30,
    `notas` TEXT NULL,

    INDEX `recorridos_paradas_recorridoId_orden_idx`(`recorridoId`, `orden`),
    UNIQUE INDEX `recorridos_paradas_recorridoId_orden_key`(`recorridoId`, `orden`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `mis_recorridos` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `codigo` VARCHAR(12) NOT NULL,
    `fechaVisita` DATETIME(3) NULL,
    `duracionDisponibleMinutos` INTEGER NULL,
    `compania` ENUM('SOLO', 'PAREJA', 'FAMILIA', 'GRUPO') NULL,
    `intereses` JSON NULL,
    `preferencias` JSON NULL,
    `paradas` JSON NOT NULL,
    `totalMinutos` INTEGER NULL,
    `distanciaMetros` INTEGER NULL,
    `costoEstimado` DECIMAL(12, 2) NULL,
    `avisos` JSON NULL,
    `fechaCreacion` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `fechaExpiracion` DATETIME(3) NULL,

    UNIQUE INDEX `mis_recorridos_codigo_key`(`codigo`),
    INDEX `mis_recorridos_fechaExpiracion_idx`(`fechaExpiracion`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `solicitudes_registro` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `radicado` VARCHAR(20) NOT NULL,
    `nombreSitio` VARCHAR(200) NOT NULL,
    `categoriaId` INTEGER NOT NULL,
    `entradilla` VARCHAR(600) NOT NULL,
    `direccion` VARCHAR(255) NOT NULL,
    `comuna` VARCHAR(120) NULL,
    `telefono` VARCHAR(40) NOT NULL,
    `correo` VARCHAR(160) NOT NULL,
    `horarioTexto` VARCHAR(255) NULL,
    `sitioWebORed` VARCHAR(255) NULL,
    `solicitanteNombre` VARCHAR(160) NOT NULL,
    `solicitanteRol` VARCHAR(120) NULL,
    `solicitanteDocumento` VARCHAR(40) NULL,
    `rnt` VARCHAR(40) NULL,
    `camaraComercioMediaId` INTEGER NULL,
    `autorizacionImagenesMediaId` INTEGER NULL,
    `estado` ENUM('BORRADOR', 'NUEVA', 'EN_VERIFICACION', 'APROBADA', 'RECHAZADA', 'CORRECCION_SOLICITADA') NOT NULL DEFAULT 'NUEVA',
    `asignadoAId` INTEGER NULL,
    `fechaVisitaAgendada` DATETIME(3) NULL,
    `listaVerificacion` JSON NULL,
    `notaVerificacion` TEXT NULL,
    `motivoRechazo` TEXT NULL,
    `sitioCreadoId` INTEGER NULL,
    `aceptaTratamientoDatos` BOOLEAN NOT NULL DEFAULT false,
    `fechaTratamientoDatos` DATETIME(3) NULL,
    `fechaRadicacion` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `fechaLimite` DATETIME(3) NULL,
    `fechaResolucion` DATETIME(3) NULL,
    `fechaActualizacion` DATETIME(3) NOT NULL,

    UNIQUE INDEX `solicitudes_registro_radicado_key`(`radicado`),
    INDEX `solicitudes_registro_estado_fechaLimite_idx`(`estado`, `fechaLimite`),
    INDEX `solicitudes_registro_asignadoAId_estado_idx`(`asignadoAId`, `estado`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `solicitudes_media` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `solicitudId` INTEGER NOT NULL,
    `mediaId` INTEGER NOT NULL,
    `orden` INTEGER NOT NULL DEFAULT 0,

    UNIQUE INDEX `solicitudes_media_solicitudId_mediaId_key`(`solicitudId`, `mediaId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `pqrs` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `radicado` VARCHAR(20) NOT NULL,
    `tipo` ENUM('PETICION', 'QUEJA', 'RECLAMO', 'SUGERENCIA', 'FELICITACION') NOT NULL,
    `subtipo` ENUM('INTERES_GENERAL', 'SOLICITUD_INFORMACION', 'CONSULTA_ESPECIALIZADA') NULL,
    `nombreCompleto` VARCHAR(160) NOT NULL,
    `documento` VARCHAR(40) NULL,
    `correo` VARCHAR(160) NOT NULL,
    `telefono` VARCHAR(40) NULL,
    `asunto` VARCHAR(200) NOT NULL,
    `descripcion` TEXT NOT NULL,
    `sitioRelacionadoId` INTEGER NULL,
    `estado` ENUM('RECIBIDA', 'ASIGNADA', 'RESPONDIDA', 'TRASLADADA', 'CERRADA') NOT NULL DEFAULT 'RECIBIDA',
    `asignadoAId` INTEGER NULL,
    `respuesta` TEXT NULL,
    `respondidoPorId` INTEGER NULL,
    `fechaRespuesta` DATETIME(3) NULL,
    `dependenciaTraslado` VARCHAR(160) NULL,
    `aceptaTratamientoDatos` BOOLEAN NOT NULL DEFAULT false,
    `fechaTratamientoDatos` DATETIME(3) NULL,
    `fechaRadicacion` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `fechaLimite` DATETIME(3) NULL,
    `diasHabilesRestantes` INTEGER NULL,
    `fechaActualizacion` DATETIME(3) NOT NULL,

    UNIQUE INDEX `pqrs_radicado_key`(`radicado`),
    INDEX `pqrs_estado_fechaLimite_idx`(`estado`, `fechaLimite`),
    INDEX `pqrs_asignadoAId_estado_idx`(`asignadoAId`, `estado`),
    INDEX `pqrs_tipo_fechaRadicacion_idx`(`tipo`, `fechaRadicacion`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `pqrs_media` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `pqrsId` INTEGER NOT NULL,
    `mediaId` INTEGER NOT NULL,

    UNIQUE INDEX `pqrs_media_pqrsId_mediaId_key`(`pqrsId`, `mediaId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `plantillas_respuesta` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nombre` VARCHAR(160) NOT NULL,
    `cuerpo` TEXT NOT NULL,
    `tipoAplicable` ENUM('PETICION', 'QUEJA', 'RECLAMO', 'SUGERENCIA', 'FELICITACION') NULL,
    `activa` BOOLEAN NOT NULL DEFAULT true,
    `fechaCreacion` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `fechaActualizacion` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `usuarios` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nombreCompleto` VARCHAR(160) NOT NULL,
    `correo` VARCHAR(160) NOT NULL,
    `hashContrasena` VARCHAR(120) NULL,
    `rol` ENUM('ADMIN', 'EDITOR', 'VERIFICADOR', 'CONSULTA') NOT NULL DEFAULT 'CONSULTA',
    `dependencia` VARCHAR(120) NULL,
    `activo` BOOLEAN NOT NULL DEFAULT true,
    `ultimoAcceso` DATETIME(3) NULL,
    `invitacionToken` VARCHAR(120) NULL,
    `invitacionExpira` DATETIME(3) NULL,
    `recuperacionToken` VARCHAR(120) NULL,
    `recuperacionExpira` DATETIME(3) NULL,
    `creadoPorId` INTEGER NULL,
    `fechaCreacion` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `fechaActualizacion` DATETIME(3) NOT NULL,

    UNIQUE INDEX `usuarios_correo_key`(`correo`),
    UNIQUE INDEX `usuarios_invitacionToken_key`(`invitacionToken`),
    UNIQUE INDEX `usuarios_recuperacionToken_key`(`recuperacionToken`),
    INDEX `usuarios_rol_activo_idx`(`rol`, `activo`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `sesiones_refresco` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `usuarioId` INTEGER NOT NULL,
    `hashToken` VARCHAR(120) NOT NULL,
    `expira` DATETIME(3) NOT NULL,
    `revocada` BOOLEAN NOT NULL DEFAULT false,
    `fechaCreacion` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `sesiones_refresco_hashToken_key`(`hashToken`),
    INDEX `sesiones_refresco_usuarioId_revocada_idx`(`usuarioId`, `revocada`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `colecciones` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nombre` VARCHAR(160) NOT NULL,
    `descripcion` TEXT NULL,
    `portadaMediaId` INTEGER NULL,
    `fechaCreacion` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `fechaActualizacion` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `media` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `url` VARCHAR(500) NOT NULL,
    `urlMiniatura` VARCHAR(500) NULL,
    `nombreArchivo` VARCHAR(255) NOT NULL,
    `mimeType` VARCHAR(120) NOT NULL,
    `tamanoBytes` INTEGER NOT NULL,
    `ancho` INTEGER NULL,
    `alto` INTEGER NULL,
    `tipo` ENUM('FOTOGRAFIA', 'VIDEO', 'DOCUMENTO') NOT NULL DEFAULT 'FOTOGRAFIA',
    `textoAlternativo` VARCHAR(255) NULL,
    `coleccionId` INTEGER NULL,
    `categoriaGaleria` VARCHAR(80) NULL,
    `credito` VARCHAR(160) NULL,
    `anio` SMALLINT NULL,
    `esKitPrensa` BOOLEAN NOT NULL DEFAULT false,
    `subidoPorId` INTEGER NULL,
    `fechaCreacion` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `fechaActualizacion` DATETIME(3) NOT NULL,

    INDEX `media_tipo_fechaCreacion_idx`(`tipo`, `fechaCreacion`),
    INDEX `media_categoriaGaleria_idx`(`categoriaGaleria`),
    INDEX `media_esKitPrensa_idx`(`esKitPrensa`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `aportes_fotograficos` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nombreAutor` VARCHAR(160) NOT NULL,
    `correoAutor` VARCHAR(160) NOT NULL,
    `mensaje` TEXT NULL,
    `estado` ENUM('PENDIENTE', 'APROBADO', 'RECHAZADO') NOT NULL DEFAULT 'PENDIENTE',
    `aceptaTratamientoDatos` BOOLEAN NOT NULL DEFAULT false,
    `fechaTratamientoDatos` DATETIME(3) NULL,
    `fechaCreacion` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `aportes_fotograficos_estado_idx`(`estado`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `aportes_media` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `aporteId` INTEGER NOT NULL,
    `mediaId` INTEGER NOT NULL,

    UNIQUE INDEX `aportes_media_aporteId_mediaId_key`(`aporteId`, `mediaId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `resenas` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `sitioId` INTEGER NOT NULL,
    `calificacion` TINYINT NOT NULL,
    `comentario` TEXT NULL,
    `nombreVisitante` VARCHAR(120) NOT NULL,
    `correoVisitante` VARCHAR(160) NULL,
    `estado` ENUM('PENDIENTE', 'APROBADA', 'RECHAZADA') NOT NULL DEFAULT 'PENDIENTE',
    `moderadaPorId` INTEGER NULL,
    `fechaCreacion` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `resenas_sitioId_estado_idx`(`sitioId`, `estado`),
    INDEX `resenas_estado_fechaCreacion_idx`(`estado`, `fechaCreacion`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `suscriptores_boletin` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `correo` VARCHAR(160) NOT NULL,
    `activo` BOOLEAN NOT NULL DEFAULT true,
    `tokenBaja` VARCHAR(80) NOT NULL,
    `fechaSuscripcion` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `fechaBaja` DATETIME(3) NULL,

    UNIQUE INDEX `suscriptores_boletin_correo_key`(`correo`),
    UNIQUE INDEX `suscriptores_boletin_tokenBaja_key`(`tokenBaja`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `contenido_paginas` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `pagina` VARCHAR(60) NOT NULL,
    `bloque` VARCHAR(60) NOT NULL,
    `idioma` ENUM('ES', 'EN') NOT NULL DEFAULT 'ES',
    `orden` INTEGER NOT NULL DEFAULT 0,
    `datos` JSON NOT NULL,
    `fechaActualizacion` DATETIME(3) NOT NULL,

    INDEX `contenido_paginas_pagina_orden_idx`(`pagina`, `orden`),
    UNIQUE INDEX `contenido_paginas_pagina_bloque_idioma_key`(`pagina`, `bloque`, `idioma`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `configuracion` (
    `clave` VARCHAR(80) NOT NULL,
    `valor` JSON NOT NULL,
    `tipo` VARCHAR(20) NOT NULL,
    `descripcion` VARCHAR(255) NULL,
    `publica` BOOLEAN NOT NULL DEFAULT false,
    `fechaActualizacion` DATETIME(3) NOT NULL,

    PRIMARY KEY (`clave`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `registros_auditoria` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `usuarioId` INTEGER NULL,
    `accion` VARCHAR(60) NOT NULL,
    `entidad` VARCHAR(60) NOT NULL,
    `entidadId` VARCHAR(60) NULL,
    `cambios` JSON NULL,
    `ip` VARCHAR(60) NULL,
    `fecha` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `registros_auditoria_usuarioId_fecha_idx`(`usuarioId`, `fecha`),
    INDEX `registros_auditoria_entidad_entidadId_idx`(`entidad`, `entidadId`),
    INDEX `registros_auditoria_fecha_idx`(`fecha`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `eventos_analitica` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `tipo` ENUM('VISTA_SITIO', 'VISTA_EVENTO', 'VISTA_RECORRIDO', 'BUSQUEDA', 'BUSQUEDA_SIN_RESULTADO', 'INICIO_RUTA', 'LLEGADA_RUTA', 'RECORRIDO_CREADO', 'DESCARGA_MEDIA') NOT NULL,
    `entidadId` INTEGER NULL,
    `termino` VARCHAR(160) NULL,
    `sesionId` VARCHAR(60) NULL,
    `dispositivo` ENUM('MOVIL', 'ESCRITORIO', 'TABLETA') NULL,
    `procedencia` VARCHAR(120) NULL,
    `duracionSegundos` INTEGER NULL,
    `fecha` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `eventos_analitica_tipo_fecha_idx`(`tipo`, `fecha`),
    INDEX `eventos_analitica_entidadId_tipo_idx`(`entidadId`, `tipo`),
    INDEX `eventos_analitica_termino_idx`(`termino`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cache_rutas` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `llave` VARCHAR(160) NOT NULL,
    `modo` ENUM('PIE', 'BICICLETA', 'VEHICULO') NOT NULL,
    `respuesta` JSON NOT NULL,
    `expira` DATETIME(3) NOT NULL,
    `fechaCreacion` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `cache_rutas_llave_key`(`llave`),
    INDEX `cache_rutas_expira_idx`(`expira`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `sitios` ADD CONSTRAINT `sitios_categoriaId_fkey` FOREIGN KEY (`categoriaId`) REFERENCES `categorias`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sitios` ADD CONSTRAINT `sitios_imagenPortadaId_fkey` FOREIGN KEY (`imagenPortadaId`) REFERENCES `media`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sitios` ADD CONSTRAINT `sitios_autorId_fkey` FOREIGN KEY (`autorId`) REFERENCES `usuarios`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sitios_media` ADD CONSTRAINT `sitios_media_sitioId_fkey` FOREIGN KEY (`sitioId`) REFERENCES `sitios`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sitios_media` ADD CONSTRAINT `sitios_media_mediaId_fkey` FOREIGN KEY (`mediaId`) REFERENCES `media`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sitios_versiones` ADD CONSTRAINT `sitios_versiones_sitioId_fkey` FOREIGN KEY (`sitioId`) REFERENCES `sitios`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sitios_versiones` ADD CONSTRAINT `sitios_versiones_autorId_fkey` FOREIGN KEY (`autorId`) REFERENCES `usuarios`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sitios_traducciones` ADD CONSTRAINT `sitios_traducciones_sitioId_fkey` FOREIGN KEY (`sitioId`) REFERENCES `sitios`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `eventos` ADD CONSTRAINT `eventos_imagenPortadaId_fkey` FOREIGN KEY (`imagenPortadaId`) REFERENCES `media`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `eventos` ADD CONSTRAINT `eventos_sitioId_fkey` FOREIGN KEY (`sitioId`) REFERENCES `sitios`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `recorridos` ADD CONSTRAINT `recorridos_imagenPortadaId_fkey` FOREIGN KEY (`imagenPortadaId`) REFERENCES `media`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `recorridos_paradas` ADD CONSTRAINT `recorridos_paradas_recorridoId_fkey` FOREIGN KEY (`recorridoId`) REFERENCES `recorridos`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `recorridos_paradas` ADD CONSTRAINT `recorridos_paradas_sitioId_fkey` FOREIGN KEY (`sitioId`) REFERENCES `sitios`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `solicitudes_registro` ADD CONSTRAINT `solicitudes_registro_categoriaId_fkey` FOREIGN KEY (`categoriaId`) REFERENCES `categorias`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `solicitudes_registro` ADD CONSTRAINT `solicitudes_registro_camaraComercioMediaId_fkey` FOREIGN KEY (`camaraComercioMediaId`) REFERENCES `media`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `solicitudes_registro` ADD CONSTRAINT `solicitudes_registro_autorizacionImagenesMediaId_fkey` FOREIGN KEY (`autorizacionImagenesMediaId`) REFERENCES `media`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `solicitudes_registro` ADD CONSTRAINT `solicitudes_registro_asignadoAId_fkey` FOREIGN KEY (`asignadoAId`) REFERENCES `usuarios`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `solicitudes_registro` ADD CONSTRAINT `solicitudes_registro_sitioCreadoId_fkey` FOREIGN KEY (`sitioCreadoId`) REFERENCES `sitios`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `solicitudes_media` ADD CONSTRAINT `solicitudes_media_solicitudId_fkey` FOREIGN KEY (`solicitudId`) REFERENCES `solicitudes_registro`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `solicitudes_media` ADD CONSTRAINT `solicitudes_media_mediaId_fkey` FOREIGN KEY (`mediaId`) REFERENCES `media`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pqrs` ADD CONSTRAINT `pqrs_sitioRelacionadoId_fkey` FOREIGN KEY (`sitioRelacionadoId`) REFERENCES `sitios`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pqrs` ADD CONSTRAINT `pqrs_asignadoAId_fkey` FOREIGN KEY (`asignadoAId`) REFERENCES `usuarios`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pqrs` ADD CONSTRAINT `pqrs_respondidoPorId_fkey` FOREIGN KEY (`respondidoPorId`) REFERENCES `usuarios`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pqrs_media` ADD CONSTRAINT `pqrs_media_pqrsId_fkey` FOREIGN KEY (`pqrsId`) REFERENCES `pqrs`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pqrs_media` ADD CONSTRAINT `pqrs_media_mediaId_fkey` FOREIGN KEY (`mediaId`) REFERENCES `media`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `usuarios` ADD CONSTRAINT `usuarios_creadoPorId_fkey` FOREIGN KEY (`creadoPorId`) REFERENCES `usuarios`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sesiones_refresco` ADD CONSTRAINT `sesiones_refresco_usuarioId_fkey` FOREIGN KEY (`usuarioId`) REFERENCES `usuarios`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `colecciones` ADD CONSTRAINT `colecciones_portadaMediaId_fkey` FOREIGN KEY (`portadaMediaId`) REFERENCES `media`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `media` ADD CONSTRAINT `media_coleccionId_fkey` FOREIGN KEY (`coleccionId`) REFERENCES `colecciones`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `media` ADD CONSTRAINT `media_subidoPorId_fkey` FOREIGN KEY (`subidoPorId`) REFERENCES `usuarios`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `aportes_media` ADD CONSTRAINT `aportes_media_aporteId_fkey` FOREIGN KEY (`aporteId`) REFERENCES `aportes_fotograficos`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `aportes_media` ADD CONSTRAINT `aportes_media_mediaId_fkey` FOREIGN KEY (`mediaId`) REFERENCES `media`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `resenas` ADD CONSTRAINT `resenas_sitioId_fkey` FOREIGN KEY (`sitioId`) REFERENCES `sitios`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `resenas` ADD CONSTRAINT `resenas_moderadaPorId_fkey` FOREIGN KEY (`moderadaPorId`) REFERENCES `usuarios`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `registros_auditoria` ADD CONSTRAINT `registros_auditoria_usuarioId_fkey` FOREIGN KEY (`usuarioId`) REFERENCES `usuarios`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

