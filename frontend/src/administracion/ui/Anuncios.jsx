import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import ImageSlot from '@/compartido/ui/ImageSlot.jsx'
import Icon from '@/compartido/ui/Icon.jsx'
import api, { RUTA_ALMACEN } from '@/compartido/datos/api.js'
import useConsulta from '@/compartido/datos/useConsulta.js'
import useAccion from '@/compartido/datos/useAccion.js'
import { Bloque, Girador } from '@/estados/ui/Esqueleto.jsx'
import ErrorCarga from '@/estados/ui/ErrorCarga.jsx'
import SelectorDeFotos from './SelectorDeFotos.jsx'
import useSesion from '../datos/SesionContexto.jsx'
import { leerContenido, guardarBloque } from '../datos/panel.js'
import '../estilos/panel.css'
import '@/planeacion/estilos/mi-recorrido.css'

/// A nivel de módulo para que `useConsulta` no vea una función nueva por render.
const cargarPortada = (senal) => leerContenido('portada', senal)

/**
 * Anuncios de portada — editor del carrusel de la vista 01.
 *
 * El bloque `anuncios` de la página `portada` es un array de objetos; se edita
 * entero y se guarda entero, que es como lo guarda la base. Guardar campo por
 * campo obligaría a un endpoint por atributo y haría imposible reordenar o
 * borrar un anuncio.
 *
 * El botón «Publicar cambios» está deshabilitado mientras no haya nada que
 * publicar: un botón que siempre se puede pulsar no dice si hay cambios sin
 * guardar, y aquí eso importa porque esto es lo primero que ve el visitante.
 */
