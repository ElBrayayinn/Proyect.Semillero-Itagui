import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'

import ImageSlot from '@/compartido/ui/ImageSlot.jsx'
import Icon from '@/compartido/ui/Icon.jsx'
import Casilla from '@/compartido/ui/Casilla.jsx'
import Desplegable from '@/compartido/ui/Desplegable.jsx'
import CampoHora from '@/compartido/ui/CampoHora.jsx'
import api from '@/compartido/datos/api.js'
import useConsulta from '@/compartido/datos/useConsulta.js'
import useAccion from '@/compartido/datos/useAccion.js'
import { Bloque, Girador } from '@/estados/ui/Esqueleto.jsx'
import ErrorCarga from '@/estados/ui/ErrorCarga.jsx'
import { listarCategorias } from '@/sitios/datos/sitios.js'
import SelectorDeFotos from './SelectorDeFotos.jsx'
import useSesion from '../datos/SesionContexto.jsx'
import {
  detalleSitioAdmin,
  crearSitio,
  actualizarSitio,
  cambiarEstadoSitio,
  ESTADOS_SITIO,
} from '../datos/panel.js'
import '../estilos/panel.css'

/** Servicios que la ficha pública sabe pintar, con su rótulo en el editor. */
const SERVICIOS = [
  { clave: 'accesibleEnSilla', texto: 'Accesible en silla de ruedas' },
  { clave: 'banosPublicos', texto: 'Baños públicos' },
  { clave: 'parqueadero', texto: 'Parqueadero' },
  { clave: 'wifi', texto: 'Wi-Fi abierto' },
  { clave: 'mascotas', texto: 'Admite mascotas' },
  { clave: 'guiaDisponible', texto: 'Guía disponible' },
  { clave: 'zonaInfantil', texto: 'Zona infantil' },
  { clave: 'transportePublico', texto: 'Transporte público cerca' },
]

/**
 * Los días se guardan con la numeración de `Date#getDay` —0 es domingo—, que
 * es la que usan el cálculo de «abierto ahora», el planificador y el JSON-LD.
 * Se presentan empezando por el lunes, que es como se lee un horario, así que
 * el orden de la lista y el número del día no coinciden: por eso va explícito.
 */
const DIAS = [
  { dia: 1, nombre: 'Lunes' },
  { dia: 2, nombre: 'Martes' },
  { dia: 3, nombre: 'Miércoles' },
  { dia: 4, nombre: 'Jueves' },
  { dia: 5, nombre: 'Viernes' },
  { dia: 6, nombre: 'Sábado' },
  { dia: 0, nombre: 'Domingo' },
]

/**
 * Datos propios de algunas categorías. Los pide la regla de calidad
 * «atributos», así que el editor tiene que ofrecerlos: exigir un dato que no
 * hay dónde escribir deja la ficha bloqueada sin salida.
 */
const ATRIBUTOS = {
  alojamiento: [{ clave: 'rnt', etiqueta: 'RNT', tipo: 'text' }],
  gastronomia: [
    { clave: 'tipoCocina', etiqueta: 'Tipo de cocina', tipo: 'text' },
    {
      clave: 'rangoPrecio',
      etiqueta: 'Rango de precio',
      tipo: 'select',
      opciones: ['$', '$$', '$$$', '$$$$'],
    },
  ],
}

const VACIO = {
  nombre: '',
  entradilla: '',
  descripcionLarga: '',
  categoriaId: '',
  comuna: '',
  direccion: '',
  latitud: '',
  longitud: '',
  duracionSugerida: '',
  telefono: '',
  correo: '',
  sitioWeb: '',
  instagram: '',
  facebook: '',
  whatsapp: '',
  destacado: false,
  entradaLibre: true,
  servicios: {},
  atributos: {},
  horarios: [],
  imagenPortadaId: null,
  galeria: [],
  seoTitulo: '',
  seoDescripcion: '',
}

/**
 * 27 Editor de ficha.
 *
 * Guardar y publicar son dos acciones distintas y dos endpoints distintos,
 * porque son dos permisos distintos: un Editor puede corregir la descripción de
 * un sitio pero no sacarlo del portal. Fundirlas en un solo botón obligaría a
 * darle a todo el mundo la capacidad de publicar.
 *
 * El panel de calidad no es decoración: el servidor rechaza publicar por debajo
 * del 60 %, así que la ficha tiene que decir exactamente qué falta y cuánto
 * suma cada cosa.
 */
