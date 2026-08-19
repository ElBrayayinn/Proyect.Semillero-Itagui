import { useCallback, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import ImageSlot from '@/compartido/ui/ImageSlot.jsx'
import Icon from '@/compartido/ui/Icon.jsx'
import BannerCta from '@/compartido/ui/BannerCta.jsx'
import useConsulta from '@/compartido/datos/useConsulta.js'
import useSeo, { seoDePagina } from '@/compartido/datos/useSeo.js'
import { Bloque, EsqueletoTarjetas, Pildora } from '@/estados/ui/Esqueleto.jsx'
import ErrorCarga from '@/estados/ui/ErrorCarga.jsx'
import TarjetaRecorrido from './TarjetaRecorrido.jsx'
import { listarRecorridos, FILTROS, TODOS } from '../datos/recorridos.js'
import '../estilos/lista-recorridos.css'

/**
 * 05 Recorridos.
 *
 * El primero de la lista se pinta a lo ancho como recorrido destacado. La API
 * ya devuelve los destacados primero, así que basta con separar la cabeza de la
 * cola en vez de pedir dos veces lo mismo.
 */
export default function ListaRecorridos() {
  const [filtro, setFiltro] = useState(TODOS.valor)

  useSeo(
    useMemo(
      () =>
        seoDePagina({
          titulo: 'Recorridos por Itagüí',
          descripcion:
            'Itinerarios armados por la Secretaría de Turismo con paradas, tiempos y transporte resuelto.',
          ruta: '/recorridos',
        }),
      [],
    ),
  )

  const consulta = useConsulta(
    useCallback((senal) => listarRecorridos(filtro, senal), [filtro]),
    [filtro],
  )

  if (consulta.error) {
    return (
      <div className="page">
        <ErrorCarga error={consulta.error} recargar={consulta.recargar} />
      </div>
    )
  }

  const recorridos = consulta.datos?.datos ?? []
  const total = consulta.datos?.paginacion?.total ?? recorridos.length
  const [destacado, ...resto] = recorridos

  return (
    <div className="page">
      <section className="shell page-head">
        <p className="t-eyebrow" style={{ marginBottom: 14 }}>
          Recorridos
        </p>
        <div className="cabecera">
          <h1 className="t-h1">Formas de recorrer Itagüí</h1>
          <p className="t-sub" style={{ lineHeight: 1.65, marginBottom: 10 }}>
            Itinerarios armados por la Secretaría de Turismo con paradas, tiempos y transporte
            resuelto. Elige por interés, por duración o por lo que aguanten tus piernas.
          </p>
        </div>
        <div className="chips" style={{ gap: 10, marginTop: 56 }}>
          {FILTROS.map((f) => (
            <button
              key={f.valor}
              type="button"
              className={`chip ${filtro === f.valor ? 'is-activo' : ''}`}
              aria-pressed={filtro === f.valor}
              onClick={() => setFiltro(f.valor)}
            >
              {f.texto}
              {f.valor === TODOS.valor && total ? ` · ${total}` : ''}
            </button>
          ))}
          <Pildora texto="Filtrando…" visible={consulta.refrescando} />
        </div>
      </section>

      <section className="shell" aria-busy={consulta.cargando} style={{ paddingTop: 44 }}>
        {consulta.cargando ? (
          <>
            <Bloque alto={460} radio={24} />
            <div style={{ marginTop: 24 }}>
              <EsqueletoTarjetas cantidad={6} columnas={3} />
            </div>
          </>
        ) : destacado ? (
          <div className={`transicion ${consulta.refrescando ? 'transicion--fuera' : ''}`}>
            <Destacado recorrido={destacado} />

            {resto.length ? (
              <div className="grid grid--3" style={{ marginTop: 24 }}>
                {resto.map((r) => (
                  <TarjetaRecorrido key={r.slug} recorrido={r} />
                ))}
              </div>
            ) : null}
          </div>
        ) : (
          <div className="vacio">
            <Icon name="route" size={64} stroke={1} style={{ color: 'var(--blue)' }} />
            <p className="vacio__titulo">Ningún recorrido con ese filtro</p>
            <p className="t-small" style={{ fontSize: 16 }}>
              Vuelve a «Todos» para ver los itinerarios completos.
            </p>
            <div className="vacio__acciones">
              <button type="button" className="btn btn--green" onClick={() => setFiltro(TODOS.valor)}>
                Ver todos los recorridos
              </button>
            </div>
          </div>
        )}
      </section>

      <section className="shell section--tight">
        <BannerCta
          titulo="Arma el tuyo con los sitios que quieras"
          texto="Encadena hasta quince paradas, calcula tiempos y comparte el enlace con quien te acompaña."
          accion="Crear recorrido"
          to="/planea"
        />
      </section>
    </div>
  )
}

/** Recorrido destacado: media pantalla de foto, media de ficha. */
function Destacado({ recorrido }) {
  return (
    <Link to={`/recorridos/${recorrido.slug}`} className="hc recDestacado">
      <div className="recDestacado__foto">
        <div className="hi" style={{ position: 'absolute', inset: 0 }}>
          <ImageSlot
            src={recorrido.imagen?.url}
            alt={recorrido.imagen?.alt}
            placeholder={`Foto: ${recorrido.nombre}`}
          />
        </div>
        <span className="pill pill--lg recDestacado__pill">
          {recorrido.destacado ? 'Destacado' : recorrido.tipoTexto}
        </span>
      </div>
      <div className="recDestacado__cuerpo">
        <div>
          <p className="t-eyebrow" style={{ fontSize: 14, marginBottom: 12 }}>
            {recorrido.tipoTexto} · {recorrido.totalParadas} paradas
          </p>
          <h2 className="recDestacado__titulo">{recorrido.nombre}</h2>
          <p className="t-sub" style={{ lineHeight: 1.65 }}>
            {recorrido.resumen}
          </p>
        </div>
        <div>
          <div className="datos" style={{ gap: 36, margin: '36px 0 28px' }}>
            <Dato etiqueta="Distancia" valor={recorrido.distanciaTexto ?? '—'} />
            <Dato etiqueta="Duración" valor={recorrido.duracionTexto ?? '—'} />
            <Dato etiqueta="Dificultad" valor={recorrido.dificultadTexto} />
            <Dato etiqueta="Guía" valor={recorrido.ofreceGuia ? 'Disponible' : 'Autoguiado'} />
          </div>
          <span className="btn btn--green" style={{ height: 56, fontSize: 17, padding: '0 32px' }}>
            Ver recorrido <Icon name="arrowRight" size={17} stroke={1.8} />
          </span>
        </div>
      </div>
    </Link>
  )
}

function Dato({ etiqueta, valor }) {
  return (
    <span className="dato dato--lg">
      <span className="dato__label">{etiqueta}</span>
      <span className="dato__valor">{valor}</span>
    </span>
  )
}
