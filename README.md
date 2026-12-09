# Taller de Poesía — Editor métrico interactivo en español

Aplicación web educativa estática (HTML, CSS y JavaScript puro) pensada para aprender y experimentar con la métrica y la rima en español, lista para publicarse en **GitHub Pages** sin servidor local.

## Características principales

- **Modos de trabajo separados**: el análisis histórico organiza autores y obras de Wikisource; el modo creación muestra el diccionario de rimas. Cada modo conserva su poema, forma métrica y opciones al cambiar de pestaña.
- **Selector de estrofas y tipo de rima**: Verso libre, cuarteto, serventesio, redondilla, cuarteta, copla, seguidilla simple y compuesta, pareado, terceto, lira, quintilla, sexteto, octava real, décima espinela, soneto clásico, romance y haiku, con rima consonante, asonante o libre.
- **Estrofas personalizadas**: Define de 1 a 30 versos por estrofa, la medida silábica, el grupo de rima y el tipo de rima (asonante, consonante o verso suelto) de cada verso. El patrón se repite y se evalúa de forma independiente en cada estrofa.
- **Análisis métrico no categórico**: Cuenta las sílabas de cada verso y señala si coincide con el canon seleccionado sin restringir la creación poética. «¡Flexibiliza!» permite aceptar una variación de ±1 sílaba por verso en las formas comunes. En las formas estróficas repetibles, comprueba el esquema de rima dentro de cada estrofa, permitiendo que cambie entre estrofas.
- **Licencias métricas interactivas**: Detecta y subraya visualmente **sinalefa**, **hiato**, **diéresis**, **sinéresis** y **ley del acento final**, con casillas para activarlos o desactivarlos y globos explicativos (*hover balloons*) con ejemplos.
- **Diccionario de rimas y temáticas**: Sugiere palabras que riman en consonante o asonante mediante la API pública de **Datamuse** (`v=es`), filtradas en español y agrupables por temáticas (*naturaleza, amor, desamor, tiempo, noche, mar, cielo, alma, luz, sombra, sueños, ciudad, música, viaje, otoño, fuego, silencio* o búsqueda libre).
- **Enlace directo a Goodrae (RAE)**: Abre el diccionario inverso [Goodrae](https://recursosdidacticos.es/goodrae/) con la terminación del verso seleccionado.
- **Biblioteca de Wikisource**: Filtra autores por época, consulta sus obras en Wikisource y carga el texto seleccionado directamente en el analizador, sin guardar los poemas en el proyecto.
- **Paginación de poemas extensos**: En el modo histórico, las páginas tienen como objetivo 28 versos y los cortes ocurren solo entre estrofas. Una estrofa de más de 28 versos se muestra completa en una página. El botón de copiar conserva el poema completo.
- **Copiar poema**: Botón de un clic para copiar el título y los versos listos para pegar en cualquier documento.

## Estructura del proyecto

```text
poesia/
├── index.html        # Estructura HTML principal
├── README.md         # Documentación del proyecto
├── LICENSE
├── css/
│   └── styles.css    # Estilos, tema claro/oscuro, subrayados y globos informativos
├── js/
│   ├── metrics.js    # Motor de silabificación, licencias métricas y claves de rima
│   ├── stanzas.js    # Catálogo de estrofas y evaluación orientativa
│   ├── rhyme.js      # Cliente Datamuse (v=es), filtro en español y enlaces Goodrae
│   ├── wikisource.js # Catálogo de obras y carga de textos desde la API
│   └── app.js        # Controlador de la interfaz y eventos del editor
└── data/
│   ├── authors.json       # Catálogo de 100 autores en cinco periodos
│   └── poems.schema.json  # Esquema para exportaciones locales opcionales
├── scripts/
│   └── import_wikisource.py  # Exportador local opcional; no lo usa la web
└── tests/
    └── test_import_wikisource.py
```

## Biblioteca de Wikisource

El catálogo de [`data/authors.json`](./data/authors.json) contiene 100 poetas y
sus periodos. Al elegir un autor, la aplicación consulta la API de MediaWiki de
Wikisource en español: primero busca la categoría `Poesías de <autor>` y, si
está vacía, prueba los enlaces de su página `Autor:`. El selector de obras
muestra el resultado sin salir de la aplicación.

Al seleccionar una obra, se obtiene su HTML parseado desde Wikisource, se
comprueba si el cuerpo contiene enlaces internos a poemas o secciones. Si es un
índice, la aplicación ofrece esos enlaces en un selector adicional y continúa
el recorrido hasta llegar al texto del poema. Solo entonces carga sus versos
en el editor para analizarlos. El texto se mantiene en la sesión del navegador:
no se añade a los archivos del proyecto ni se almacena en un corpus propio. La
ficha incluye un enlace a la página fuente para atribución y consulta.

La aplicación necesita conexión a internet para consultar Wikisource. La
disponibilidad depende de cómo esté catalogado cada autor allí; si no existe
una categoría poética ni una página de autor con obras, el selector lo informa
sin buscar coincidencias ambiguas. Los textos se sirven directamente desde
Wikisource, cuyas páginas fuente determinan sus condiciones de uso.

## Modos de trabajo

La pestaña **Modo análisis histórico** sitúa el catálogo de autores y épocas
antes de los selectores métricos y muestra el poema junto a su análisis. La
pestaña **Modo creación** oculta el catálogo y coloca el diccionario de rimas
debajo del editor y el análisis. Cada pestaña conserva por separado el texto,
el título, la forma, la rima y las licencias métricas. Se puede cambiar entre
ellas con las flechas izquierda/derecha del teclado.
En el modo histórico, el área de texto se ajusta al contenido de la página
visible; los poemas extensos se dividen entre estrofas completas y conservan el
texto completo al navegar o copiarlo.

El esquema y el importador de `scripts/` son herramientas opcionales para
quien quiera crear una copia local revisada; no participan en el flujo web ni
se generan datos de poemas al compilar o publicar la aplicación.

## Licencia

Este proyecto se distribuye bajo la [Licencia MIT](./LICENSE).
