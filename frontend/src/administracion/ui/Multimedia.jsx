import { useCallback, useRef, useState } from 'react'
import { Link } from 'react-router-dom'

import ImageSlot from '@/compartido/ui/ImageSlot.jsx'
import Icon from '@/compartido/ui/Icon.jsx'
import Desplegable from '@/compartido/ui/Desplegable.jsx'
import api from '@/compartido/datos/api.js'
import useConsulta from '@/compartido/datos/useConsulta.js'
import useAccion from '@/compartido/datos/useAccion.js'
import useDebounce from '@/compartido/datos/useDebounce.js'
import { Bloque, Girador, Pildora } from '@/estados/ui/Esqueleto.jsx'
import ErrorCarga from '@/estados/ui/ErrorCarga.jsx'
import useSesion from '../datos/SesionContexto.jsx'
import {
  listarMedia,
  almacenamiento,
  coleccionesMedia,
  subirArchivos,
  actualizarMedia,
  eliminarMedia,
  listarFotosCategorias,
  TIPOS_MEDIA,
} from '../datos/panel.js'
import '../estilos/panel.css'

const TODOS = { valor: 'todos', texto: 'Todos' }

/**
 * 33 Multimedia — banco de imágenes y documentos del municipio.
 *
 * El texto alternativo se edita aquí y no en cada ficha porque la misma
 * fotografía se reutiliza en varias: describirla una vez es describirla en
 * todas. El contador de pendientes existe por eso mismo, para que no se quede
 * ninguna sin describir.
 */
