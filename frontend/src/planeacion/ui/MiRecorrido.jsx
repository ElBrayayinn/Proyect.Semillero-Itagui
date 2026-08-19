import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'

import ImageSlot from '@/compartido/ui/ImageSlot.jsx'
import Icon from '@/compartido/ui/Icon.jsx'
import useConsulta from '@/compartido/datos/useConsulta.js'
import useAccion from '@/compartido/datos/useAccion.js'
import useSeo, { seoDePagina } from '@/compartido/datos/useSeo.js'
import { Bloque } from '@/estados/ui/Esqueleto.jsx'
import ErrorCarga from '@/estados/ui/ErrorCarga.jsx'
import useMiRecorrido from '../datos/MiRecorridoContexto.jsx'
import BuscarPlan from './BuscarPlan.jsx'
import {
  obtenerPlan,
  actualizarPlan,
  urlPdfDelPlan,
  registrarDescarga,
} from '../datos/planeacion.js'
import '../estilos/mi-recorrido.css'
import '@/busqueda/estilos/buscar.css'

/**
 * 23 Mi recorrido.
 *
 * Hay dos formas de llegar aquí y son distintas de verdad:
 *
 *  · **Con código en la URL** (`/mi-recorrido/AB12CD34`) el plan vive en el
 *    servidor: trae horas calculadas, distancias reales y se puede compartir.
 *    Reordenar recalcula contra la API.
 *  · **Sin código**, lo que hay es la lista de paradas que este navegador fue
 *    marcando desde las fichas. No tiene horas porque nadie las ha calculado
 *    todavía; el camino a tenerlas es el planificador.
 *
 * Fingir que ambos son lo mismo obligaría a inventar horas, que es justo lo que
 * el diseño prohíbe.
 */
export default function MiRecorrido() {
  const { codigo: codigoUrl } = useParams()
  const local = useMiRecorrido()

  /// Si no viene código en la URL, se usa el del último plan de este navegador.
  const codigo = codigoUrl ?? local.codigo

  useSeo(
    useMemo(
      () =>
        seoDePagina({
          titulo: 'Mi recorrido',
          descripcion: 'Tu plan de visita a Itagüí: paradas, tiempos y ruta.',
          ruta: '/mi-recorrido',
          /// Un plan es de quien lo armó: no tiene por qué salir en un buscador.
          indexable: false,
        }),
      [],
    ),
  )

  const consulta = useConsulta(
    useCallback((senal) => obtenerPlan(codigo, senal), [codigo]),
    [codigo],
    { activo: Boolean(codigo) },
  )

  const plan = consulta.datos
  const { adoptarPlan } = local

  /// El plan del servidor manda sobre lo que hubiera en este navegador.
  useEffect(() => {
    if (plan) adoptarPlan(plan)
  }, [plan, adoptarPlan])

  if (codigo && consulta.error) {
    return (
      <div className="page">
        <ErrorCarga
          error={consulta.error}
          recargar={consulta.recargar}
          volverA="/planea"
          textoVolver="Armar un plan nuevo"
        />
      </div>
    )
  }

  return (
    <div className="page">
      <section className="shell page-head">
        <p className="t-eyebrow" style={{ marginBottom: 14 }}>
          Mi recorrido
        </p>
        <div className="cabecera">
          <h1 className="t-h1">{plan ? 'Tu plan de visita' : 'Tus paradas guardadas'}</h1>
          <p className="t-sub" style={{ lineHeight: 1.65, marginBottom: 10 }}>
            {plan
              ? 'Reordena las paradas y comparte el enlace con quien te acompaña. Los tiempos se recalculan solos.'
              : 'Las paradas que has ido marcando desde las fichas. Pasa por el planificador para ponerles hora y ruta.'}
          </p>
        </div>
      </section>

      <section className="shell" aria-busy={consulta.cargando} style={{ paddingTop: 56 }}>
        {consulta.cargando ? (
          <Bloque alto={480} radio={20} />
        ) : plan ? (
          <PlanDelServidor plan={plan} recargar={consulta.recargar} />
        ) : (
          <PlanLocal />
        )}
      </section>
    </div>
  )
}

