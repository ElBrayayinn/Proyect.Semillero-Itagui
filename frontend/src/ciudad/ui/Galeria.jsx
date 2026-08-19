import { useCallback, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'

import ImageSlot from '@/compartido/ui/ImageSlot.jsx'
import Icon from '@/compartido/ui/Icon.jsx'
import useConsulta from '@/compartido/datos/useConsulta.js'
import useAccion from '@/compartido/datos/useAccion.js'
import useSeo, { seoDePagina } from '@/compartido/datos/useSeo.js'
import { Bloque, Girador, Pildora } from '@/estados/ui/Esqueleto.jsx'
import ErrorCarga from '@/estados/ui/ErrorCarga.jsx'
import { listarFotos, enviarAporte } from '../datos/ciudad.js'
import '../estilos/galeria.css'

const POR_PAGINA = 24
const TODO = 'todo'

/**
 * Ritmo del mosaico en columnas. La altura de cada hueco es maquetación pura y
 * no un dato de la fotografía: la API sí devuelve el ancho y el alto reales,
 * pero respetarlos dejaría columnas dentadas de alturas muy dispares.
 */
const ALTURAS = [420, 300, 340, 260, 380, 300, 340, 260, 400, 300, 320, 280]

/**
 * Qué se lee bajo la fotografía.
 *
 * El texto alternativo lo escribe quien sube la foto y puede venir vacío. Antes
 * que dejar el pie en blanco se cae a la categoría, que sí está siempre, y de
 * ahí a un rótulo genérico: el hueco tiene que decir algo, tanto en pantalla
 * como para quien navega con lector.
 */
function pieDeFoto(foto) {
  if (foto.alt) return foto.alt
  if (foto.categoria) return `${foto.categoria.charAt(0).toUpperCase()}${foto.categoria.slice(1)}`
  return 'Fotografía del banco municipal'
}

/** 15 Galería — banco de imágenes del municipio. */
export default function Galeria() {
  const [parametros, setParametros] = useSearchParams()
  const categoria = parametros.get('categoria') ?? TODO
  const [paginas, setPaginas] = useState(1)

  useSeo(
    useMemo(
      () =>
        seoDePagina({
          titulo: 'Galería de Itagüí',
          descripcion:
            'Banco de imágenes del municipio, de uso libre citando la fuente: paisaje, patrimonio, eventos y vida de barrio.',
          ruta: '/galeria',
        }),
      [],
    ),
  )

  const consulta = useConsulta(
    useCallback(
      (senal) =>
        listarFotos(
          {
            categoria: categoria === TODO ? undefined : categoria,
            limite: POR_PAGINA * paginas,
          },
          senal,
        ),
      [categoria, paginas],
    ),
    [categoria, paginas],
  )

  const fotos = consulta.datos?.datos ?? []
  const total = consulta.datos?.paginacion?.total ?? 0

  // Los filtros son las categorías que de verdad tienen fotos, con su conteo.
  // Una lista fija ofrecería pestañas que no devuelven nada.
  const filtros = [
    { valor: TODO, texto: 'Todo', total },
    ...(consulta.datos?.filtros?.categorias ?? []).map((c) => ({
      valor: c.categoria,
      texto: `${c.categoria.charAt(0).toUpperCase()}${c.categoria.slice(1)}`,
      total: c.total,
    })),
  ]

  const cambiar = (valor) => {
    const siguientes = new URLSearchParams(parametros)
    if (valor === TODO) siguientes.delete('categoria')
    else siguientes.set('categoria', valor)
    setParametros(siguientes)
    setPaginas(1)
  }

  if (consulta.error) {
    return (
      <div className="page">
        <ErrorCarga error={consulta.error} recargar={consulta.recargar} />
      </div>
    )
  }

  return (
    <div className="page">
      <section className="shell page-head">
        <p className="t-eyebrow" style={{ marginBottom: 14 }}>
          Galería
        </p>
        <div className="cabecera">
          <h1 className="t-h1">Itagüí en fotografías</h1>
          <p className="t-sub" style={{ lineHeight: 1.65, marginBottom: 10 }}>
            {consulta.cargando
              ? 'Cargando el banco de imágenes del municipio.'
              : `${total} ${total === 1 ? 'imagen' : 'imágenes'} del banco municipal, tomadas por el equipo de comunicaciones y por fotógrafos del municipio. Uso libre citando la fuente.`}
          </p>
        </div>
        <div className="chips" style={{ gap: 10, marginTop: 56 }}>
          {filtros.map((f) => (
            <button
              key={f.valor}
              type="button"
              className={`chip ${categoria === f.valor ? 'is-activo' : ''}`}
              aria-pressed={categoria === f.valor}
              onClick={() => cambiar(f.valor)}
            >
              {f.texto}
              {f.total ? ` · ${f.total}` : ''}
            </button>
          ))}
          <Pildora texto="Filtrando…" visible={consulta.refrescando} />
        </div>
      </section>

      <section className="shell" aria-busy={consulta.cargando} style={{ paddingTop: 40 }}>
        {consulta.cargando ? (
          <div className="galeria">
            {ALTURAS.map((alto, i) => (
              <Bloque key={i} alto={alto} radio={18} />
            ))}
          </div>
        ) : fotos.length ? (
          <>
            <div className={`galeria transicion ${consulta.refrescando ? 'transicion--fuera' : ''}`}>
              {fotos.map((f, i) => (
                <figure className="galeria__item" key={f.id} style={{ height: ALTURAS[i % ALTURAS.length] }}>
                  {/* El texto alternativo es opcional en el banco: una foto sin
                      describir se pinta igual, con el pie de la categoría. */}
                  <ImageSlot src={f.url} alt={f.alt ?? undefined} placeholder={pieDeFoto(f)} />
                  <div className="galeria__velo" />
                  <figcaption className="galeria__pie">
                    {pieDeFoto(f)}
                    {/* El crédito no es decoración: la licencia de uso libre lo
                        exige, y quien descargue la foto tiene que verlo aquí. */}
                    {f.credito ? <span className="galeria__credito">{f.credito}</span> : null}
                  </figcaption>
                  {f.kitPrensa ? <span className="galeria__kit">Kit de prensa</span> : null}
                </figure>
              ))}
            </div>

            {fotos.length < total ? (
              <div className="row" style={{ justifyContent: 'center', marginTop: 48 }}>
                <button
                  type="button"
                  className="btn btn--ghost"
                  style={{ height: 54, padding: '0 34px' }}
                  onClick={() => setPaginas((p) => p + 1)}
                  disabled={consulta.refrescando}
                >
                  Cargar más fotografías
                </button>
              </div>
            ) : null}
          </>
        ) : (
          <div className="vacio">
            <Icon name="image" size={64} stroke={1} style={{ color: 'var(--blue)' }} />
            <p className="vacio__titulo">Sin fotografías en esta categoría</p>
            <div className="vacio__acciones">
              <button type="button" className="btn btn--green" onClick={() => cambiar(TODO)}>
                Ver toda la galería
              </button>
            </div>
          </div>
        )}
      </section>

      <Aporte />
    </div>
  )
}

/**
 * Envío ciudadano de fotografías.
 *
 * Se dice sin rodeos que pasa por moderación y que la foto queda de uso libre:
 * son las dos cosas que la persona necesita saber *antes* de subirla, no
 * después de haberla cedido.
 */
function Aporte() {
  const [abierto, setAbierto] = useState(false)
  const [form, setForm] = useState({
    nombreAutor: '',
    correoAutor: '',
    mensaje: '',
    aceptaTratamientoDatos: false,
  })
  const [fotos, setFotos] = useState([])

  const envio = useAccion(enviarAporte)

  const campo = (clave) => ({
    value: form[clave],
    onChange: (e) => setForm((f) => ({ ...f, [clave]: e.target.value })),
    'aria-invalid': Boolean(envio.detalles?.[clave]) || undefined,
  })

  const enviar = async (evento) => {
    evento.preventDefault()
    if (await envio.ejecutar(form, fotos)) {
      setForm({ nombreAutor: '', correoAutor: '', mensaje: '', aceptaTratamientoDatos: false })
      setFotos([])
    }
  }

  if (envio.resultado) {
    return (
      <section className="shell section">
        <div className="vacio">
          <Icon name="checkCircle" size={64} stroke={1.2} style={{ color: 'var(--green)' }} />
          <p className="vacio__titulo">Recibimos tus fotografías</p>
          <p className="t-small" style={{ fontSize: 16, maxWidth: '52ch' }}>
            {envio.resultado.mensaje ??
              'El equipo de comunicaciones las revisa antes de publicarlas en el banco. Te escribimos al correo con la decisión.'}
          </p>
          <div className="vacio__acciones">
            <button type="button" className="btn btn--ghost" onClick={() => envio.limpiar()}>
              Enviar otras
            </button>
          </div>
        </div>
      </section>
    )
  }

  return (
    <section className="shell section">
      <div className="cabecera" style={{ marginBottom: 28 }}>
        <h2 className="t-h2">¿Tienes fotos de Itagüí?</h2>
        <p className="t-sub" style={{ lineHeight: 1.65 }}>
          Puedes proponerlas para el banco municipal. El equipo de comunicaciones las revisa antes
          de publicarlas, y si entran se publican con tu crédito y bajo la misma licencia de uso
          libre que el resto de la galería.
        </p>
      </div>

      {!abierto ? (
        <button type="button" className="btn btn--green" onClick={() => setAbierto(true)}>
          <Icon name="upload" size={18} stroke={1.7} />
          Enviar fotografías
        </button>
      ) : (
        <form className="stack" style={{ gap: 20, maxWidth: 680 }} onSubmit={enviar} noValidate>
          {envio.error ? (
            <div className="avisoError" role="alert" style={{ marginTop: 0 }}>
              <Icon name="alert" size={18} stroke={1.7} />
              <div>
                <p style={{ margin: 0, fontWeight: 600 }}>{envio.error.message}</p>
                {envio.detalles ? (
                  <ul className="avisoError__lista">
                    {Object.entries(envio.detalles).map(([clave, texto]) => (
                      <li key={clave}>{texto}</li>
                    ))}
                  </ul>
                ) : null}
              </div>
            </div>
          ) : null}

          <div className="grid grid--2" style={{ gap: 20 }}>
            <label className="campo">
              <span className="campo__label">Tu nombre</span>
              <input type="text" required placeholder="Nombre y apellidos" {...campo('nombreAutor')} />
              {envio.detalles?.nombreAutor ? (
                <span className="campo__error">{envio.detalles.nombreAutor}</span>
              ) : (
                <span className="campo__nota">Es el crédito con el que se publicaría.</span>
              )}
            </label>
            <label className="campo">
              <span className="campo__label">Tu correo</span>
              <input type="email" required placeholder="tu@correo.com" {...campo('correoAutor')} />
              {envio.detalles?.correoAutor ? (
                <span className="campo__error">{envio.detalles.correoAutor}</span>
              ) : null}
            </label>
          </div>

          <label className="campo">
            <span className="campo__label">Dónde y cuándo se tomaron (opcional)</span>
            <textarea
              style={{ minHeight: 90 }}
              placeholder="Parque Ditaires, amanecer de un domingo de julio."
              {...campo('mensaje')}
            />
          </label>

          <div className="zonaCarga">
            <Icon name="upload" size={26} stroke={1.5} style={{ color: 'var(--blue)' }} />
            <p className="zonaCarga__titulo">
              {fotos.length
                ? `${fotos.length} ${fotos.length === 1 ? 'fotografía elegida' : 'fotografías elegidas'}`
                : 'Elige tus fotografías'}
            </p>
            <p className="t-small">
              {fotos.length ? fotos.map((f) => f.name).join(', ') : 'Hasta diez imágenes.'}
            </p>
            <input
              type="file"
              multiple
              accept="image/*"
              className="zonaCarga__input"
              onChange={(e) => setFotos(Array.from(e.target.files ?? []).slice(0, 10))}
            />
          </div>

          <label className="pref">
            <input
              type="checkbox"
              checked={form.aceptaTratamientoDatos}
              onChange={(e) =>
                setForm((f) => ({ ...f, aceptaTratamientoDatos: e.target.checked }))
              }
            />
            <span>
              <span className="pref__titulo">
                Son mías y autorizo su publicación y el tratamiento de mis datos
              </span>
              <span className="pref__nota">
                Según la política de privacidad de la Alcaldía de Itagüí y la Ley 1581 de 2012.
              </span>
              {envio.detalles?.aceptaTratamientoDatos ? (
                <span className="campo__error">{envio.detalles.aceptaTratamientoDatos}</span>
              ) : null}
            </span>
          </label>

          <div className="row" style={{ gap: 12 }}>
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => setAbierto(false)}
              disabled={envio.enCurso}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="btn btn--green"
              disabled={envio.enCurso || !fotos.length}
            >
              {envio.enCurso ? <Girador /> : null}
              {envio.enCurso ? 'Enviando…' : 'Enviar fotografías'}
            </button>
          </div>
        </form>
      )}
    </section>
  )
}
