import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import ImageSlot from '@/compartido/ui/ImageSlot.jsx'
import Icon from '@/compartido/ui/Icon.jsx'
import Desplegable from '@/compartido/ui/Desplegable.jsx'
import CampoFecha from '@/compartido/ui/CampoFecha.jsx'
import CampoHora from '@/compartido/ui/CampoHora.jsx'
import useConsulta from '@/compartido/datos/useConsulta.js'
import useAccion from '@/compartido/datos/useAccion.js'
import useSeo, { seoDePagina } from '@/compartido/datos/useSeo.js'
import { Bloque, Girador } from '@/estados/ui/Esqueleto.jsx'
import { listarCategorias } from '@/sitios/datos/sitios.js'
import { listarRecorridos, TODOS } from '@/recorridos/datos/recorridos.js'
import useMiRecorrido from '../datos/MiRecorridoContexto.jsx'
import BuscarPlan from './BuscarPlan.jsx'
import {
  generarPlan,
  DURACIONES,
  COMPANIAS,
  MODOS,
  PREFERENCIAS,
  PASOS,
} from '../datos/planeacion.js'
import '../estilos/planea-visita.css'
import '@/sitios/estilos/mosaico.css'

/// La visita se planea para hoy salvo que se diga otra cosa.
const hoyISO = () => new Date().toISOString().slice(0, 10)

const FORMULARIO_INICIAL = {
  fecha: hoyISO(),
  duracion: 'MEDIO_DIA',
  horaInicio: '09:00',
  compania: 'PAREJA',
  intereses: [],
  preferencias: [],
  modo: 'PIE',
}

/**
 * 11 Planea tu visita.
 *
 * El plan lo arma el servidor: es quien tiene la matriz de distancias, los
 * horarios de cada sitio y el algoritmo que encaja las paradas en el tiempo
 * disponible. Aquí sólo se recogen las respuestas y se muestra lo que devuelve,
 * avisos incluidos —sobre todo los avisos, que son donde el plan admite que no
 * pudo cumplir algo que se le pidió.
 */
