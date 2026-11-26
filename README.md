# Taller de Poesía — Editor métrico interactivo en español

Aplicación web educativa estática (HTML, CSS y JavaScript puro) pensada para aprender y experimentar con la métrica y la rima en español, lista para publicarse en **GitHub Pages** sin servidor local.

## Características principales

- **Selector de estrofas y tipo de rima**: Verso libre, cuarteto, serventesio, redondilla, cuarteta, copla, pareado, terceto, lira, quintilla, sexteto, octava real, décima espinela, soneto clásico, romance y haiku, con rima consonante, asonante o libre.
- **Análisis métrico no categórico**: Cuenta las sílabas de cada verso y señala si coincide con el canon seleccionado sin restringir la creación poética.
- **Licencias métricas interactivas**: Detecta y subraya visualmente **sinalefa**, **hiato**, **diéresis**, **sinéresis** y **ley del acento final**, con casillas para activarlos o desactivarlos y globos explicativos (*hover balloons*) con ejemplos.
- **Diccionario de rimas y temáticas**: Sugiere palabras que riman en consonante o asonante mediante la API pública de **Datamuse** (`v=es`), filtradas en español y agrupables por temáticas (*naturaleza, amor, desamor, tiempo, noche, mar, cielo, alma, luz, sombra, sueños, ciudad, música, viaje, otoño, fuego, silencio* o búsqueda libre).
- **Enlace directo a Goodrae (RAE)**: Abre el diccionario inverso [Goodrae](https://recursosdidacticos.es/goodrae/) con la terminación del verso seleccionado.
- **Copiar poema**: Botón de un clic para copiar el título y los versos listos para pegar en cualquier documento.

## Estructura del proyecto

```text
poesia/
├── index.html        # Estructura HTML principal
├── README.md         # Documentación del proyecto
├── css/
│   └── styles.css    # Estilos, tema claro/oscuro, subrayados y globos informativos
└── js/
    ├── metrics.js    # Motor de silabificación, licencias métricas y claves de rima
    ├── stanzas.js    # Catálogo de estrofas y evaluación orientativa
    ├── rhyme.js      # Cliente Datamuse (v=es), filtro en español y enlaces Goodrae
    └── app.js        # Controlador de la interfaz y eventos del editor
```

## Publicación en GitHub Pages

1. Sube el repositorio a GitHub.
2. Ve a **Settings → Pages**.
3. En **Build and deployment**, selecciona **Deploy from a branch** (`main` y carpeta `/ (root)`).
