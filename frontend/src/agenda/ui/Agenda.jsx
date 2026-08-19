import { useCallback, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'

import ImageSlot from '@/compartido/ui/ImageSlot.jsx'
import Icon from '@/compartido/ui/Icon.jsx'
import useConsulta from '@/compartido/datos/useConsulta.js'
import useAccion from '@/compartido/datos/useAccion.js'
import useSeo, { seoDePagina } from '@/compartido/datos/useSeo.js'
import { Bloque, EsqueletoTarjetas, Girador, Pildora } from '@/estados/ui/Esqueleto.jsx'
import ErrorCarga from '@/estados/ui/ErrorCarga.jsx'
import { suscribirseAlBoletin } from '@/compartido/datos/boletin.js'
import {
  listarEventos,
  cuadriculaDe,
  mesVecino,
  DIAS_SEMANA,
  FILTROS,
  TODAS,
} from '../datos/eventos.js'
import '../estilos/agenda.css'

/// Mes que se abre al entrar: el que corre ahora, no uno fijo del diseño.
const hoy = () => {
  const ahora = new Date()
  return { anio: ahora.getFullYear(), mes: ahora.getMonth() + 1 }
}

/**
 * 07 Agenda.
 *
 * El mes y el filtro van en la URL. Sin eso, «vuelve a ver el mercado
 * campesino de septiembre» sería un enlace a la agenda de hoy.
 */
export default function Agenda() {
  const [parametros, setParametros] = useSearchParams()
  const inicial = hoy()

  const anio = Number(parametros.get('anio') ?? inicial.anio)
  const mes = Number(parametros.get('mes') ?? inicial.mes)
  const categoria = parametros.get('categoria') ?? TODAS.valor

  useSeo(
    useMemo(
      () =>
        seoDePagina({
          titulo: 'Agenda cultural de Itagüí',
          descripcion:
            'Ferias, conciertos, mercados campesinos y programación cultural del municipio, mes a mes.',
          ruta: '/agenda',
        }),
      [],
    ),
  )

  const consulta = useConsulta(
    useCallback(
      (senal) => listarEventos({ mes, anio, categoria, limite: 100 }, senal),
      [mes, anio, categoria],
    ),
    [mes, anio, categoria],
  )

  const eventos = consulta.datos?.datos ?? []
  const bloqueMes = consulta.datos?.mes
  const celdas = useMemo(() => cuadriculaDe(bloqueMes), [bloqueMes])

  /// Con qué se marca cada casilla: el primer evento del día, por título.
  const porDia = useMemo(() => {
    const mapa = new Map()
    for (const e of eventos) if (!mapa.has(e.fechaISO)) mapa.set(e.fechaISO, e)
    return mapa
  }, [eventos])

  const irAlMes = (paso) => {
    const destino = mesVecino({ anio, mes }, paso)
    const siguientes = new URLSearchParams(parametros)
    siguientes.set('anio', String(destino.anio))
    siguientes.set('mes', String(destino.mes))
    setParametros(siguientes)
  }

  const cambiarCategoria = (valor) => {
    const siguientes = new URLSearchParams(parametros)
    if (valor === TODAS.valor) siguientes.delete('categoria')
    else siguientes.set('categoria', valor)
    setParametros(siguientes)
  }

  const proximos = eventos.slice(0, 4)
  const delMes = eventos.find((e) => e.destacado && !e.cancelado)
  const total = consulta.datos?.paginacion?.total ?? eventos.length

  const nombreDelMes = bloqueMes
    ? `${bloqueMes.nombre.charAt(0).toUpperCase()}${bloqueMes.nombre.slice(1)} de ${bloqueMes.anio}`
    : '…'

  return (
    <div className="page">
      <section className="shell page-head">
        <p className="t-eyebrow" style={{ marginBottom: 14 }}>
          Agenda
        </p>
        <div className="cabecera">
          <h1 className="t-h1">Qué pasa en Itagüí</h1>
          <p className="t-sub" style={{ lineHeight: 1.65, marginBottom: 10 }}>
            Ferias, conciertos, mercados campesinos y programación cultural del municipio.
            {consulta.cargando
              ? ''
              : ` ${total === 1 ? '1 evento' : `${total} eventos`} en ${nombreDelMes.toLowerCase()}.`}
          </p>
        </div>

        <div className="agenda__barra">
          <div className="agenda__mes">
            <button
              type="button"
              className="agenda__flecha"
              aria-label="Mes anterior"
              onClick={() => irAlMes(-1)}
            >
              <Icon name="chevronLeft" size={18} stroke={1.8} />
            </button>
            <span className="agenda__mesTexto" aria-live="polite">
              {nombreDelMes}
            </span>
            <button
              type="button"
              className="agenda__flecha"
              aria-label="Mes siguiente"
              onClick={() => irAlMes(1)}
            >
              <Icon name="chevronRight" size={18} stroke={1.8} />
            </button>
          </div>
          <div className="chips">
            {FILTROS.map((f) => (
              <button
                key={f.valor}
                type="button"
                className={`chip ${categoria === f.valor ? 'is-activo' : ''}`}
                aria-pressed={categoria === f.valor}
                onClick={() => cambiarCategoria(f.valor)}
              >
                {f.texto}
              </button>
            ))}
            <Pildora texto="Actualizando…" visible={consulta.refrescando} />
          </div>
        </div>
      </section>

      {consulta.error ? (
        <ErrorCarga error={consulta.error} recargar={consulta.recargar} />
      ) : (
        <>
          {/* ── Calendario del mes ───────────────────────────────────────── */}
          <section className="shell" aria-busy={consulta.cargando} style={{ paddingTop: 40 }}>
            {consulta.cargando ? (
              <Bloque alto={640} radio={18} />
            ) : (
              <div className={`calendario transicion ${consulta.refrescando ? 'transicion--fuera' : ''}`}>
                {DIAS_SEMANA.map((d) => (
                  <span className="calendario__dow" key={d}>
                    {d}
                  </span>
                ))}
                {celdas.map((c, i) => {
                  const evento = c.fechaISO ? porDia.get(c.fechaISO) : null
                  return (
                    <div
                      key={i}
                      className={`calendario__celda ${c.fuera ? 'is-fuera' : ''} ${
                        evento?.destacado ? 'is-destacado' : ''
                      }`}
                    >
                      <span className="calendario__num">{c.dia}</span>
                      {evento ? (
                        <Link to={`/agenda/${evento.slug}`} className="calendario__marca">
                          {evento.titulo}
                          {c.total > 1 ? ` +${c.total - 1}` : ''}
                        </Link>
                      ) : null}
                    </div>
                  )
                })}
              </div>
            )}
          </section>

          {/* ── Lo próximo del mes ───────────────────────────────────────── */}
          <section className="shell section--tight" aria-busy={consulta.cargando}>
            <h2 className="t-h2" style={{ fontSize: 'clamp(30px,3.4vw,44px)', marginBottom: 32 }}>
              Lo próximo
            </h2>
            {consulta.cargando ? (
              <EsqueletoTarjetas cantidad={4} columnas={1} alto={148} />
            ) : proximos.length ? (
              <div className="stack" style={{ gap: 16 }}>
                {proximos.map((e) => (
                  <FilaEvento key={e.slug} evento={e} />
                ))}
              </div>
            ) : (
              <div className="vacio">
                <Icon name="calendar" size={64} stroke={1} style={{ color: 'var(--blue)' }} />
                <p className="vacio__titulo">
                  {categoria === TODAS.valor
                    ? `Sin programación en ${nombreDelMes.toLowerCase()}`
                    : 'Nada de esa categoría este mes'}
                </p>
                <p className="t-small" style={{ fontSize: 16 }}>
                  Prueba con otro mes o quita el filtro.
                </p>
                <div className="vacio__acciones">
                  {categoria !== TODAS.valor ? (
                    <button
                      type="button"
                      className="btn btn--green"
                      onClick={() => cambiarCategoria(TODAS.valor)}
                    >
                      Ver todo el mes
                    </button>
                  ) : null}
                  <button type="button" className="btn btn--ghost" onClick={() => irAlMes(1)}>
                    Ir al mes siguiente
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* ── Evento del mes ───────────────────────────────────────────── */}
          {delMes ? (
            <section className="shell section--tight">
              <Link to={`/agenda/${delMes.slug}`} className="hc eventoMes">
                <div className="hi eventoMes__foto">
                  <ImageSlot
                    src={delMes.imagen?.url}
                    alt={delMes.imagen?.alt}
                    placeholder={`Foto: ${delMes.titulo}`}
                  />
                </div>
                <div className="eventoMes__velo" />
                <div className="eventoMes__texto">
                  <span className="pill pill--lg">Evento del mes · {delMes.fechaTexto}</span>
                  <h2 className="eventoMes__titulo">{delMes.titulo}</h2>
                  <p className="eventoMes__bajada">
                    {delMes.lugar?.nombre}
                    {delMes.horaTexto ? ` · ${delMes.horaTexto}` : ''}
                    {delMes.entradaLibre ? ' · entrada libre' : ''}
                  </p>
                </div>
              </Link>
            </section>
          ) : null}
        </>
      )}

      <section className="shell section--tight">
        <Boletin />
      </section>
    </div>
  )
}

/** Fila de la lista «Lo próximo». */
function FilaEvento({ evento }) {
  /// El día sale del ISO; el nombre del día, del texto que ya localizó el
  /// servidor. Recalcularlo aquí implicaría duplicar la zona horaria.
  const dia = (evento.fechaISO ?? '').split('-')[2] ?? '—'
  const diaSemana = (evento.fechaTexto ?? '').split(',')[0]

  return (
    <Link to={`/agenda/${evento.slug}`} className="hc evFila">
      <div className="evFila__fecha">
        <span className="evFila__dow">{diaSemana.slice(0, 3)}</span>
        <span className="evFila__dia">{dia}</span>
        <span className="evFila__hora">{evento.todoElDia ? 'Todo el día' : evento.horaTexto}</span>
      </div>
      <div className="evFila__foto">
        <div className="hi" style={{ position: 'absolute', inset: 0 }}>
          <ImageSlot
            src={evento.imagen?.url}
            alt={evento.imagen?.alt}
            placeholder={`Foto: ${evento.titulo}`}
          />
        </div>
      </div>
      <div className="evFila__cuerpo">
        <p className="t-eyebrow" style={{ fontSize: 14, marginBottom: 8 }}>
          {evento.categoriaTexto} ·{' '}
          {evento.entradaLibre ? 'Entrada libre' : (evento.costo ?? 'Entrada con costo')}
          {evento.requiereInscripcion ? ' · con inscripción' : ''}
        </p>
        <h3 className="evFila__titulo">
          {evento.titulo}
          {evento.cancelado ? ' · cancelado' : ''}
        </h3>
        <p className="t-small">
          {evento.lugar?.nombre}
          {evento.duracionTexto ? ` · ${evento.duracionTexto}` : ''}
        </p>
      </div>
      <span className="evFila__accion">
        Ver evento <Icon name="arrowRight" size={16} stroke={1.8} />
      </span>
    </Link>
  )
}

/** Suscripción al boletín semanal. */
function Boletin() {
  const [correo, setCorreo] = useState('')
  const [trampa, setTrampa] = useState('')
  const alta = useAccion(suscribirseAlBoletin)

  const enviar = async (evento) => {
    evento.preventDefault()
    await alta.ejecutar({ correo, sitioWeb: trampa })
  }

  return (
    <div className="boletin">
      <div>
        <h2 className="t-h3" style={{ marginBottom: 10 }}>
          Recibe la agenda cada lunes
        </h2>
        <p className="t-sub" style={{ maxWidth: '52ch' }}>
          Un correo corto con los eventos de la semana y los cierres de vías que te pueden afectar.
        </p>
      </div>

      {alta.resultado ? (
        <p className="boletin__exito" role="status">
          <Icon name="checkCircle" size={20} stroke={1.8} />
          {alta.resultado.mensaje}
        </p>
      ) : (
        <form className="boletin__form" onSubmit={enviar} noValidate>
          <div className="boletin__campo">
            <input
              type="email"
              value={correo}
              onChange={(e) => setCorreo(e.target.value)}
              placeholder="tu@correo.com"
              aria-label="Tu correo"
              aria-invalid={Boolean(alta.detalles?.correo)}
              required
            />
          </div>

          {/* Trampa para robots: invisible y fuera del recorrido de teclado.
              Quien la llene no es una persona. */}
          <input
            type="text"
            name="sitioWeb"
            value={trampa}
            onChange={(e) => setTrampa(e.target.value)}
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            className="trampa"
          />

          <button
            type="submit"
            className="btn btn--green"
            style={{ height: 56, fontSize: 17 }}
            disabled={alta.enCurso}
          >
            {alta.enCurso ? <Girador /> : null}
            {alta.enCurso ? 'Suscribiendo…' : 'Suscribirme'}
          </button>

          {alta.error ? (
            <p className="boletin__nota boletin__nota--error" role="alert">
              {alta.detalles?.correo ?? alta.error.message}
            </p>
          ) : (
            <p className="boletin__nota">
              Puedes darte de baja en cualquier momento. Tratamos tus datos según la política
              municipal.
            </p>
          )}
        </form>
      )}
    </div>
  )
}