export default function Multimedia() {
  const { puede } = useSesion()
  const [texto, setTexto] = useState('')
  const q = useDebounce(texto)
  const [tipo, setTipo] = useState(TODOS.valor)
  const [coleccionId, setColeccionId] = useState('')
  const [pagina, setPagina] = useState(1)
  const [seleccionado, setSeleccionado] = useState(null)

  const entrada = useRef(null)

  const consulta = useConsulta(
    useCallback(
      (senal) =>
        listarMedia(
          {
            q,
            tipo: tipo === TODOS.valor ? undefined : tipo,
            coleccionId: coleccionId || undefined,
            pagina,
            limite: 24,
          },
          senal,
        ),
      [q, tipo, coleccionId, pagina],
    ),
    [q, tipo, coleccionId, pagina],
  )

  const disco = useConsulta(almacenamiento, [])
  const colecciones = useConsulta(coleccionesMedia, [])
  /// Las pestañas que la galería pública ya tiene, para no inventar variantes
  /// («parques» y «Parques» serían dos filtros distintos con una foto cada uno).
  const categoriasGaleria = useConsulta(listarFotosCategorias, [])

  const subida = useAccion(subirArchivos)
  const edicion = useAccion(actualizarMedia)
  const borrado = useAccion(eliminarMedia)

  const archivos = consulta.datos?.datos ?? []
  const paginacion = consulta.datos?.paginacion
  const espacio = disco.datos

  const puedeEscribir = puede('media.escribir')
  const puedeEliminar = puede('media.eliminar')

  const refrescar = () => {
    consulta.recargar()
    disco.recargar()
  }

  const subir = async (lista) => {
    if (!lista.length) return
    /// La colección elegida en el filtro es también dónde se archiva lo nuevo:
    /// quien está mirando una colección normalmente sube a esa.
    if (await subida.ejecutar(lista, { coleccionId: coleccionId || undefined })) {
      setPagina(1)
      refrescar()
    }
  }

  const alSoltar = (evento) => {
    evento.preventDefault()
    if (puedeEscribir) subir(Array.from(evento.dataTransfer.files ?? []).slice(0, 15))
  }

  if (consulta.error) {
    return (
      <div className="pnl">
        <ErrorCarga
          error={consulta.error}
          recargar={consulta.recargar}
          volverA="/admin"
          textoVolver="Volver al panel"
        />
      </div>
    )
  }

  const error = subida.error ?? edicion.error ?? borrado.error

  return (
    <div className="pnl" onDragOver={(e) => e.preventDefault()} onDrop={alSoltar}>
      <div className="pnl__head">
        <div>
          <h1 className="pnl__titulo">Multimedia</h1>
          {/* Multimedia y la galería pública no son lo mismo, y confundirlas
              lleva a esperar que todo lo que se sube aparezca en el portal.
              Aquí está todo el archivo del municipio —fotos de fichas,
              documentos, adjuntos de trámites—; a la galería sólo sale lo que
              alguien marca con una categoría, que es lo que la convierte en un
              banco de imágenes curado y no en un vertedero. */}
          <p className="pnl__bajada">
            {espacio
              ? `${espacio.archivos} archivos · ${espacio.usado} de ${espacio.cuota} usados.`
              : 'Cargando el banco de archivos.'}{' '}
            Es el archivo completo del municipio: fotos de fichas, documentos y adjuntos. A la{' '}
            <Link to="/galeria">galería pública</Link> sólo llega lo que tenga categoría asignada.
            {espacio?.pendientesDeAlt
              ? ` Quedan ${espacio.pendientesDeAlt} sin texto alternativo.`
              : ''}
          </p>
        </div>
        {puedeEscribir ? (
          <div className="pnl__acciones">
            <button
              type="button"
              className="btn btn--green btn--sm"
              onClick={() => entrada.current?.click()}
              disabled={subida.enCurso}
            >
              {subida.enCurso ? <Girador /> : <Icon name="upload" size={16} stroke={1.8} />}
              {subida.enCurso ? 'Subiendo…' : 'Subir archivos'}
            </button>
            <input
              ref={entrada}
              type="file"
              multiple
              accept="image/*,application/pdf"
              hidden
              onChange={(e) => {
                subir(Array.from(e.target.files ?? []).slice(0, 15))
                /// Sin esto, volver a elegir el mismo archivo no dispara `change`.
                e.target.value = ''
              }}
            />
          </div>
        ) : null}
      </div>

      {espacio?.aviso ? (
        <p className="pnl__aviso" role="status">
          <Icon name="alert" size={17} stroke={1.7} />
          {espacio.aviso}
        </p>
      ) : null}

      {error ? (
        <p className="pnl__aviso" role="alert">
          <Icon name="alert" size={17} stroke={1.7} />
          {error.message}
        </p>
      ) : null}

      <div className="toolbar">
        <div className="toolbar__buscar">
          <Icon name="search" size={18} style={{ color: 'var(--muted)', flex: '0 0 auto' }} />
          <input
            type="search"
            value={texto}
            onChange={(e) => {
              setTexto(e.target.value)
              setPagina(1)
            }}
            placeholder="Buscar por nombre o descripción…"
            aria-label="Buscar archivo"
          />
          <Pildora texto="Buscando…" visible={consulta.refrescando} />
        </div>
        <div className="chips">
          {[TODOS, ...TIPOS_MEDIA].map((t) => (
            <button
              key={t.valor}
              type="button"
              className={`chip chip--plano ${tipo === t.valor ? 'is-activo' : ''}`}
              aria-pressed={tipo === t.valor}
              onClick={() => {
                setTipo(t.valor)
                setPagina(1)
              }}
            >
              {t.texto}
            </button>
          ))}
          {colecciones.datos?.length ? (
            <div style={{ width: 220 }}>
              <Desplegable
                compacto
                aria="Filtrar por colección"
                valor={coleccionId}
                marcador="Todas las colecciones"
                opciones={[
                  { valor: '', texto: 'Todas las colecciones' },
                  ...colecciones.datos.map((c) => ({ valor: c.id, texto: c.nombre })),
                ]}
                alCambiar={(v) => {
                  setColeccionId(v)
                  setPagina(1)
                }}
              />
            </div>
          ) : null}
        </div>
      </div>

      {consulta.cargando ? (
        <Bloque alto={420} radio={18} />
      ) : (
        <div className={`medios transicion ${consulta.refrescando ? 'transicion--fuera' : ''}`}>
          {archivos.map((a) => (
            <button
              type="button"
              className="medio"
              key={a.id}
              onClick={() => setSeleccionado(a)}
              title={a.alt ? a.alt : 'Sin texto alternativo'}
            >
              <ImageSlot src={api.archivo(a.miniatura ?? a.url)} placeholder={a.nombreArchivo} />
              <span className="medio__pie">
                {a.nombreArchivo}
                <br />
                <span style={{ opacity: 0.7 }}>
                  {a.peso}
                  {a.alt ? '' : ' · sin alt'}
                  {a.categoriaGaleria ? ` · en galería: ${a.categoriaGaleria}` : ''}
                </span>
              </span>
            </button>
          ))}

          {puedeEscribir ? (
            <div className="zonaCarga" style={{ height: 150, padding: 12 }}>
              <Icon name="upload" size={22} stroke={1.6} style={{ color: 'var(--blue)' }} />
              <p className="t-small" style={{ fontSize: 13 }}>
                Arrastra aquí
              </p>
              <input
                type="file"
                multiple
                accept="image/*,application/pdf"
                className="zonaCarga__input"
                onChange={(e) => {
                  subir(Array.from(e.target.files ?? []).slice(0, 15))
                  e.target.value = ''
                }}
              />
            </div>
          ) : null}
        </div>
      )}

      {!consulta.cargando && !archivos.length ? (
        <div className="panel">
          <div className="panel__cuerpo">
            <p className="t-small">
              {q || tipo !== TODOS.valor || coleccionId
                ? 'Ningún archivo coincide con ese filtro.'
                : 'El banco todavía está vacío. Sube la primera imagen.'}
            </p>
          </div>
        </div>
      ) : null}

      {paginacion && paginacion.totalPaginas > 1 ? (
        <div className="panel__head" style={{ borderBottom: 0, marginTop: 8 }}>
          <p className="t-small">
            Mostrando {archivos.length} de {paginacion.total} archivos
          </p>
          <div className="pnl__acciones">
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              disabled={pagina <= 1}
              onClick={() => setPagina(pagina - 1)}
            >
              Anterior
            </button>
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              disabled={pagina >= paginacion.totalPaginas}
              onClick={() => setPagina(pagina + 1)}
            >
              Siguiente
            </button>
          </div>
        </div>
      ) : null}

      {seleccionado ? (
        <Detalle
          archivo={seleccionado}
          colecciones={colecciones.datos ?? []}
          categoriasGaleria={categoriasGaleria.datos ?? []}
          puedeEditar={puedeEscribir}
          puedeEliminar={puedeEliminar}
          edicion={edicion}
          borrado={borrado}
          cerrar={() => setSeleccionado(null)}
          alGuardar={refrescar}
        />
      ) : null}
    </div>
  )
}

