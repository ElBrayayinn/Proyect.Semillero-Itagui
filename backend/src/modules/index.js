/**
 * Montaje de los modulos.
 *
 * Un solo lugar donde se ve el mapa de la API: que dominio atiende que prefijo.
 * Cada bloque de trabajo anade aqui su linea y nada mas.
 */

import { rutasAuth } from './auth/auth.routes.js'
import { rutasConfiguracion } from './configuracion/configuracion.routes.js'
import { rutasConfiguracionAdmin } from './configuracion/configuracion.admin.routes.js'
import { rutasCategorias } from './categorias/categorias.routes.js'
import { rutasCategoriasAdmin } from './categorias/categorias.admin.routes.js'
import {
  rutasSitios,
  rutasMapa,
  rutasAlojamiento,
  rutasGastronomia,
} from './sitios/sitios.routes.js'
import { rutasSitiosAdmin } from './sitios/sitios.admin.routes.js'
import { rutasEventos } from './eventos/eventos.routes.js'
import { rutasEventosAdmin } from './eventos/eventos.admin.routes.js'
import { rutasRecorridos } from './recorridos/recorridos.routes.js'
import { rutasRecorridosAdmin } from './recorridos/recorridos.admin.routes.js'
import { rutasGaleria } from './galeria/galeria.routes.js'
import { rutasAportesAdmin } from './galeria/galeria.admin.routes.js'
import { rutasConoce, rutasPieDePagina } from './conoce/conoce.routes.js'
import { rutasContenidoAdmin } from './conoce/conoce.admin.routes.js'
import { rutasPortada } from './portada/portada.routes.js'
import { rutasBusqueda } from './busqueda/busqueda.routes.js'
import { rutasRutas } from './rutas/rutas.routes.js'
import { rutasPlanificador } from './planificador/planificador.routes.js'
import { rutasAnalitica } from './analitica/analitica.routes.js'
import { rutasSolicitudes, rutasSolicitudesAdmin } from './solicitudes/solicitudes.routes.js'
import { rutasPqrs, rutasPqrsAdmin } from './pqrs/pqrs.routes.js'
import { rutasBoletin } from './boletin/boletin.routes.js'
import { rutasResenasAdmin } from './resenas/resenas.admin.routes.js'
import { rutasMediaAdmin } from './media/media.routes.js'
import { rutasUsuarios } from './usuarios/usuarios.routes.js'
import { rutasPlantillas } from './plantillas/plantillas.routes.js'
import { rutasAuditoria } from './auditoria/auditoria.routes.js'
import { rutasEstadisticas } from './estadisticas/estadisticas.routes.js'
import { rutasInformes, rutasExportar } from './informes/informes.routes.js'
import { rutasPanel } from './panel/panel.routes.js'
import { rutasSeo } from './seo/seo.routes.js'

/** @param {import('express').Express} app */
export function montarModulos(app) {
  // SEO: cuelga de la raiz porque los robots piden rutas fijas.
  app.use('/', rutasSeo)

  // Panel
  app.use('/api/auth', rutasAuth)

  // Inventario
  app.use('/api/categorias', rutasCategorias)
  app.use('/api/sitios', rutasSitios)
  app.use('/api/mapa', rutasMapa)
  app.use('/api/alojamiento', rutasAlojamiento)
  app.use('/api/gastronomia', rutasGastronomia)

  // Agenda y recorridos
  app.use('/api/eventos', rutasEventos)
  app.use('/api/recorridos', rutasRecorridos)

  // Rutas y navegacion (proxy de ArcGIS)
  app.use('/api/rutas', rutasRutas)

  // Planificador de visita y «Mi recorrido»
  app.use('/api/planificador', rutasPlanificador)

  // Buscador y analitica
  app.use('/api/buscar', rutasBusqueda)
  app.use('/api/analitica', rutasAnalitica)

  // Tramites ciudadanos
  app.use('/api/solicitudes', rutasSolicitudes)
  app.use('/api/pqrs', rutasPqrs)

  // Contenido del portal
  app.use('/api/portada', rutasPortada)
  app.use('/api/galeria', rutasGaleria)
  app.use('/api/conoce', rutasConoce)
  app.use('/api/pie-de-pagina', rutasPieDePagina)
  app.use('/api/configuracion', rutasConfiguracion)
  app.use('/api/boletin', rutasBoletin)

  // Bandejas del panel
  app.use('/api/admin/solicitudes', rutasSolicitudesAdmin)
  app.use('/api/admin/pqrs', rutasPqrsAdmin)
  app.use('/api/admin/resenas', rutasResenasAdmin)
  app.use('/api/admin/aportes', rutasAportesAdmin)

  // Editores del panel
  app.use('/api/admin/sitios', rutasSitiosAdmin)
  app.use('/api/admin/eventos', rutasEventosAdmin)
  app.use('/api/admin/recorridos', rutasRecorridosAdmin)
  app.use('/api/admin/categorias', rutasCategoriasAdmin)
  app.use('/api/admin/contenido', rutasContenidoAdmin)
  app.use('/api/admin/media', rutasMediaAdmin)

  // Administracion
  app.use('/api/admin/usuarios', rutasUsuarios)
  app.use('/api/admin/plantillas', rutasPlantillas)
  app.use('/api/admin/configuracion', rutasConfiguracionAdmin)
  app.use('/api/admin/auditoria', rutasAuditoria)

  // Estadisticas, informes y exportaciones
  app.use('/api/admin/estadisticas', rutasEstadisticas)
  app.use('/api/admin/informes', rutasInformes)
  app.use('/api/admin/exportar', rutasExportar)

  // El resumen va al final: su router monta rutas sueltas bajo /api/admin y
  // debe quedar despues de los prefijos concretos.
  app.use('/api/admin', rutasPanel)
}

export default montarModulos
