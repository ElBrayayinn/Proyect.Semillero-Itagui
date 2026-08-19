import { useCallback, useEffect, useState } from 'react'

import Icon from '@/compartido/ui/Icon.jsx'
import useConsulta from '@/compartido/datos/useConsulta.js'
import useAccion from '@/compartido/datos/useAccion.js'
import { Bloque, Girador } from '@/estados/ui/Esqueleto.jsx'
import ErrorCarga from '@/estados/ui/ErrorCarga.jsx'
import CamposDeBloque from './CamposDeBloque.jsx'
import useSesion from '../datos/SesionContexto.jsx'
import {
  leerContenido,
  guardarBloque,
  eliminarBloque,
  reordenarBloques,
} from '../datos/panel.js'
import '../estilos/panel.css'

/** Las tres páginas que el servidor admite editar (`PAGINAS` en sus esquemas). */
const PAGINAS = [
  { valor: 'conoce', texto: 'Conoce Itagüí', ruta: '/conoce' },
  { valor: 'portada', texto: 'Portada', ruta: '/' },
  { valor: 'pie', texto: 'Pie de página', ruta: null },
]

/**
 * 41 Contenido editorial.
 *
 * Aquí se edita lo que hasta ahora sólo podía cambiarse tocando la base: la
 * historia del municipio, las cifras, los hitos, las comunas y los textos del
 * pie. El módulo del servidor lo dice sin rodeos —«no puede quedar ningún
 * texto, imagen, cifra ni enlace quemado en el frontend»— y esta pantalla es
 * la mitad que faltaba de esa promesa.
 *
 * Cada bloque se guarda por separado. Un botón único de «guardar todo» haría
 * que un error de validación en las cifras impidiera corregir una errata en la
 * historia.
 */
export default function Contenido() {
  const { puede } = useSesion()
  const [pagina, setPagina] = useState(PAGINAS[0].valor)

  const consulta = useConsulta(
    useCallback((senal) => leerContenido(pagina, senal), [pagina]),
    [pagina],
  )

  const puedeEditar = puede('contenido.escribir')
  const bloques = consulta.datos?.bloques ?? []
  const actual = PAGINAS.find((p) => p.valor === pagina)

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

  return (
    <div className="pnl">
      <div className="pnl__head">
        <div>
          <h1 className="pnl__titulo">Contenido</h1>
          <p className="pnl__bajada">
            Los textos, cifras y enlaces de las páginas editoriales. Lo que se guarda aquí sale al
            portal sin pasar por un despliegue.
          </p>
        </div>
        {actual?.ruta ? (
          <div className="pnl__acciones">
            <a href={actual.ruta} target="_blank" rel="noreferrer" className="btn btn--ghost btn--sm">
              <Icon name="eye" size={16} stroke={1.6} />
              Ver la página
            </a>
          </div>
        ) : null}
      </div>

      <div className="toolbar">
        <div className="chips">
          {PAGINAS.map((p) => (
            <button
              key={p.valor}
              type="button"
              className={`chip chip--plano ${pagina === p.valor ? 'is-activo' : ''}`}
              aria-pressed={pagina === p.valor}
              onClick={() => setPagina(p.valor)}
            >
              {p.texto}
            </button>
          ))}
        </div>
      </div>

      {!puedeEditar ? (
        <p className="pnl__aviso" role="status">
          <Icon name="info" size={17} stroke={1.7} />
          <span>Tu rol permite ver este contenido, pero no modificarlo.</span>
        </p>
      ) : null}

      {consulta.cargando ? (
        <Bloque alto={520} radio={18} />
      ) : bloques.length ? (
        <div className="stack" style={{ gap: 24 }}>
          {bloques.map((b, i) => (
            <EditorBloque
              key={`${pagina}-${b.bloque}`}
              pagina={pagina}
              bloque={b}
              puedeEditar={puedeEditar}
              primero={i === 0}
              ultimo={i === bloques.length - 1}
              alGuardar={consulta.recargar}
              alMover={async (delta) => {
                const orden = [...bloques]
                const j = i + delta
                ;[orden[i], orden[j]] = [orden[j], orden[i]]
                await reordenarBloques(
                  pagina,
                  orden.map((x, k) => ({ bloque: x.bloque, orden: k })),
                )
                consulta.recargar()
              }}
            />
          ))}
        </div>
      ) : (
        <div className="panel">
          <div className="panel__cuerpo">
            <p className="t-small">Esta página todavía no tiene bloques de contenido.</p>
          </div>
        </div>
      )}
    </div>
  )
}

/**
 * Un bloque con su propio guardado.
 *
 * Empieza plegado: la página de «Conoce» tiene seis bloques y abrirlos todos
 * deja una pantalla de varios metros donde no se encuentra nada.
 */