/** Plan guardado en el servidor: con horas, distancias y enlace compartible. */
function PlanDelServidor({ plan, recargar }) {
  const [orden, setOrden] = useState(plan.paradas)
  const guardar = useAccion(actualizarPlan)
  const [copiado, setCopiado] = useState(false)

  useEffect(() => setOrden(plan.paradas), [plan.paradas])

  const aplicar = async (nuevas) => {
    setOrden(nuevas)
    // Se pinta el orden nuevo antes de que responda el servidor y luego se
    // recarga con lo que él calculó: las horas cambian con cada movimiento y
    // sólo él sabe cuáles son.
    const respuesta = await guardar.ejecutar(plan.codigo, {
      paradas: nuevas.map((p) => ({ sitioId: p.sitioId, minutosEstancia: p.minutosEstancia })),
    })
    if (respuesta) recargar()
  }

  const mover = (i, delta) => {
    const j = i + delta
    if (j < 0 || j >= orden.length) return
    const copia = [...orden]
    ;[copia[i], copia[j]] = [copia[j], copia[i]]
    aplicar(copia)
  }

  const quitar = (i) => {
    if (orden.length <= 1) return
    aplicar(orden.filter((_, k) => k !== i))
  }

  const compartir = async () => {
    const enlace = `${window.location.origin}/mi-recorrido/${plan.codigo}`
    try {
      if (navigator.share) await navigator.share({ title: 'Mi recorrido por Itagüí', url: enlace })
      else await navigator.clipboard.writeText(enlace)
      setCopiado(true)
    } catch {
      /// Cancelar el diálogo de compartir no es un error que haya que anunciar.
    }
  }

  return (
    <div className="miRec">
      <div>
        <ol className={`stack transicion ${guardar.enCurso ? 'transicion--fuera' : ''}`} style={{ gap: 14 }}>
          {orden.map((p, i) => (
            <li className="paradaGuardada" key={p.sitio.slug}>
              <Reordenador
                indice={i}
                total={orden.length}
                nombre={p.sitio.nombre}
                onMover={mover}
                bloqueado={guardar.enCurso}
              />

              <div className="paradaGuardada__foto">
                <ImageSlot
                  src={p.sitio.imagen?.url}
                  alt={p.sitio.imagen?.alt}
                  placeholder={`Foto: ${p.sitio.nombre}`}
                />
              </div>

              <div>
                <p className="t-small" style={{ fontSize: 14, marginBottom: 4 }}>
                  Parada {p.orden} · {p.horaLlegadaTexto} · {p.minutosEstancia} min
                  {p.desdeAnterior ? ` · ${p.desdeAnterior.texto} desde la anterior` : ''}
                </p>
                <h2 className="resultado__titulo">
                  <Link to={`/sitios/${p.sitio.slug}`}>{p.sitio.nombre}</Link>
                </h2>
                <p className="t-small">
                  {p.sitio.categoria?.nombre} · {p.sitio.comuna}
                </p>
              </div>

              <button
                type="button"
                className="iconoBtn iconoBtn--peligro"
                aria-label={`Quitar ${p.sitio.nombre}`}
                onClick={() => quitar(i)}
                disabled={guardar.enCurso || orden.length <= 1}
              >
                <Icon name="trash" size={16} stroke={1.7} />
              </button>
            </li>
          ))}
        </ol>

        {guardar.error ? (
          <p className="t-small" role="alert" style={{ marginTop: 16, color: '#b3261e' }}>
            {guardar.error.message}
          </p>
        ) : null}
      </div>

      <aside className="aside">
        <div className="asideCard">
          <p className="asideCard__titulo">Resumen</p>
          <div className="planTotales" style={{ borderTop: 0, paddingTop: 0 }}>
            <Dato etiqueta="Paradas" valor={plan.totales.paradas} />
            <Dato etiqueta="Total" valor={plan.totales.duracionTexto} />
            <Dato etiqueta="A pie" valor={plan.totales.distanciaTexto} />
            <Dato etiqueta="Costo" valor={plan.totales.costoTexto} />
          </div>

          {plan.avisos?.length ? (
            <ul className="planAvisos">
              {plan.avisos.map((a) => (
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
            style={{ height: 54, marginTop: 24 }}
            onClick={compartir}
          >
            <Icon name={copiado ? 'check' : 'share'} size={18} stroke={1.7} />
            {copiado ? 'Enlace copiado' : 'Compartir recorrido'}
          </button>

          {/* La descarga es una navegación del navegador, no una llamada del
              cliente HTTP, así que el servidor no puede anotarla al servirla:
              se registra desde aquí antes de soltar el enlace. */}
          <a
            href={urlPdfDelPlan(plan.codigo)}
            className="btn btn--ghost btn--block"
            style={{ marginTop: 10, height: 52 }}
            onClick={() => registrarDescarga()}
          >
            <Icon name="download" size={18} stroke={1.7} />
            Descargar en PDF
          </a>

          <Link to="/planea" className="btn btn--ghost btn--block" style={{ marginTop: 10, height: 52 }}>
            Armar otro plan
          </Link>

          <p className="t-small" style={{ marginTop: 16, textAlign: 'center' }}>
            Código {plan.codigo}
            {guardar.enCurso ? ' · recalculando…' : ''}
          </p>
        </div>
      </aside>
    </div>
  )
}

/** Paradas marcadas en este navegador, todavía sin plan calculado. */
function PlanLocal() {
  const { paradas, reordenar, alternarParada, vaciar } = useMiRecorrido()

  if (!paradas.length) {
    return (
      <div className="vacio">
        <Icon name="route" size={64} stroke={1} style={{ color: 'var(--blue)' }} />
        <p className="vacio__titulo">Tu recorrido está vacío</p>
        <p className="t-small" style={{ fontSize: 16 }}>
          Añade paradas desde la ficha de cualquier sitio, o deja que el planificador te proponga
          unas cuantas.
        </p>
        <div className="vacio__acciones">
          <Link to="/sitios" className="btn btn--green">
            Explorar sitios
          </Link>
          <Link to="/planea" className="btn btn--ghost">
            Usar el planificador
          </Link>
        </div>

        {/* Aquí llega también quien ya armó un plan en otro navegador y sólo
            tiene el código apuntado. La lista vacía no es «no tienes nada»:
            puede ser «tu plan está en el servidor y no lo hemos pedido». */}
        <div style={{ maxWidth: 420, marginTop: 48, width: '100%' }}>
          <BuscarPlan
            titulo="¿Tienes el código de un plan?"
            nota="Si armaste un recorrido antes, ábrelo aquí con su código de ocho caracteres."
          />
        </div>
      </div>
    )
  }

  return (
    <div className="miRec">
      <div>
        <ol className="stack" style={{ gap: 14 }}>
          {paradas.map((s, i) => (
            <li className="paradaGuardada" key={s.slug}>
              <Reordenador
                indice={i}
                total={paradas.length}
                nombre={s.nombre}
                onMover={(indice, delta) => reordenar(indice, indice + delta)}
              />

              <div className="paradaGuardada__foto">
                <ImageSlot src={s.imagen} alt={s.alt} placeholder={`Foto: ${s.nombre}`} />
              </div>

              <div>
                <p className="t-small" style={{ fontSize: 14, marginBottom: 4 }}>
                  Parada {i + 1}
                </p>
                <h2 className="resultado__titulo">
                  <Link to={`/sitios/${s.slug}`}>{s.nombre}</Link>
                </h2>
                <p className="t-small">
                  {[s.categoria, s.comuna].filter(Boolean).join(' · ')}
                </p>
              </div>

              <button
                type="button"
                className="iconoBtn iconoBtn--peligro"
                aria-label={`Quitar ${s.nombre}`}
                onClick={() => alternarParada(s)}
              >
                <Icon name="trash" size={16} stroke={1.7} />
              </button>
            </li>
          ))}
        </ol>
      </div>

      <aside className="aside">
        <div className="asideCard">
          <p className="asideCard__titulo">Resumen</p>
          <div className="planTotales" style={{ borderTop: 0, paddingTop: 0 }}>
            <Dato etiqueta="Paradas" valor={paradas.length} />
          </div>

          {/* No se inventan horas ni distancias: hacen falta la matriz de
              tiempos y los horarios de cada sitio, y eso vive en el servidor. */}
          <p className="t-small" style={{ marginTop: 16 }}>
            Genera el plan para ver horas, distancias y el orden más corto.
          </p>

          <Link
            to="/planea"
            className="btn btn--green btn--block"
            style={{ height: 54, marginTop: 20 }}
          >
            <Icon name="route" size={18} stroke={1.7} />
            Calcular mi recorrido
          </Link>

          <button
            type="button"
            className="btn btn--ghost btn--block"
            style={{ marginTop: 10, height: 52 }}
            onClick={vaciar}
          >
            Vaciar la lista
          </button>
        </div>
      </aside>
    </div>
  )
}

function Reordenador({ indice, total, nombre, onMover, bloqueado = false }) {
  return (
    <span className="reordenar">
      <button
        type="button"
        className="iconoBtn"
        aria-label={`Subir ${nombre}`}
        onClick={() => onMover(indice, -1)}
        disabled={bloqueado || indice === 0}
      >
        <Icon name="chevronDown" size={15} stroke={2} style={{ transform: 'rotate(180deg)' }} />
      </button>
      <button
        type="button"
        className="iconoBtn"
        aria-label={`Bajar ${nombre}`}
        onClick={() => onMover(indice, 1)}
        disabled={bloqueado || indice === total - 1}
      >
        <Icon name="chevronDown" size={15} stroke={2} />
      </button>
    </span>
  )
}

function Dato({ etiqueta, valor }) {
  return (
    <span className="dato">
      <span className="dato__label">{etiqueta}</span>
      <span className="dato__valor">{valor}</span>
    </span>
  )
}