export default function PlaneaVisita() {
  const [paso, setPaso] = useState(0)
  const [form, setForm] = useState(FORMULARIO_INICIAL)
  const navegar = useNavigate()
  const { adoptarPlan } = useMiRecorrido()

  useSeo(
    useMemo(
      () =>
        seoDePagina({
          titulo: 'Planea tu visita a Itagüí',
          descripcion:
            'Arma un itinerario a tu medida: dinos cuándo vienes, con quién y qué te interesa.',
          ruta: '/planea',
        }),
      [],
    ),
  )

  const categorias = useConsulta(listarCategorias, [])
  const recorridos = useConsulta(
    useMemo(() => (senal) => listarRecorridos(TODOS.valor, senal), []),
    [],
  )

  const plan = useAccion(generarPlan)
  const resultado = plan.resultado

  /**
   * Hasta dónde se puede avanzar.
   *
   * El tercer paso no es un formulario: son las paradas que devolvió el
   * servidor. Antes de generar no hay nada que enseñar ahí, así que la pestaña
   * está cerrada; los dos primeros se pueden recorrer en cualquier orden porque
   * todas sus respuestas vienen con un valor por defecto.
   */
  const ultimoPaso = resultado ? PASOS.length - 1 : PASOS.length - 2
  const irA = (indice) => setPaso(Math.min(Math.max(indice, 0), ultimoPaso))

  const alternar = (campo, valor) =>
    setForm((f) => ({
      ...f,
      [campo]: f[campo].includes(valor)
        ? f[campo].filter((v) => v !== valor)
        : [...f[campo], valor],
    }))

  const generar = async () => {
    const armado = await plan.ejecutar({
      fecha: form.fecha,
      duracionMinutos: DURACIONES.find((d) => d.id === form.duracion)?.minutos ?? 240,
      horaInicio: form.horaInicio,
      compania: form.compania,
      intereses: form.intereses,
      modo: form.modo,
      preferencias: Object.fromEntries(form.preferencias.map((p) => [p, true])),
    })

    /// El plan generado pasa a ser «Mi recorrido»: es el mismo objeto.
    if (armado) {
      adoptarPlan(armado)
      /// Generar es lo que abre el último paso: se entra a ver el resultado.
      setPaso(PASOS.length - 1)
    }
  }

  const empezarDeCero = () => {
    setForm(FORMULARIO_INICIAL)
    setPaso(0)
    plan.limpiar()
  }

  const abrirPlan = () => {
    if (resultado?.codigo) navegar(`/mi-recorrido/${resultado.codigo}`)
  }

  return (
    <div className="page">
      <section className="shell page-head">
        <p className="t-eyebrow" style={{ marginBottom: 14 }}>
          Planea tu visita
        </p>
        <div className="cabecera">
          <h1 className="t-h1">Arma tu propio recorrido</h1>
          <p className="t-sub" style={{ lineHeight: 1.65, marginBottom: 10 }}>
            Dinos cuándo vienes, con quién y qué te interesa. Encadenamos las paradas en el orden
            más corto, calculamos tiempos reales y te devolvemos un plan que puedes compartir.
          </p>
        </div>

        <ol className="pasosBar">
          {PASOS.map((p, i) => (
            <li key={p}>
              <button
                type="button"
                className={`pasosBar__paso ${i === paso ? 'is-activo' : ''} ${
                  i < paso ? 'is-hecho' : ''
                }`}
                onClick={() => irA(i)}
                disabled={i > ultimoPaso}
                aria-current={i === paso ? 'step' : undefined}
              >
                <span className="pasosBar__n">
                  {i < paso ? <Icon name="check" size={14} stroke={2.4} /> : i + 1}
                </span>
                {p}
              </button>
            </li>
          ))}
        </ol>
      </section>

      <section className="shell" style={{ paddingTop: 40 }}>
        <div className="planea">
          {/* Sólo se monta el paso en curso. Dejar los tres en el árbol y
              limitarse a atenuarlos —como estaba— deja el formulario entero
              alcanzable con el ratón y con el tabulador: entonces no hay pasos,
              hay una página larga con tres títulos. */}
          <form className="planea__form" onSubmit={(e) => e.preventDefault()}>
            {paso === 0 ? <PasoCuando form={form} setForm={setForm} /> : null}
            {paso === 1 ? (
              <PasoIntereses form={form} alternar={alternar} categorias={categorias} />
            ) : null}
            {paso === 2 && resultado ? <PasoParadas resultado={resultado} /> : null}

            <div className="formAcciones">
              {paso > 0 ? (
                <button type="button" className="btn btn--ghost" onClick={() => irA(paso - 1)}>
                  <Icon name="chevronLeft" size={17} stroke={1.8} />
                  Atrás
                </button>
              ) : null}

              {paso === 0 ? (
                <button type="button" className="btn btn--green" onClick={() => irA(1)}>
                  Continuar <Icon name="arrowRight" size={17} stroke={1.8} />
                </button>
              ) : paso === 1 ? (
                <button
                  type="button"
                  className="btn btn--green"
                  onClick={generar}
                  disabled={plan.enCurso}
                >
                  {plan.enCurso ? <Girador /> : null}
                  {plan.enCurso ? 'Armando el plan…' : 'Generar mi recorrido'}
                </button>
              ) : (
                <>
                  <button type="button" className="btn btn--green" onClick={abrirPlan}>
                    Abrir mi recorrido <Icon name="arrowRight" size={17} stroke={1.8} />
                  </button>
                  {/* Cambiar una respuesta y volver es lo normal; rehacer el
                      plan con lo que haya ahora no debería obligar a repetir
                      todo el formulario. */}
                  <button
                    type="button"
                    className="btn btn--ghost"
                    onClick={generar}
                    disabled={plan.enCurso}
                  >
                    {plan.enCurso ? <Girador /> : null}
                    {plan.enCurso ? 'Armando el plan…' : 'Volver a generar'}
                  </button>
                </>
              )}

              <button type="button" className="btn btn--ghost" onClick={empezarDeCero}>
                Empezar de cero
              </button>
            </div>

            {plan.error ? (
              <p className="t-small" role="alert" style={{ marginTop: 16, color: '#b3261e' }}>
                {plan.error.message}
              </p>
            ) : null}
          </form>

          {/* Resumen del plan */}
          <aside className="aside">
            <div className="asideCard">
              <div className="planResumen__head">
                <p className="asideCard__titulo" style={{ margin: 0 }}>
                  Tu plan
                </p>
                {resultado ? (
                  <span className="pill pill--quiet">{resultado.totales.paradas} paradas</span>
                ) : null}
              </div>

              {plan.enCurso ? (
                <Bloque alto={280} radio={14} />
              ) : resultado ? (
                <>
                  <ol className="planLista">
                    {resultado.paradas.map((p) => (
                      <li className="planLista__fila" key={p.sitio.slug}>
                        <span className="planLista__n">{p.orden}</span>
                        <span>
                          <span className="planLista__titulo">{p.sitio.nombre}</span>
                          <span className="t-small">{p.horaLlegadaTexto}</span>
                        </span>
                      </li>
                    ))}
                  </ol>

                  <div className="planTotales">
                    <Total etiqueta="Duración" valor={resultado.totales.duracionTexto} />
                    <Total etiqueta="Distancia" valor={resultado.totales.distanciaTexto} />
                    <Total etiqueta="Costo" valor={resultado.totales.costoTexto} />
                  </div>

                  {/* Los avisos son lo que el plan no pudo cumplir. Esconderlos
                      dejaría a alguien esperando un almuerzo que no está. */}
                  {resultado.avisos?.length ? (
                    <ul className="planAvisos">
                      {resultado.avisos.map((a) => (
                        <li key={a.mensaje}>
                          <Icon name="info" size={15} stroke={1.7} />
                          {a.mensaje}
                        </li>
                      ))}
                    </ul>
                  ) : null}

                  <button
                    type="button"
                    className="btn btn--green btn--block"
                    style={{ height: 54 }}
                    onClick={abrirPlan}
                  >
                    <Icon name="arrowRight" size={18} stroke={1.7} />
                    Abrir mi recorrido
                  </button>
                  <p className="t-small" style={{ marginTop: 12, textAlign: 'center' }}>
                    Código {resultado.codigo} · guárdalo para volver a abrirlo
                  </p>
                </>
              ) : (
                <p className="t-small">Completa los pasos para generar tu itinerario.</p>
              )}
            </div>

            {/* Quien ya armó un plan en otra visita llega aquí buscándolo, no a
                empezar otro. Se ofrece siempre menos cuando acaba de generarlo,
                que es el único momento en que el código ya está en pantalla. */}
            {resultado ? null : <BuscarPlan />}
          </aside>
        </div>
      </section>

      {/* ── Recorridos ya armados ──────────────────────────────────────── */}
      <section className="shell section">
        <h2 className="t-h2" style={{ marginBottom: 40 }}>
          O empieza con uno ya armado
        </h2>
        <div className="grid grid--3">
          {recorridos.cargando
            ? Array.from({ length: 3 }, (_, i) => <Bloque key={i} alto={260} radio={24} />)
            : (recorridos.datos?.datos ?? []).slice(0, 3).map((r) => (
                <Link
                  key={r.slug}
                  to={`/recorridos/${r.slug}`}
                  className="hc tile tile--media planRec"
                >
                  <div className="hi tile__foto">
                    <ImageSlot
                      src={r.imagen?.url}
                      alt={r.imagen?.alt}
                      placeholder={`Foto: ${r.nombre}`}
                    />
                  </div>
                  <div className="tile__velo" />
                  <div className="tile__pie">
                    <div>
                      <span className="pill tile__pill">
                        {r.tipoTexto} · {r.duracionTexto}
                      </span>
                      <p className="tile__nombre" style={{ fontSize: 24, lineHeight: 1.08 }}>
                        {r.nombre}
                      </p>
                    </div>
                  </div>
                </Link>
              ))}
        </div>
      </section>
    </div>
  )
}