export default function Anuncios() {
  const { puede } = useSesion()
  const consulta = useConsulta(cargarPortada, [])
  const guardado = useAccion(guardarBloque)

  const [anuncios, setAnuncios] = useState([])
  const [editando, setEditando] = useState(0)
  const [sucio, setSucio] = useState(false)
  const [eligiendoFoto, setEligiendoFoto] = useState(false)

  /// Lo que llega del servidor es la verdad; los cambios locales se descartan
  /// al recargar porque el servidor pudo haberlos guardado ya.
  useEffect(() => {
    const bloque = consulta.datos?.bloques?.find((b) => b.bloque === 'anuncios')
    if (bloque) {
      /// El bloque de anuncios se guarda como lista, no como objeto con clave.
      setAnuncios(Array.isArray(bloque.datos) ? bloque.datos : (bloque.datos?.items ?? []))
      setSucio(false)
    }
  }, [consulta.datos])

  const puedeEditar = puede('contenido.escribir')
  const actual = anuncios[editando] ?? anuncios[0]

  const actualizar = (campo, valor) => {
    setAnuncios((lista) => lista.map((a, i) => (i === editando ? { ...a, [campo]: valor } : a)))
    setSucio(true)
  }

  const mover = (i, delta) => {
    const j = i + delta
    if (j < 0 || j >= anuncios.length) return
    const copia = [...anuncios]
    ;[copia[i], copia[j]] = [copia[j], copia[i]]
    setAnuncios(copia)
    setEditando(j)
    setSucio(true)
  }

  /**
   * Un anuncio nuevo nace vacío y al final de la lista.
   *
   * No se le pone contenido de ejemplo a propósito: un anuncio con texto de
   * relleno que alguien olvide completar acaba publicado en la portada, que es
   * lo primero que ve el visitante.
   */
  const anadir = () => {
    setAnuncios((lista) => [...lista, { etiqueta: '', titulo: '', resalte: '', imagen: '', alt: '', enlace: '' }])
    setEditando(anuncios.length)
    setSucio(true)
  }

  const quitar = (i) => {
    setAnuncios((lista) => lista.filter((_, k) => k !== i))
    setEditando((e) => (e >= i && e > 0 ? e - 1 : e))
    setSucio(true)
  }

  /**
   * Guarda la ruta del archivo, no la URL completa que devuelve el banco.
   *
   * El banco entrega `http://localhost:4000/almacen/…`; guardar eso dejaría la
   * portada apuntando al equipo de desarrollo el día del despliegue. Con la
   * ruta, `api.imagen()` resuelve el host que toque en cada entorno.
   */
  const elegirFoto = (medios) => {
    const foto = medios[0]
    if (foto) {
      const ruta = String(foto.url ?? '').replace(/^https?:\/\/[^/]+/, '')
      setAnuncios((lista) =>
        lista.map((a, i) =>
          i === editando
            ? { ...a, imagen: ruta, alt: a.alt || foto.alt || '' }
            : a,
        ),
      )
      setSucio(true)
    }
    setEligiendoFoto(false)
  }

  const publicar = async () => {
    const respuesta = await guardado.ejecutar('portada', 'anuncios', anuncios)
    if (respuesta) {
      setSucio(false)
      consulta.recargar()
    }
  }

  if (consulta.error) {
    return (
      <div className="pnl">
        <ErrorCarga error={consulta.error} recargar={consulta.recargar} volverA="/admin" textoVolver="Volver al panel" />
      </div>
    )
  }

  return (
    <div className="pnl">
      <div className="pnl__head">
        <div>
          <h1 className="pnl__titulo">Anuncios de portada</h1>
          <p className="pnl__bajada">
            Los anuncios que rotan en el hero de la portada. Cambian cada 6 segundos y el primero es
            el que ven los buscadores.
          </p>
        </div>
        <div className="pnl__acciones">
          <Link to="/" className="btn btn--ghost btn--sm">
            <Icon name="eye" size={16} stroke={1.6} />
            Ver la portada
          </Link>
          <button
            type="button"
            className="btn btn--green btn--sm"
            onClick={publicar}
            disabled={!puedeEditar || !sucio || guardado.enCurso}
            title={puedeEditar ? undefined : 'Tu rol no permite editar el contenido del portal'}
          >
            {guardado.enCurso ? <Girador /> : null}
            {guardado.enCurso ? 'Publicando…' : sucio ? 'Publicar cambios' : 'Sin cambios'}
          </button>
        </div>
      </div>

      {guardado.error ? (
        <p className="pnl__aviso" role="alert">
          <Icon name="alert" size={17} stroke={1.7} />
          {guardado.error.message}
        </p>
      ) : null}

      {consulta.cargando ? (
        <Bloque alto={520} radio={18} />
      ) : (
        <div className="editor">
          <div className="stack" style={{ gap: 24 }}>
            <div className="panel">
              <div className="panel__head">
                <h2 className="panel__titulo">Orden del carrusel</h2>
                <div className="pnl__acciones">
                  <span className="t-small">{anuncios.length} anuncios</span>
                  {puedeEditar ? (
                    <button type="button" className="btn btn--ghost btn--sm" onClick={anadir}>
                      <Icon name="plus" size={15} stroke={2} />
                      Añadir anuncio
                    </button>
                  ) : null}
                </div>
              </div>
              <div className="panel__cuerpo stack" style={{ gap: 12 }}>
                {anuncios.map((a, i) => (
                  <div key={i} className={`anuncio ${i === editando ? 'is-editando' : ''}`}>
                    <span className="reordenar">
                      <button
                        type="button"
                        className="iconoBtn"
                        aria-label={`Subir ${a.titulo}`}
                        onClick={() => mover(i, -1)}
                        disabled={!puedeEditar || i === 0}
                      >
                        <Icon
                          name="chevronDown"
                          size={15}
                          stroke={2}
                          style={{ transform: 'rotate(180deg)' }}
                        />
                      </button>
                      <button
                        type="button"
                        className="iconoBtn"
                        aria-label={`Bajar ${a.titulo}`}
                        onClick={() => mover(i, 1)}
                        disabled={!puedeEditar || i === anuncios.length - 1}
                      >
                        <Icon name="chevronDown" size={15} stroke={2} />
                      </button>
                    </span>

                    <div className="anuncio__foto">
                      <ImageSlot src={api.imagen(a.imagen)} alt={a.alt} placeholder={a.etiqueta || 'Sin foto'} />
                    </div>

                    <button type="button" className="anuncio__texto" onClick={() => setEditando(i)}>
                      <span className="tabla__nota" style={{ marginBottom: 2 }}>
                        Posición {i + 1}
                      </span>
                      <span className="tabla__principal">
                        {a.titulo || a.resalte ? `${a.titulo ?? ''} ${a.resalte ?? ''}`.trim() : 'Anuncio sin título'}
                      </span>
                      <span className="tabla__nota">{a.etiqueta || 'Sin etiqueta'}</span>
                    </button>

                    {/* Un anuncio sin foto o sin titular sale roto en la
                        portada: se avisa aquí y no al descubrirlo publicado. */}
                    {a.imagen && a.titulo ? (
                      <span className="badge badge--verde">Visible</span>
                    ) : (
                      <span className="badge badge--amarillo">Incompleto</span>
                    )}

                    <button
                      type="button"
                      className="iconoBtn"
                      aria-label={`Editar ${a.titulo || 'el anuncio ' + (i + 1)}`}
                      onClick={() => setEditando(i)}
                    >
                      <Icon name="edit" size={16} stroke={1.6} />
                    </button>

                    <button
                      type="button"
                      className="iconoBtn iconoBtn--peligro"
                      aria-label={`Quitar ${a.titulo || 'el anuncio ' + (i + 1)}`}
                      onClick={() => quitar(i)}
                      disabled={!puedeEditar || anuncios.length <= 1}
                      title={anuncios.length <= 1 ? 'La portada necesita al menos un anuncio' : 'Quitar'}
                    >
                      <Icon name="trash" size={15} stroke={1.7} />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {actual ? (
              <form className="panel" onSubmit={(e) => e.preventDefault()}>
                <div className="panel__head">
                  <h2 className="panel__titulo">Editar anuncio</h2>
                  <span className="badge badge--azul">Posición {editando + 1}</span>
                </div>
                <fieldset className="panel__cuerpo editor__campos" disabled={!puedeEditar}>
                  <label className="campo">
                    <span className="campo__label">Etiqueta (pastilla amarilla)</span>
                    <input
                      type="text"
                      value={actual.etiqueta ?? ''}
                      onChange={(e) => actualizar('etiqueta', e.target.value)}
                    />
                  </label>
                  <div className="grid grid--2" style={{ gap: 20 }}>
                    <label className="campo">
                      <span className="campo__label">Titular · primera línea</span>
                      <input
                        type="text"
                        value={actual.titulo ?? ''}
                        onChange={(e) => actualizar('titulo', e.target.value)}
                      />
                    </label>
                    <label className="campo">
                      <span className="campo__label">Titular · segunda línea (en amarillo)</span>
                      <input
                        type="text"
                        value={actual.resalte ?? ''}
                        onChange={(e) => actualizar('resalte', e.target.value)}
                      />
                    </label>
                  </div>
                  {/* Antes esto era un campo de texto donde había que escribir
                      la ruta del archivo. Nadie sabe de memoria qué rutas
                      existen, y una errata deja la portada sin imagen. */}
                  <div className="campo">
                    <span className="campo__label">Fotografía</span>
                    <div className="anuncioFoto">
                      <div className="anuncioFoto__previa">
                        <ImageSlot
                          src={api.imagen(actual.imagen)}
                          alt={actual.alt}
                          placeholder="Sin fotografía"
                        />
                      </div>
                      <div className="stack" style={{ gap: 8 }}>
                        <button
                          type="button"
                          className="btn btn--ghost btn--sm"
                          onClick={() => setEligiendoFoto(true)}
                          disabled={!puedeEditar}
                        >
                          <Icon name="image" size={16} stroke={1.7} />
                          {actual.imagen ? 'Cambiar la fotografía' : 'Elegir del banco'}
                        </button>
                        {actual.imagen ? (
                          <button
                            type="button"
                            className="btn btn--ghost btn--sm"
                            style={{ color: '#b42318' }}
                            onClick={() => actualizar('imagen', '')}
                            disabled={!puedeEditar}
                          >
                            Quitar la fotografía
                          </button>
                        ) : null}
                        <span className="campo__nota">
                          {actual.imagen || 'Ninguna elegida todavía.'}
                        </span>
                      </div>
                    </div>
                  </div>
                  <label className="campo">
                    <span className="campo__label">Texto alternativo de la foto</span>
                    <input
                      type="text"
                      value={actual.alt ?? ''}
                      onChange={(e) => actualizar('alt', e.target.value)}
                    />
                    <span className="campo__nota">
                      Lo lee quien navega con lector de pantalla. Describe la foto, no repitas el
                      titular.
                    </span>
                  </label>
                  <label className="campo">
                    <span className="campo__label">Enlace de destino</span>
                    <input
                      type="text"
                      value={actual.enlace ?? ''}
                      onChange={(e) => actualizar('enlace', e.target.value)}
                      placeholder="/agenda/festival-de-las-flores"
                    />
                  </label>
                </fieldset>
              </form>
            ) : null}
          </div>

          <aside className="stack" style={{ gap: 24 }}>
            {actual ? (
              <div className="panel">
                <div className="panel__head">
                  <h2 className="panel__titulo">Vista previa</h2>
                </div>
                <div className="panel__cuerpo">
                  <div className="previa">
                    <ImageSlot src={api.imagen(actual.imagen)} alt={actual.alt} placeholder={actual.etiqueta || 'Sin fotografía'} />
                    <span className="previa__velo" />
                    <span className="previa__texto">
                      <span className="pill">{actual.etiqueta}</span>
                      <span className="previa__titulo">
                        {actual.titulo}
                        <br />
                        <span style={{ color: 'var(--yellow)' }}>{actual.resalte}</span>
                      </span>
                    </span>
                  </div>
                  <p className="t-small" style={{ fontSize: 13, marginTop: 10 }}>
                    Formato apaisado, mínimo 2400 × 1280 px. El titular se apoya abajo a la
                    izquierda: deja esa zona sin elementos importantes.
                  </p>
                </div>
              </div>
            ) : null}

            <div className="panel">
              <div className="panel__head">
                <h2 className="panel__titulo">Cómo se comporta</h2>
              </div>
              <div className="panel__cuerpo">
                <p className="t-small" style={{ lineHeight: 1.65 }}>
                  El carrusel rota cada 6 segundos y se detiene si el visitante elige un anuncio con
                  los indicadores. El primero se carga con prioridad porque es la imagen que mide
                  Google para el LCP de la portada.
                </p>
              </div>
            </div>
          </aside>
        </div>
      )}

      {eligiendoFoto ? (
        <SelectorDeFotos
          unaSola
          carpeta="portada"
          titulo="Elegir la fotografía del anuncio"
          yaElegidas={[]}
          cerrar={() => setEligiendoFoto(false)}
          alElegir={elegirFoto}
        />
      ) : null}
    </div>
  )
}
