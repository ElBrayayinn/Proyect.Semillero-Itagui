import Icon from '@/compartido/ui/Icon.jsx'
import Casilla from '@/compartido/ui/Casilla.jsx'

/**
 * Editor de un bloque de contenido, adaptado a la forma del propio dato.
 *
 * Los bloques no comparten esquema: la portada es un objeto con cuatro claves,
 * la historia es una lista de párrafos y las cifras son una lista de objetos
 * con valor y etiqueta. Escribir un formulario a medida para cada uno los
 * ataría al código, que es justo lo que este módulo existe para evitar: la
 * Secretaría añade un hito nuevo y la página cambia sin tocar nada.
 *
 * La alternativa —un cuadro de texto con JSON— sería mucho más corta y
 * completamente inservible: nadie va a pedirle a quien redacta la historia del
 * municipio que cuide las comas de un objeto.
 *
 * Así que el editor mira el valor y decide: texto corto, texto largo, número,
 * interruptor, lista de textos o lista de fichas.
 */
export default function CamposDeBloque({ valor, alCambiar, bloqueado = false, nivel = 0 }) {
  if (Array.isArray(valor)) {
    return <Lista items={valor} alCambiar={alCambiar} bloqueado={bloqueado} nivel={nivel} />
  }

  if (valor && typeof valor === 'object') {
    return (
      <div className="stack" style={{ gap: 16 }}>
        {Object.entries(valor).map(([clave, v]) => (
          <Campo
            key={clave}
            clave={clave}
            valor={v}
            bloqueado={bloqueado}
            nivel={nivel}
            alCambiar={(nuevo) => alCambiar({ ...valor, [clave]: nuevo })}
          />
        ))}
      </div>
    )
  }

  /// Un bloque nunca debería ser un valor suelto —el servidor exige objeto o
  /// lista—, pero si llegara uno se muestra en vez de romper la pantalla.
  return <Simple clave="valor" valor={valor} alCambiar={alCambiar} bloqueado={bloqueado} />
}

/** Una clave del objeto, con el control que le corresponda a su valor. */
function Campo({ clave, valor, alCambiar, bloqueado, nivel }) {
  if (Array.isArray(valor) || (valor && typeof valor === 'object')) {
    return (
      <fieldset className="bloqueAnidado" disabled={bloqueado}>
        <legend className="bloqueAnidado__titulo">{legible(clave)}</legend>
        <CamposDeBloque
          valor={valor}
          alCambiar={alCambiar}
          bloqueado={bloqueado}
          nivel={nivel + 1}
        />
      </fieldset>
    )
  }

  return <Simple clave={clave} valor={valor} alCambiar={alCambiar} bloqueado={bloqueado} />
}

/** Texto, número o interruptor, según lo que haya guardado. */
function Simple({ clave, valor, alCambiar, bloqueado }) {
  if (typeof valor === 'boolean') {
    return (
      <Casilla
        marcada={valor}
        alCambiar={alCambiar}
        etiqueta={legible(clave)}
        bloqueada={bloqueado}
      />
    )
  }

  if (typeof valor === 'number') {
    return (
      <label className="campo">
        <span className="campo__label">{legible(clave)}</span>
        <input
          type="number"
          value={valor}
          disabled={bloqueado}
          onChange={(e) => alCambiar(e.target.value === '' ? 0 : Number(e.target.value))}
        />
      </label>
    )
  }

  const texto = String(valor ?? '')
  /// Un párrafo se edita en varias líneas; un título, en una. El umbral mira
  /// el contenido y no el nombre de la clave, que cambia de un bloque a otro.
  const largo = texto.length > 90 || texto.includes('\n')

  return (
    <label className="campo">
      <span className="campo__label">{legible(clave)}</span>
      {largo ? (
        <textarea
          value={texto}
          disabled={bloqueado}
          style={{ minHeight: 120 }}
          onChange={(e) => alCambiar(e.target.value)}
        />
      ) : (
        <input
          type="text"
          value={texto}
          disabled={bloqueado}
          onChange={(e) => alCambiar(e.target.value)}
        />
      )}
    </label>
  )
}

/**
 * Lista editable: párrafos, cifras, hitos, enlaces del pie…
 *
 * Al añadir se clona la forma del primer elemento con los valores vacíos, para
 * que el elemento nuevo tenga los mismos campos que los demás. Sin eso habría
 * que adivinar el esquema, y una lista con elementos de formas distintas rompe
 * la vista pública que la recorre.
 */
function Lista({ items, alCambiar, bloqueado, nivel }) {
  const plantilla = () => {
    const modelo = items[0]
    if (modelo && typeof modelo === 'object' && !Array.isArray(modelo)) {
      return Object.fromEntries(Object.keys(modelo).map((k) => [k, '']))
    }
    return ''
  }

  const cambiarUno = (i, nuevo) => alCambiar(items.map((v, k) => (k === i ? nuevo : v)))
  const quitar = (i) => alCambiar(items.filter((_, k) => k !== i))
  const anadir = () => alCambiar([...items, plantilla()])

  const mover = (i, delta) => {
    const j = i + delta
    if (j < 0 || j >= items.length) return
    const copia = [...items]
    ;[copia[i], copia[j]] = [copia[j], copia[i]]
    alCambiar(copia)
  }

  return (
    <div className="stack" style={{ gap: 12 }}>
      {items.map((item, i) => (
        <div className="itemLista" key={i}>
          <div className="itemLista__orden">
            <button
              type="button"
              className="iconoBtn"
              onClick={() => mover(i, -1)}
              disabled={bloqueado || i === 0}
              aria-label={`Subir el elemento ${i + 1}`}
            >
              <Icon name="chevronDown" size={14} stroke={2} style={{ transform: 'rotate(180deg)' }} />
            </button>
            <span className="itemLista__n">{i + 1}</span>
            <button
              type="button"
              className="iconoBtn"
              onClick={() => mover(i, 1)}
              disabled={bloqueado || i === items.length - 1}
              aria-label={`Bajar el elemento ${i + 1}`}
            >
              <Icon name="chevronDown" size={14} stroke={2} />
            </button>
          </div>

          <div className="itemLista__cuerpo">
            <CamposDeBloque
              valor={item}
              alCambiar={(nuevo) => cambiarUno(i, nuevo)}
              bloqueado={bloqueado}
              nivel={nivel + 1}
            />
          </div>

          <button
            type="button"
            className="iconoBtn iconoBtn--peligro"
            onClick={() => quitar(i)}
            disabled={bloqueado}
            aria-label={`Quitar el elemento ${i + 1}`}
          >
            <Icon name="trash" size={15} stroke={1.7} />
          </button>
        </div>
      ))}

      <div>
        <button type="button" className="btn btn--ghost btn--sm" onClick={anadir} disabled={bloqueado}>
          <Icon name="plus" size={15} stroke={2} />
          Añadir
        </button>
      </div>
    </div>
  )
}

/** `antetitulo` → «Antetítulo». Las claves vienen en minúsculas y sin tildes. */
const ACENTOS = {
  antetitulo: 'Antetítulo',
  titulo: 'Título',
  subtitulo: 'Subtítulo',
  parrafos: 'Párrafos',
  descripcion: 'Descripción',
  anio: 'Año',
  telefono: 'Teléfono',
  direccion: 'Dirección',
  ubicacion: 'Ubicación',
  numero: 'Número',
}

function legible(clave) {
  if (ACENTOS[clave]) return ACENTOS[clave]
  const conEspacios = String(clave).replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase()
  return conEspacios.charAt(0).toUpperCase() + conEspacios.slice(1)
}
