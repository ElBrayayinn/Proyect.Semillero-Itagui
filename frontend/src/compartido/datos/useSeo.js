/**
 * Metadatos de la página en el documento.
 *
 * El backend ya resuelve el bloque `seo` de cada ficha —título, descripción,
 * canónica, Open Graph, hreflang y JSON-LD—; aquí solo se escribe en el `head`.
 * Nada se calcula: si el título de la pestaña difiere del que Google indexa es
 * porque alguien lo reescribió en el cliente, y esa tentación no existe si el
 * hook solo sabe copiar.
 *
 * En una SPA el `head` es estado compartido: la ficha anterior deja sus
 * etiquetas puestas. Por eso todo lo que este hook escribe va marcado con
 * `data-seo` y se retira al desmontar, en vez de acumularse navegación tras
 * navegación.
 */

import { useEffect } from 'react'

const MARCA = 'Turismo Itagüí'
const SELLO = 'data-seo'

function etiquetaMeta(clave, valor, esPropiedad = false) {
  if (!valor) return
  const atributo = esPropiedad ? 'property' : 'name'
  const etiqueta = document.createElement('meta')
  etiqueta.setAttribute(atributo, clave)
  etiqueta.setAttribute('content', valor)
  etiqueta.setAttribute(SELLO, '')
  document.head.appendChild(etiqueta)
}

function enlace(rel, href, extra = {}) {
  if (!href) return
  const etiqueta = document.createElement('link')
  etiqueta.setAttribute('rel', rel)
  etiqueta.setAttribute('href', href)
  for (const [clave, valor] of Object.entries(extra)) etiqueta.setAttribute(clave, valor)
  etiqueta.setAttribute(SELLO, '')
  document.head.appendChild(etiqueta)
}

function estructurado(datos) {
  if (!datos) return
  const guion = document.createElement('script')
  guion.type = 'application/ld+json'
  guion.textContent = JSON.stringify(datos)
  guion.setAttribute(SELLO, '')
  document.head.appendChild(guion)
}

/**
 * @param {{titulo?:string, descripcion?:string, canonica?:string, og?:object,
 *          twitter?:object, hreflang?:Array, jsonLd?:object|Array,
 *          indexable?:boolean}|null} seo
 */
export function useSeo(seo) {
  useEffect(() => {
    if (!seo) return undefined

    const titulo = seo.titulo?.includes(MARCA) ? seo.titulo : `${seo.titulo ?? MARCA} · ${MARCA}`
    const anterior = document.title
    document.title = titulo

    // Una vista que todavía no cargó no debe indexarse con su esqueleto, y una
    // pantalla privada (Mi recorrido) no debe indexarse nunca.
    if (seo.indexable === false) etiquetaMeta('robots', 'noindex, follow')

    etiquetaMeta('description', seo.descripcion)
    enlace('canonical', seo.canonica)

    for (const alternativa of seo.hreflang ?? []) {
      enlace('alternate', alternativa.url, { hreflang: alternativa.idioma })
    }

    const og = seo.og ?? {}
    etiquetaMeta('og:type', og.tipo, true)
    etiquetaMeta('og:title', og.titulo ?? seo.titulo, true)
    etiquetaMeta('og:description', og.descripcion ?? seo.descripcion, true)
    etiquetaMeta('og:url', og.url ?? seo.canonica, true)
    etiquetaMeta('og:image', og.imagen, true)
    etiquetaMeta('og:site_name', og.sitio ?? MARCA, true)
    etiquetaMeta('og:locale', og.localidad ?? 'es_CO', true)

    const twitter = seo.twitter ?? {}
    etiquetaMeta('twitter:card', twitter.tarjeta ?? 'summary')
    etiquetaMeta('twitter:title', twitter.titulo ?? seo.titulo)
    etiquetaMeta('twitter:description', twitter.descripcion ?? seo.descripcion)
    etiquetaMeta('twitter:image', twitter.imagen)

    for (const bloque of [].concat(seo.jsonLd ?? [])) estructurado(bloque)

    return () => {
      document.title = anterior
      for (const etiqueta of document.head.querySelectorAll(`[${SELLO}]`)) etiqueta.remove()
    }
  }, [seo])
}

/**
 * Metadatos de una vista fija, que no salen de una ficha de la base.
 * Se memoriza fuera del hook porque el objeto literal cambiaría en cada render.
 */
export function seoDePagina({ titulo, descripcion, ruta, imagen = null, indexable = true }) {
  const canonica = `${window.location.origin}${ruta ?? window.location.pathname}`

  return {
    titulo,
    descripcion,
    canonica,
    indexable,
    og: { tipo: 'website', titulo, descripcion, url: canonica, imagen, sitio: MARCA },
    twitter: { tarjeta: imagen ? 'summary_large_image' : 'summary', titulo, descripcion, imagen },
  }
}

export default useSeo