/**
 * Ficha del archivo seleccionado. Se muestra debajo de la rejilla en vez de en
 * un diálogo modal: editar el alt de varias imágenes seguidas es lo normal, y
 * un modal obligaría a abrir y cerrar en cada una.
 */
function Detalle({
  archivo,
  colecciones,
  categoriasGaleria,
  puedeEditar,
  puedeEliminar,
  edicion,
  borrado,
  cerrar,
  alGuardar,
}) {
  const [alt, setAlt] = useState(archivo.alt ?? '')
  const [credito, setCredito] = useState(archivo.credito ?? '')
  const [coleccion, setColeccion] = useState(archivo.coleccion?.id ?? '')
  const [categoria, setCategoria] = useState(archivo.categoriaGaleria ?? '')
  const [confirmando, setConfirmando] = useState(false)

  const guardar = async () => {
    const cambios = {
      textoAlternativo: alt || null,
      credito: credito || null,
      coleccionId: coleccion === '' ? null : Number(coleccion),
      /// Vaciar la categoría es la forma de retirar una imagen de la galería
      /// pública sin borrar el archivo ni tocar las fichas que la usan.
      categoriaGaleria: categoria.trim() || null,
    }
    if (await edicion.ejecutar(archivo.id, cambios)) {
      alGuardar()
      cerrar()
    }
  }

  const borrar = async () => {
    if (await borrado.ejecutar(archivo.id)) {
      alGuardar()
      cerrar()
    }
  }

  return (
    <div className="panel" style={{ marginTop: 24 }}>
      <div className="panel__head">
        <h2 className="panel__titulo">{archivo.nombreArchivo}</h2>
        <button type="button" className="iconoBtn" onClick={cerrar} aria-label="Cerrar la ficha">
          <Icon name="close" size={16} stroke={2} />
        </button>
      </div>
      <div className="panel__cuerpo editor">
        <div>
          <a href={api.archivo(archivo.url)} target="_blank" rel="noreferrer" className="medio">
            <ImageSlot src={api.archivo(archivo.url)} placeholder={archivo.nombreArchivo} />
          </a>
          <p className="t-small" style={{ marginTop: 12 }}>
            {archivo.dimensiones} · {archivo.peso} · {archivo.mimeType}
            {archivo.subidoPor ? ` · subida por ${archivo.subidoPor.nombreCompleto}` : ''}
          </p>
        </div>

        <div className="stack" style={{ gap: 18 }}>
          <label className="campo">
            <span className="campo__label">Texto alternativo</span>
            <textarea
              value={alt}
              onChange={(e) => setAlt(e.target.value)}
              disabled={!puedeEditar}
              style={{ minHeight: 90 }}
              placeholder="Describe la imagen para quien no puede verla."
            />
            {edicion.detalles?.textoAlternativo ? (
              <span className="campo__error">{edicion.detalles.textoAlternativo}</span>
            ) : (
              <span className="campo__nota">
                Lo lee el lector de pantalla y lo usa el buscador. Sin esto, la imagen no informa.
              </span>
            )}
          </label>

          <label className="campo">
            <span className="campo__label">Crédito</span>
            <input
              type="text"
              value={credito}
              onChange={(e) => setCredito(e.target.value)}
              disabled={!puedeEditar}
              placeholder="Autoría de la fotografía"
            />
          </label>

          <label className="campo">
            <span className="campo__label">Categoría en la galería pública</span>
            <input
              type="text"
              list="categorias-galeria"
              value={categoria}
              onChange={(e) => setCategoria(e.target.value)}
              disabled={!puedeEditar}
              placeholder="Sin publicar en la galería"
            />
            <datalist id="categorias-galeria">
              {categoriasGaleria.map((c) => (
                <option key={c.categoria} value={c.categoria} />
              ))}
            </datalist>
            {edicion.detalles?.categoriaGaleria ? (
              <span className="campo__error">{edicion.detalles.categoriaGaleria}</span>
            ) : (
              <span className="campo__nota">
                Con categoría, la imagen aparece en /galeria bajo esa pestaña. En blanco, sigue en
                el banco pero no se publica.
              </span>
            )}
          </label>

          <label className="campo">
            <span className="campo__label">Colección</span>
            <Desplegable
              aria="Colección"
              valor={coleccion}
              marcador="Sin colección"
              opciones={[
                { valor: '', texto: 'Sin colección' },
                ...colecciones.map((c) => ({ valor: c.id, texto: c.nombre })),
              ]}
              alCambiar={setColeccion}
              bloqueado={!puedeEditar}
            />
          </label>

          <div className="pnl__acciones">
            {puedeEliminar ? (
              confirmando ? (
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  style={{ color: '#b42318' }}
                  onClick={borrar}
                  disabled={borrado.enCurso}
                >
                  {borrado.enCurso ? <Girador /> : null}
                  Confirmar eliminación
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  style={{ color: '#b42318' }}
                  onClick={() => setConfirmando(true)}
                >
                  Eliminar
                </button>
              )
            ) : null}
            {puedeEditar ? (
              <button
                type="button"
                className="btn btn--green btn--sm"
                onClick={guardar}
                disabled={edicion.enCurso}
              >
                {edicion.enCurso ? <Girador /> : null}
                Guardar
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  )
}