/** Paso 1 — cuándo vienes, con quién y cómo te mueves. */
function PasoCuando({ form, setForm }) {
  return (
    <fieldset className="bloque">
      <legend className="bloque__titulo">¿Cuándo vienes?</legend>
      <div className="grid grid--2" style={{ gap: 20 }}>
        <label className="campo">
          <span className="campo__label">Fecha de llegada</span>
          <CampoFecha
            aria="Fecha de llegada"
            valor={form.fecha}
            minimo={hoyISO()}
            alCambiar={(v) => setForm((f) => ({ ...f, fecha: v }))}
          />
        </label>
        <label className="campo">
          <span className="campo__label">Hora de inicio</span>
          <CampoHora
            aria="Hora de inicio"
            compacto={false}
            valor={form.horaInicio}
            alCambiar={(v) => setForm((f) => ({ ...f, horaInicio: v }))}
          />
        </label>
      </div>

      <label className="campo" style={{ marginTop: 20 }}>
        <span className="campo__label">Cuánto tiempo tienes</span>
        <Desplegable
          aria="Cuánto tiempo tienes"
          valor={form.duracion}
          opciones={DURACIONES.map((d) => ({ valor: d.id, texto: d.texto }))}
          alCambiar={(v) => setForm((f) => ({ ...f, duracion: v }))}
        />
      </label>

      <p className="bloque__sub">¿Con quién?</p>
      <div className="opciones">
        {COMPANIAS.map((c) => (
          <button
            key={c.id}
            type="button"
            className={`opcion ${form.compania === c.id ? 'is-activo' : ''}`}
            aria-pressed={form.compania === c.id}
            onClick={() => setForm((f) => ({ ...f, compania: c.id }))}
          >
            <Icon name={c.icono} size={22} stroke={1.6} />
            <span className="opcion__label">{c.texto}</span>
          </button>
        ))}
      </div>

      <p className="bloque__sub">¿Cómo te mueves?</p>
      <div className="opciones" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
        {MODOS.map((m) => (
          <button
            key={m.id}
            type="button"
            className={`opcion ${form.modo === m.id ? 'is-activo' : ''}`}
            aria-pressed={form.modo === m.id}
            onClick={() => setForm((f) => ({ ...f, modo: m.id }))}
          >
            <Icon name={m.icono} size={22} stroke={1.6} />
            <span className="opcion__label">{m.texto}</span>
          </button>
        ))}
      </div>
    </fieldset>
  )
}