export default function EditorSitio() {
  const { slug: parametro } = useParams()
  const nuevo = parametro === 'nuevo'
  const navegar = useNavigate()
  const { puede } = useSesion()

  const consulta = useConsulta(
    useCallback((senal) => detalleSitioAdmin(parametro, senal), [parametro]),
    [parametro],
    { activo: !nuevo },
  )

  const categorias = useConsulta(listarCategorias, [])
  const guardado = useAccion(nuevo ? crearSitio : actualizarSitio)
  const publicacion = useAccion(cambiarEstadoSitio)

  const [form, setForm] = useState(VACIO)
  const [sucio, setSucio] = useState(false)
  const [eligiendoFotos, setEligiendoFotos] = useState(false)
  /**
   * Catálogo de las fotos que esta pantalla sabe pintar, por id. El formulario
   * sólo guarda identificadores —es lo que viaja al servidor—, así que hace
   * falta un sitio donde recordar la miniatura y el texto alternativo de las
   * que se acaban de añadir sin recargar la ficha entera.
   */
  const [fotos, setFotos] = useState({})

  const sitio = consulta.datos

  useEffect(() => {
    if (!sitio) return
    const catalogo = {}
    if (sitio.imagenPortadaId && sitio.imagen) {
      catalogo[sitio.imagenPortadaId] = { ...sitio.imagen, id: sitio.imagenPortadaId }
    }
    for (const g of sitio.galeria ?? []) catalogo[g.id] = g
    setFotos(catalogo)

    setForm({
      nombre: sitio.nombre ?? '',
      entradilla: sitio.entradilla ?? '',
      descripcionLarga: sitio.descripcionLarga ?? '',
      categoriaId: sitio.categoriaId ?? '',
      comuna: sitio.comuna ?? '',
      direccion: sitio.direccion ?? '',
      latitud: sitio.latitud ?? '',
      longitud: sitio.longitud ?? '',
      duracionSugerida: sitio.duracionSugerida ?? '',
      telefono: sitio.telefono ?? '',
      correo: sitio.correo ?? '',
      sitioWeb: sitio.sitioWeb ?? '',
      /// En la base las tres redes viven en un solo JSON; en el formulario son
      /// tres casillas, que es como las escribe quien las tiene delante.
      instagram: sitio.redes?.instagram ?? '',
      facebook: sitio.redes?.facebook ?? '',
      whatsapp: sitio.redes?.whatsapp ?? '',
      destacado: Boolean(sitio.destacado),
      entradaLibre: Boolean(sitio.entradaLibre),
      servicios: sitio.servicios ?? {},
      atributos: sitio.atributos ?? {},
      horarios: sitio.horarios ?? [],
      /// La portada es un campo aparte de la galería, igual que en la base: la
      /// ficha pública la usa como imagen principal y no como una foto más.
      imagenPortadaId: sitio.imagenPortadaId ?? null,
      galeria: (sitio.galeria ?? []).map((g) => g.id),
      seoTitulo: sitio.seoTitulo ?? '',
      seoDescripcion: sitio.seoDescripcion ?? '',
    })
    setSucio(false)
  }, [sitio])

  const puedeEditar = puede('sitios.escribir')
  const puedePublicar = puede('sitios.publicar')

  const poner = (clave, valor) => {
    setForm((f) => ({ ...f, [clave]: valor }))
    setSucio(true)
  }

  const alternarServicio = (clave) =>
    setForm((f) => {
      setSucio(true)
      return { ...f, servicios: { ...f.servicios, [clave]: !f.servicios?.[clave] } }
    })

  const ponerAtributo = (clave, valor) =>
    setForm((f) => {
      setSucio(true)
      return { ...f, atributos: { ...f.atributos, [clave]: valor } }
    })

  const campo = (clave) => ({
    value: form[clave] ?? '',
    onChange: (e) => poner(clave, e.target.value),
    'aria-invalid': Boolean(guardado.detalles?.[clave]) || undefined,
  })

  const guardar = async () => {
    /// Las tres casillas de redes vuelven a ser el JSON que espera la API. Si no
    /// hay ninguna se manda `null`: un objeto con tres cadenas vacías dejaría la
    /// ficha pública pintando enlaces que no llevan a ninguna parte.
    const redes = {}
    if (form.instagram.trim()) redes.instagram = form.instagram.trim()
    if (form.facebook.trim()) redes.facebook = form.facebook.trim()
    if (form.whatsapp.trim()) redes.whatsapp = form.whatsapp.trim()

    /// El servidor entiende `null` como «vaciar»; una cadena vacía no.
    const cuerpo = {
      ...form,
      redes: Object.keys(redes).length ? redes : null,
      categoriaId: Number(form.categoriaId),
      descripcionLarga: form.descripcionLarga || null,
      comuna: form.comuna || null,
      direccion: form.direccion || null,
      latitud: form.latitud === '' ? null : Number(form.latitud),
      longitud: form.longitud === '' ? null : Number(form.longitud),
      duracionSugerida: form.duracionSugerida === '' ? null : Number(form.duracionSugerida),
      telefono: form.telefono || null,
      correo: form.correo || null,
      sitioWeb: form.sitioWeb || null,
      seoTitulo: form.seoTitulo || null,
      seoDescripcion: form.seoDescripcion || null,
      /// Sin horarios se manda `null`, no una lista vacía: son cosas distintas.
      horarios: form.horarios.length ? form.horarios : null,
    }

    /// Las tres casillas sueltas no son campos de la API: ya viajaron en `redes`.
    delete cuerpo.instagram
    delete cuerpo.facebook
    delete cuerpo.whatsapp

    /// El alta no acepta portada ni galería: todavía no hay a qué enlazarlas.
    if (nuevo) {
      delete cuerpo.imagenPortadaId
      delete cuerpo.galeria
    }

    const respuesta = nuevo
      ? await guardado.ejecutar(cuerpo)
      : await guardado.ejecutar(sitio.id, cuerpo)

    if (!respuesta) return
    setSucio(false)
    if (nuevo) navegar(`/admin/sitios/${respuesta.id}`, { replace: true })
    else consulta.recargar()
  }

  const cambiarEstado = async (estado) => {
    const respuesta = await publicacion.ejecutar(sitio.id, estado)
    if (respuesta) consulta.recargar()
  }

  if (consulta.error) {
    return (
      <div className="pnl">
        <ErrorCarga
          error={consulta.error}
          recargar={consulta.recargar}
          volverA="/admin/sitios"
          textoVolver="Volver a sitios"
        />
      </div>
    )
  }

  // También sin `cargando`: al crear una ficha la vista salta de `/nuevo` al id
  // sin desmontarse, y entre la navegación y la carga del detalle hay un render
  // con la consulta todavía en blanco. Sin esta guarda, ese render lee la ficha
  // que aún no existe y tumba el editor justo después de crearla.
  if (!nuevo && (consulta.cargando || !sitio)) {
    return (
      <div className="pnl" aria-busy="true">
        <Bloque alto={640} radio={18} />
      </div>
    )
  }

  const error = guardado.error ?? publicacion.error
  const categoria = (categorias.datos ?? []).find((c) => String(c.id) === String(form.categoriaId))
  const atributosDeCategoria = ATRIBUTOS[categoria?.slug] ?? []

  // La galería es la lista completa de fotos de la ficha e `imagenPortadaId`
  // señala cuál de ellas encabeza. No son dos colecciones: la portada también
  // está en la galería, y tratarlas por separado la duplicaría en la rejilla.
  const fotosDeLaFicha = [
    ...(form.galeria.includes(form.imagenPortadaId) ? [form.imagenPortadaId] : []),
    ...form.galeria.filter((id) => id !== form.imagenPortadaId),
  ]

  const quitarFoto = (id) => {
    setSucio(true)
    setForm((f) => ({
      ...f,
      galeria: f.galeria.filter((x) => x !== id),
      /// Quitar la portada deja la ficha sin ella; se elige otra a mano.
      imagenPortadaId: f.imagenPortadaId === id ? null : f.imagenPortadaId,
    }))
  }

  const hacerPortada = (id) => {
    setSucio(true)
    setForm((f) => ({ ...f, imagenPortadaId: id }))
  }

  const anadirFotos = (medios) => {
    setSucio(true)
    setFotos((c) => ({ ...c, ...Object.fromEntries(medios.map((m) => [m.id, m])) }))
    setForm((f) => {
      const nuevos = medios.map((m) => m.id).filter((id) => !f.galeria.includes(id))
      return {
        ...f,
        galeria: [...f.galeria, ...nuevos],
        /// La primera foto de una ficha sin portada pasa a serlo.
        imagenPortadaId: f.imagenPortadaId ?? nuevos[0] ?? null,
      }
    })
    setEligiendoFotos(false)
  }

  return (
    <div className="pnl">
      <div className="pnl__head">
        <div>
          <Link to="/admin/sitios" className="link-more" style={{ paddingBottom: 8 }}>
            <Icon name="chevronLeft" size={16} stroke={2} /> Volver a sitios
          </Link>
          <h1 className="pnl__titulo">{nuevo ? 'Nuevo sitio' : sitio.nombre}</h1>
          <p className="pnl__bajada">
            {nuevo
              ? 'Crea una ficha nueva en el inventario turístico.'
              : `Versión ${sitio.version} · última edición por ${sitio.autor?.nombreCompleto ?? 'el panel'} · /sitios/${sitio.slug}`}
          </p>
        </div>
        <div className="pnl__acciones">
          {/* La ficha pública sólo sirve lo publicado, así que en borrador el
              enlace llevaba a un «esto no está en el portal». */}
          {!nuevo ? (
            sitio.estado === 'PUBLICADO' ? (
              <Link to={`/sitios/${sitio.slug}`} className="btn btn--ghost btn--sm">
                <Icon name="eye" size={16} stroke={1.6} />
                Ver en el portal
              </Link>
            ) : (
              <span
                className="btn btn--ghost btn--sm is-inerte"
                aria-disabled="true"
                title="La ficha todavía no está publicada, así que no existe en el portal"
              >
                <Icon name="info" size={16} stroke={1.6} />
                Sin publicar
              </span>
            )
          ) : null}
          <button
            type="button"
            className="btn btn--green btn--sm"
            onClick={guardar}
            disabled={!puedeEditar || guardado.enCurso || (!nuevo && !sucio)}
            title={puedeEditar ? undefined : 'Tu rol no permite editar fichas'}
          >
            {guardado.enCurso ? <Girador /> : null}
            {guardado.enCurso ? 'Guardando…' : nuevo ? 'Crear ficha' : sucio ? 'Guardar cambios' : 'Sin cambios'}
          </button>
        </div>
      </div>

      {error ? (
        <p className="pnl__aviso" role="alert">
          <Icon name="alert" size={17} stroke={1.7} />
          {error.message}
        </p>
      ) : null}

      <form className="editor" onSubmit={(e) => e.preventDefault()}>
        <fieldset className="stack" style={{ gap: 24, border: 0, padding: 0 }} disabled={!puedeEditar}>
          <div className="panel">
            <div className="panel__head">
              <h2 className="panel__titulo">Contenido</h2>
            </div>
            <div className="panel__cuerpo editor__campos">
              <Campo etiqueta="Nombre" error={guardado.detalles?.nombre}>
                <input type="text" placeholder="Nombre del sitio" {...campo('nombre')} />
              </Campo>

              <div className="grid grid--2" style={{ gap: 20 }}>
                <Campo etiqueta="Categoría" error={guardado.detalles?.categoriaId}>
                  <Desplegable
                    aria="Categoría"
                    valor={form.categoriaId}
                    marcador={categorias.cargando ? 'Cargando…' : 'Selecciona'}
                    opciones={(categorias.datos ?? []).map((c) => ({
                      valor: c.id,
                      texto: c.nombre,
                    }))}
                    alCambiar={(v) => poner('categoriaId', v)}
                  />
                </Campo>
                <Campo etiqueta="Comuna o corregimiento" error={guardado.detalles?.comuna}>
                  <input type="text" placeholder="Comuna 4 · Ditaires" {...campo('comuna')} />
                </Campo>
              </div>

              {/* Las reglas de calidad son de umbral: por debajo no suman
                  nada. Sin un contador a la vista, escribir media descripción
                  parece no servir de nada porque la barra no se mueve. */}
              <Campo
                etiqueta="Entradilla"
                nota={
                  <Umbral
                    valor={form.entradilla}
                    minimo={80}
                    puntos={8}
                    ayuda="Aparece en el mosaico y en la búsqueda. Máximo 180 caracteres."
                  />
                }
                error={guardado.detalles?.entradilla}
              >
                <textarea maxLength={180} style={{ minHeight: 100 }} {...campo('entradilla')} />
              </Campo>

              <Campo
                etiqueta="Descripción completa"
                nota={
                  <Umbral
                    valor={form.descripcionLarga}
                    minimo={400}
                    puntos={15}
                    ayuda="Cuenta la historia del sitio."
                  />
                }
                error={guardado.detalles?.descripcionLarga}
              >
                <textarea style={{ minHeight: 180 }} {...campo('descripcionLarga')} />
              </Campo>
            </div>
          </div>

          <div className="panel">
            <div className="panel__head">
              <h2 className="panel__titulo">Datos prácticos</h2>
            </div>
            <div className="panel__cuerpo editor__campos">
              <Campo etiqueta="Dirección" error={guardado.detalles?.direccion}>
                <input type="text" {...campo('direccion')} />
              </Campo>
              <div className="grid grid--2" style={{ gap: 20 }}>
                <Campo etiqueta="Teléfono" error={guardado.detalles?.telefono}>
                  <input type="tel" {...campo('telefono')} />
                </Campo>
                <Campo etiqueta="Correo" error={guardado.detalles?.correo}>
                  <input type="email" {...campo('correo')} />
                </Campo>
              </div>
              <Campo
                etiqueta="Sitio web"
                nota="Con o sin https://; el portal lo completa."
                error={guardado.detalles?.sitioWeb}
              >
                <input type="text" placeholder="ejemplo.com" {...campo('sitioWeb')} />
              </Campo>

              {/* Las redes salen en la ficha pública bajo «Redes sociales».
                  Se admite el usuario suelto o la dirección entera: el portal
                  se queda con el usuario y arma el enlace. */}
              <div className="grid grid--3" style={{ gap: 20 }}>
                <Campo etiqueta="Instagram" error={guardado.detalles?.redes}>
                  <input type="text" placeholder="@turismoitagui" {...campo('instagram')} />
                </Campo>
                <Campo etiqueta="Facebook">
                  <input type="text" placeholder="turismoitagui" {...campo('facebook')} />
                </Campo>
                <Campo etiqueta="WhatsApp" nota="Sin indicativo si es de Colombia.">
                  <input type="tel" placeholder="3234531280" {...campo('whatsapp')} />
                </Campo>
              </div>

              {/* Sin coordenadas el portal no puede trazar la ruta ni situar el
                  sitio en el mapa, así que son campos de la ficha, no un extra. */}
              <div className="grid grid--2" style={{ gap: 20 }}>
                <Campo
                  etiqueta="Latitud"
                  nota="Entre −90 y 90. Itagüí ronda 6,17."
                  error={guardado.detalles?.latitud}
                >
                  <input type="number" step="any" placeholder="6.1719" {...campo('latitud')} />
                </Campo>
                <Campo
                  etiqueta="Longitud"
                  nota="Entre −180 y 180. Itagüí ronda −75,61."
                  error={guardado.detalles?.longitud}
                >
                  <input type="number" step="any" placeholder="-75.6115" {...campo('longitud')} />
                </Campo>
              </div>

              <Campo
                etiqueta="Duración sugerida de la visita"
                nota="En minutos. Lo usa el planificador de recorridos."
                error={guardado.detalles?.duracionSugerida}
              >
                <input type="number" min={0} max={1440} {...campo('duracionSugerida')} />
              </Campo>

              {atributosDeCategoria.length ? (
                <div className="grid grid--2" style={{ gap: 20 }}>
                  {atributosDeCategoria.map((a) => (
                    <Campo key={a.clave} etiqueta={a.etiqueta}>
                      {a.tipo === 'select' ? (
                        <Desplegable
                          aria={a.etiqueta}
                          valor={form.atributos?.[a.clave] ?? ''}
                          marcador="Sin indicar"
                          opciones={a.opciones.map((o) => ({ valor: o, texto: o }))}
                          alCambiar={(v) => ponerAtributo(a.clave, v)}
                        />
                      ) : (
                        <input
                          type="text"
                          value={form.atributos?.[a.clave] ?? ''}
                          onChange={(e) => ponerAtributo(a.clave, e.target.value)}
                        />
                      )}
                    </Campo>
                  ))}
                </div>
              ) : null}
            </div>
          </div>

          <Horarios
            horarios={form.horarios}
            error={guardado.detalles?.horarios}
            alCambiar={(h) => poner('horarios', h)}
          />

          {!nuevo ? (
            <div className="panel">
              <div className="panel__head">
                <h2 className="panel__titulo">Fotografías</h2>
                <span className="t-small">
                  {fotosDeLaFicha.length} en la ficha
                  {form.imagenPortadaId ? '' : ' · sin portada'}
                </span>
              </div>
              <div className="panel__cuerpo">
                {fotosDeLaFicha.length ? (
                  <div className="medios" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
                    {fotosDeLaFicha.map((id) => {
                      const f = fotos[id]
                      const esPortada = form.imagenPortadaId === id
                      return (
                        <figure className="medio" key={id}>
                          <ImageSlot
                            src={api.archivo(f?.miniatura ?? f?.url)}
                            alt={f?.alt}
                            placeholder={f?.alt ?? 'Fotografía del sitio'}
                          />
                          <figcaption className="medio__pie">
                            {esPortada ? 'Portada' : f?.alt ? f.alt : 'Sin texto alternativo'}
                          </figcaption>
                          <div className="medio__acciones">
                            {!esPortada ? (
                              <button
                                type="button"
                                className="iconoBtn"
                                title="Usar como portada"
                                aria-label="Usar como portada"
                                onClick={() => hacerPortada(id)}
                              >
                                <Icon name="star" size={15} stroke={1.7} />
                              </button>
                            ) : null}
                            <button
                              type="button"
                              className="iconoBtn"
                              title="Quitar de la ficha"
                              aria-label="Quitar de la ficha"
                              onClick={() => quitarFoto(id)}
                            >
                              <Icon name="trash" size={15} stroke={1.7} />
                            </button>
                          </div>
                        </figure>
                      )
                    })}
                  </div>
                ) : (
                  <p className="t-small">
                    La ficha no tiene fotografías todavía. Con al menos cuatro, y una de portada,
                    sube diez puntos cada cosa en la calidad.
                  </p>
                )}

                <div className="pnl__acciones" style={{ marginTop: 18, justifyContent: 'flex-start' }}>
                  <button
                    type="button"
                    className="btn btn--ghost btn--sm"
                    onClick={() => setEligiendoFotos(true)}
                  >
                    <Icon name="image" size={16} stroke={1.7} />
                    Añadir del banco
                  </button>
                  <Link to="/admin/multimedia" className="btn btn--ghost btn--sm">
                    Ir a Multimedia
                  </Link>
                </div>

                <p className="t-small" style={{ marginTop: 14, fontSize: 13 }}>
                  Quitar una fotografía la saca de esta ficha; el archivo sigue en el banco y en las
                  demás fichas que lo usen. Para borrarlo del todo, ve a Multimedia.
                </p>
              </div>
            </div>
          ) : null}
        </fieldset>

        <aside className="stack" style={{ gap: 24 }}>
          {!nuevo && sitio.calidad ? (
            <Calidad calidad={sitio.calidad} estado={sitio.estado} sucio={sucio} />
          ) : null}

          <div className="panel">
            <div className="panel__head">
              <h2 className="panel__titulo">Publicación</h2>
            </div>
            <div className="panel__cuerpo editor__campos">
              {nuevo ? (
                <p className="t-small">
                  La ficha nace en borrador. Podrás publicarla cuando esté creada.
                </p>
              ) : (
                <>
                  <label className="campo">
                    <span className="campo__label">Estado</span>
                    <Desplegable
                      aria="Estado de la ficha"
                      valor={sitio.estado}
                      opciones={ESTADOS_SITIO.map((e) => ({ valor: e.valor, texto: e.texto }))}
                      alCambiar={cambiarEstado}
                      bloqueado={!puedePublicar || publicacion.enCurso}
                    />
                    {!puedePublicar ? (
                      <span className="campo__nota">
                        Tu rol no permite publicar ni archivar fichas.
                      </span>
                    ) : sucio ? (
                      <span className="campo__nota">
                        Guarda los cambios antes de publicar: el estado se decide sobre lo que hay
                        en el servidor, no sobre lo que ves aquí.
                      </span>
                    ) : null}
                  </label>

                  <div className="ajuste" style={{ paddingBottom: 0, borderBottom: 0 }}>
                    <span>
                      <span className="filaDato__titulo">Destacar en portada</span>
                      <span className="filaDato__texto">
                        Aparece en el mosaico de sitios destacados.
                      </span>
                    </span>
                    <button
                      type="button"
                      className={`interruptor ${form.destacado ? 'is-on' : ''}`}
                      aria-pressed={form.destacado}
                      aria-label="Destacar en portada"
                      onClick={() => poner('destacado', !form.destacado)}
                      disabled={!puedeEditar}
                    />
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="panel">
            <div className="panel__head">
              <h2 className="panel__titulo">Servicios</h2>
            </div>
            <div className="panel__cuerpo">
              <div className="ajuste">
                <span className="filaDato__titulo">Entrada libre</span>
                <button
                  type="button"
                  className={`interruptor ${form.entradaLibre ? 'is-on' : ''}`}
                  aria-pressed={form.entradaLibre}
                  aria-label="Entrada libre"
                  onClick={() => poner('entradaLibre', !form.entradaLibre)}
                  disabled={!puedeEditar}
                />
              </div>
              {SERVICIOS.map((s) => (
                <div className="ajuste" key={s.clave}>
                  <span className="filaDato__titulo">{s.texto}</span>
                  <button
                    type="button"
                    className={`interruptor ${form.servicios?.[s.clave] ? 'is-on' : ''}`}
                    aria-pressed={Boolean(form.servicios?.[s.clave])}
                    aria-label={s.texto}
                    onClick={() => alternarServicio(s.clave)}
                    disabled={!puedeEditar}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="panel">
            <div className="panel__head">
              <h2 className="panel__titulo">SEO</h2>
            </div>
            <div className="panel__cuerpo editor__campos">
              {/* Si se dejan vacíos, el servidor arma el título y la descripción
                  con el nombre y la entradilla. Se llenan sólo para afinar. */}
              <Campo
                etiqueta="Título"
                nota="Hasta 70 caracteres. Vacío: se usa el nombre del sitio."
                error={guardado.detalles?.seoTitulo}
              >
                <input type="text" maxLength={70} {...campo('seoTitulo')} />
              </Campo>
              <Campo
                etiqueta="Descripción"
                nota="Hasta 180 caracteres. Vacío: se usa la entradilla."
                error={guardado.detalles?.seoDescripcion}
              >
                <textarea maxLength={180} style={{ minHeight: 90 }} {...campo('seoDescripcion')} />
              </Campo>
            </div>
          </div>
        </aside>
      </form>

      {eligiendoFotos ? (
        <SelectorDeFotos
          yaElegidas={fotosDeLaFicha}
          carpeta="sitios"
          titulo="Añadir fotografías a la ficha"
          cerrar={() => setEligiendoFotos(false)}
          alElegir={anadirFotos}
        />
      ) : null}
    </div>
  )
}

/**
 * Qué le falta a la ficha para estar completa.
 *
 * El servidor devuelve los pendientes ordenados por cuánto suman, así que la
 * lista se pinta tal cual: lo primero es lo que más acerca a publicar.
 */
function Calidad({ calidad, estado, sucio }) {
  const publicable = calidad.puntaje >= 60

  return (
    <div className="panel">
      <div className="panel__head">
        <h2 className="panel__titulo">Calidad de la ficha</h2>
        <span className={`badge badge--${publicable ? 'verde' : 'amarillo'}`}>
          {calidad.puntaje} %
        </span>
      </div>
      <div className="panel__cuerpo">
        <div className="ranking__barra" style={{ marginBottom: 6 }}>
          <span
            className="ranking__relleno"
            style={{
              width: `${calidad.puntaje}%`,
              background: publicable ? 'var(--green)' : 'var(--yellow)',
            }}
          />
        </div>
        <p className="t-small" style={{ fontSize: 13, marginBottom: 18 }}>
          {calidad.texto}
          {publicable
            ? estado === 'PUBLICADO'
              ? ' · publicada'
              : ' · ya se puede publicar'
            : ` · hacen falta ${60 - calidad.puntaje} puntos para poder publicar`}
        </p>

        {/* Sin esto, escribir y ver la barra quieta parece un fallo: se
            recalcula en el servidor y sólo cambia al guardar. */}
        {sucio ? (
          <p className="t-small" style={{ fontSize: 13, marginBottom: 18, color: 'var(--blue)' }}>
            Tienes cambios sin guardar. Esta barra mide lo que hay en el servidor y se actualiza al
            guardar.
          </p>
        ) : null}

        {calidad.faltantes.length ? (
          <div className="ranking">
            {calidad.faltantes.map((f) => (
              <div className="ranking__fila" key={f.clave} style={{ gridTemplateColumns: '1fr auto' }}>
                <span>
                  <span className="tabla__principal">{f.titulo}</span>
                  <span className="tabla__nota">{f.texto}</span>
                </span>
                <span className="badge badge--gris">+{f.puntos}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="t-small">No falta nada: la ficha está completa.</p>
        )}

        {/* Cada regla es de todo o nada: media descripción vale cero. Ver lo
            ya conseguido explica por qué el porcentaje salta a tramos. */}
        {calidad.cumplidos.length ? (
          <details style={{ marginTop: 18 }}>
            <summary className="t-small" style={{ cursor: 'pointer' }}>
              {calidad.cumplidos.length} requisitos ya cumplidos
            </summary>
            <div className="ranking" style={{ marginTop: 8 }}>
              {calidad.cumplidos.map((c) => (
                <div
                  className="ranking__fila"
                  key={c.clave}
                  style={{ gridTemplateColumns: 'auto 1fr auto' }}
                >
                  <Icon name="checkCircle" size={16} stroke={1.8} style={{ color: 'var(--green)' }} />
                  <span className="t-small">{c.titulo}</span>
                  <span className="t-small">+{c.puntos}</span>
                </div>
              ))}
            </div>
          </details>
        ) : null}
      </div>
    </div>
  )
}

/**
 * Horarios de atención, un día por fila.
 *
 * Un día o está cerrado o trae las dos horas; el servidor rechaza los medios
 * llenos, así que marcar «cerrado» limpia las horas en vez de dejarlas ahí
 * esperando a fallar en el guardado.
 */
function Horarios({ horarios, error, alCambiar }) {
  const porDia = new Map(horarios.map((h) => [h.dia, h]))

  const cambiar = (dia, cambios) => {
    const actual = porDia.get(dia) ?? { dia, abre: '', cierra: '', cerrado: false }
    const siguiente = { ...actual, ...cambios }
    if (siguiente.cerrado) {
      siguiente.abre = null
      siguiente.cierra = null
    }
    const resto = horarios.filter((h) => h.dia !== dia)
    alCambiar([...resto, siguiente].sort((a, b) => a.dia - b.dia))
  }

  const quitar = (dia) => alCambiar(horarios.filter((h) => h.dia !== dia))

  const abiertos = horarios.filter((h) => !h.cerrado && h.abre && h.cierra).length

  return (
    <div className="panel">
      <div className="panel__head">
        <h2 className="panel__titulo">Horarios</h2>
        <span className="t-small">
          {horarios.length
            ? `${abiertos} ${abiertos === 1 ? 'día abierto' : 'días abiertos'}`
            : 'Sin cargar'}
        </span>
      </div>
      <div className="panel__cuerpo">
        <p className="t-small" style={{ marginBottom: 18 }}>
          Sin horarios el portal no puede decir si el sitio está abierto ahora. Los días que dejes
          en blanco se muestran como cerrados en la ficha.
        </p>

        <div className="horarios">
          {DIAS.map(({ dia, nombre }) => {
            const h = porDia.get(dia)
            const cerrado = Boolean(h?.cerrado)
            return (
              <div className="horarios__fila" key={dia}>
                <span className="horarios__dia">{nombre}</span>

                {cerrado ? (
                  <span className="horarios__cerrado">Cerrado todo el día</span>
                ) : (
                  <span className="horarios__franja">
                    <CampoHora
                      aria={`${nombre}: hora de apertura`}
                      valor={h?.abre ?? ''}
                      alCambiar={(v) => cambiar(dia, { abre: v })}
                    />
                    <span className="horarios__a">a</span>
                    <CampoHora
                      aria={`${nombre}: hora de cierre`}
                      valor={h?.cierra ?? ''}
                      alCambiar={(v) => cambiar(dia, { cierra: v })}
                    />
                  </span>
                )}

                <Casilla
                  marcada={cerrado}
                  alCambiar={(v) => cambiar(dia, { cerrado: v })}
                  etiqueta="Cerrado"
                  aria={`${nombre}: cerrado todo el día`}
                />

                <button
                  type="button"
                  className="iconoBtn"
                  onClick={() => quitar(dia)}
                  aria-label={`Vaciar el ${nombre.toLowerCase()}`}
                  title="Vaciar el día"
                  style={{ visibility: h ? 'visible' : 'hidden' }}
                >
                  <Icon name="close" size={15} stroke={2} />
                </button>
              </div>
            )
          })}
        </div>

        {error ? <span className="campo__error">{error}</span> : null}
      </div>
    </div>
  )
}

/**
 * Cuánto falta para que un campo de texto empiece a sumar en la calidad.
 *
 * Las reglas del servidor son de umbral —o llegas a los 400 caracteres o esa
 * regla vale cero—, y sin verlo escrito la barra de progreso parece rota:
 * escribes tres párrafos, guardas y no se mueve.
 *
 * Cuenta el texto sin etiquetas, igual que el servidor: la descripción llega
 * como HTML y `<p></p>` no es contenido.
 */
function Umbral({ valor, minimo, puntos, ayuda }) {
  const largo = String(valor ?? '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim().length
  const cumple = largo >= minimo

  return (
    <>
      {ayuda}{' '}
      <span style={{ color: cumple ? 'var(--green)' : undefined, fontWeight: cumple ? 600 : undefined }}>
        {cumple
          ? `${largo} caracteres · suma ${puntos} puntos de calidad`
          : `${largo} de ${minimo} caracteres para sumar ${puntos} puntos de calidad`}
      </span>
    </>
  )
}

function Campo({ etiqueta, nota, error, children }) {
  return (
    <label className="campo">
      <span className="campo__label">{etiqueta}</span>
      {children}
      {error ? (
        <span className="campo__error">{error}</span>
      ) : nota ? (
        <span className="campo__nota">{nota}</span>
      ) : null}
    </label>
  )
}