function EditorBloque({ pagina, bloque, puedeEditar, primero, ultimo, alGuardar, alMover }) {
  const [abierto, setAbierto] = useState(false)
  const [datos, setDatos] = useState(bloque.datos)
  const [sucio, setSucio] = useState(false)
  const [confirmando, setConfirmando] = useState(false)

  /// Al recargar tras guardar, lo que manda es lo que devolvió el servidor.
  useEffect(() => {
    setDatos(bloque.datos)
    setSucio(false)
  }, [bloque.datos])

  const guardado = useAccion(guardarBloque)
  const borrado = useAccion(eliminarBloque)

  const cambiar = (nuevo) => {
    setDatos(nuevo)
    setSucio(true)
  }

  const guardar = async () => {
    if (await guardado.ejecutar(pagina, bloque.bloque, datos, bloque.orden)) alGuardar()
  }

  const borrar = async () => {
    if (await borrado.ejecutar(pagina, bloque.bloque)) alGuardar()
  }

  const error = guardado.error ?? borrado.error

  return (
    <div className="panel">
      <div className="panel__head">
        <button
          type="button"
          className="bloqueEditor__toggle"
          aria-expanded={abierto}
          onClick={() => setAbierto(!abierto)}
        >
          <Icon
            name="chevronDown"
            size={16}
            stroke={2}
            style={{ transform: abierto ? 'rotate(180deg)' : undefined }}
          />
          <span className="panel__titulo">{legible(bloque.bloque)}</span>
          {sucio ? <span className="badge badge--amarillo">Sin guardar</span> : null}
        </button>

        <div className="pnl__acciones">
          {puedeEditar ? (
            <>
              <button
                type="button"
                className="iconoBtn"
                onClick={() => alMover(-1)}
                disabled={primero}
                aria-label={`Subir el bloque ${legible(bloque.bloque)}`}
                title="Subir"
              >
                <Icon name="chevronDown" size={15} stroke={2} style={{ transform: 'rotate(180deg)' }} />
              </button>
              <button
                type="button"
                className="iconoBtn"
                onClick={() => alMover(1)}
                disabled={ultimo}
                aria-label={`Bajar el bloque ${legible(bloque.bloque)}`}
                title="Bajar"
              >
                <Icon name="chevronDown" size={15} stroke={2} />
              </button>
            </>
          ) : null}
        </div>
      </div>

      {abierto ? (
        <div className="panel__cuerpo">
          {error ? (
            <p className="pnl__aviso" role="alert">
              <Icon name="alert" size={17} stroke={1.7} />
              <span>{error.message}</span>
            </p>
          ) : null}

          <CamposDeBloque valor={datos} alCambiar={cambiar} bloqueado={!puedeEditar} />

          {puedeEditar ? (
            <div className="pnl__acciones" style={{ marginTop: 24 }}>
              {confirmando ? (
                <>
                  <button
                    type="button"
                    className="btn btn--ghost btn--sm"
                    onClick={() => setConfirmando(false)}
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    className="btn btn--ghost btn--sm"
                    style={{ color: '#b42318' }}
                    onClick={borrar}
                    disabled={borrado.enCurso}
                  >
                    {borrado.enCurso ? <Girador /> : null}
                    Confirmar: quitar el bloque de la página
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  style={{ color: '#b42318' }}
                  onClick={() => setConfirmando(true)}
                >
                  Quitar
                </button>
              )}
              <button
                type="button"
                className="btn btn--green btn--sm"
                onClick={guardar}
                disabled={guardado.enCurso || !sucio}
              >
                {guardado.enCurso ? <Girador /> : null}
                {sucio ? 'Guardar este bloque' : 'Sin cambios'}
              </button>
            </div>
          ) : null}

          <p className="t-small" style={{ fontSize: 13, marginTop: 14 }}>
            Última edición: {fecha(bloque.fechaActualizacion)}
          </p>
        </div>
      ) : null}
    </div>
  )
}

const NOMBRES = {
  portada: 'Portada de la página',
  historia: 'Historia del municipio',
  cifras: 'Cifras',
  hitos: 'Hitos históricos',
  comunas: 'Comunas y corregimientos',
  datos: 'Datos útiles',
  legales: 'Textos legales',
  enlaces: 'Enlaces del pie',
  redes: 'Redes sociales',
  contacto: 'Datos de contacto',
}

const legible = (clave) => NOMBRES[clave] ?? clave.charAt(0).toUpperCase() + clave.slice(1)

const fecha = (valor) =>
  valor
    ? new Date(valor).toLocaleDateString('es-CO', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      })
    : 'sin registrar'