/** Paso 2 — categorías que interesan y preferencias del algoritmo. */
function PasoIntereses({ form, alternar, categorias }) {
  return (
    <fieldset className="bloque">
      <legend className="bloque__titulo">¿Qué te interesa?</legend>
      {categorias.cargando ? (
        <Bloque alto={110} radio={14} />
      ) : (
        <div className="chips">
          {(categorias.datos ?? []).map((c) => (
            <button
              key={c.slug}
              type="button"
              className={`chip ${form.intereses.includes(c.slug) ? 'is-activo' : ''}`}
              aria-pressed={form.intereses.includes(c.slug)}
              onClick={() => alternar('intereses', c.slug)}
            >
              <Icon name={c.icono} size={15} stroke={1.6} />
              {c.nombre}
            </button>
          ))}
        </div>
      )}

      <p className="bloque__sub">Preferencias</p>
      <div className="preferencias">
        {PREFERENCIAS.map((p) => (
          <label className="pref" key={p.id}>
            <input
              type="checkbox"
              checked={form.preferencias.includes(p.id)}
              onChange={() => alternar('preferencias', p.id)}
            />
            <span>
              <span className="pref__titulo">{p.titulo}</span>
              <span className="pref__nota">{p.nota}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

/** Paso 3 — las paradas que devolvió el servidor. No es un formulario. */
function PasoParadas({ resultado }) {
  return (
    <fieldset className="bloque">
      <legend className="bloque__titulo">Tus paradas</legend>
      <p className="t-small" style={{ marginBottom: 20 }}>
        Este es el orden más corto que encontramos. Puedes reordenarlo y quitar paradas desde «Mi
        recorrido».
      </p>
      <ol className="paradasEdit">
        {resultado.paradas.map((p) => (
          <li className="paradaEdit" key={p.sitio.slug}>
            <span className="paradaEdit__n">{p.orden}</span>
            <span className="paradaEdit__texto">
              <Link to={`/sitios/${p.sitio.slug}`} className="paradaEdit__titulo">
                {p.sitio.nombre}
              </Link>
              <span className="t-small">
                {p.horaLlegadaTexto} · {p.minutosEstancia} min
                {p.desdeAnterior ? ` · ${p.desdeAnterior.texto} a pie` : ''}
              </span>
            </span>
          </li>
        ))}
      </ol>
    </fieldset>
  )
}

function Total({ etiqueta, valor }) {
  return (
    <span className="dato">
      <span className="dato__label">{etiqueta}</span>
      <span className="dato__valor">{valor}</span>
    </span>
  )
}
