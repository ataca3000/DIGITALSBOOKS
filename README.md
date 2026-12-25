# Digital & Books

> **El libro digital que cobró vida.**  
> Motor editorial interactivo de código abierto (Licencia **MIT**) con física realista de papel doblado, giro 3D a pasta trasera con **broche físico**, fotografías y videos en bucle, sonido acústico en tiempo real, cuadernos de notas para lectores, **preguntas interactivas**, **terminal simulada segura**, **efectos mágicos selectivos**, plantillas compartibles en **JSON**, lectura **offline (PWA)**, **Modo Firma** y despliegue listo para **Google Firebase Hosting** y **Google Play Billing**.

---

## ¿Qué es Digital & Books?

**Digital & Books** nace para romper la rigidez del PDF tradicional y devolver el tacto, el silencio y la presencia de un libro físico al mundo digital. Sirve igual para cuentos infantiles, libros escolares, guías de programación, catálogos editoriales o presentaciones interactivas.

Las páginas de lectura (**1 a 49**) se muestran a **pantalla completa pura**, sin barras ni menús que distraigan. En la esquina inferior derecha vive un control mínimo semitransparente (listón separador/índice, enlace directo `?page=`, silencio de audio y selector de vista *izquierda / libro abierto / derecha*), y todo el taller de creación vive oculto detrás del **candado permanente de la página 50**.

---

## Características principales

- **Física diagonal realista de papel:** Arrastra desde cualquier esquina o borde (o usa rueda/teclado) para doblar la hoja con sombra dinámica, grosor real en los cantos laterales y reverso reflejado con precisión.
- **Libro cerrado en 3D + broche de latón:** Con la portada cerrada puedes deslizar o pulsar *Voltear* para girar el libro en 3D y ver la **pasta trasera personalizada** (titular, sinopsis, sello, enlace opcional y pie editorial). El **broche físico** opcional se desabrocha con sonido propio antes de empezar a leer.
- **Imágenes vivas y videos en bucle:** Cada marco editorial soporta clips `MP4` / `WebM` / `MOV` silenciosos en bucle (incluso arrastrando el video directamente desde tu computadora sobre la página).
- **Sonido realista de papel y broche en tiempo real:** Síntesis acústica mediante Web Audio API acoplada a la velocidad del arrastre, con **botón rápido de silencio** persistente.
- **3 modos de vista + listón separador:** Alterna en escritorio entre **vista izquierda**, **libro abierto (ambas páginas)** y **vista derecha**. Incluye **listón/marcador persistente**, **índice dinámico de capítulos** y **copiado de enlace directo (`?page=N`)**.
- **Cuadernos de notas para lectores (educación y diarios):** Inserta bloques editables con estilo **rayas, cuadrícula, puntos o en blanco**. Cada lector o alumno guarda sus apuntes en su dispositivo, **incluso si el libro ya está sellado**.
- **Preguntas interactivas y tarjetas *¿Sabías que?*:** Añade retos con incisos, retroalimentación suave, explicación del porqué y **bloqueo opcional de avance hasta acertar**, además de tarjetas destacadas con efecto mágico al tocarlas.
- **Simulador seguro de terminal (libros de código):** No ejecuta código real en el equipo del lector: obliga a escribir el comando esperado (uno o varios pasos), muestra pista opcional, imprime la salida simulada configurada por el autor y puede bloquear el avance hasta completar el ejercicio.
- **Efectos mágicos selectivos:** Desactivados por defecto para mantener una lectura editorial limpia. El autor decide en qué páginas clave o tarjetas *¿Sabías que?* aparecen mariposas, destellos, pétalos, luciérnagas o estrellas/confeti.
- **Plantillas compartibles (`.template.json`):** 5 presets incluidos (*Editorial Sobrio*, *Cuento Infantil Mágico*, *Cuaderno Escolar Interactivo*, *Exposición / Presentación* y *Libro de Código · Terminal*) más exportación e importación validada en archivo JSON siguiendo [`template.schema.json`](./template.schema.json).
- **Portadas tipo piel, lino y revista:** 6 acabados de encuadernación (*Piel Espresso, Piel Burdeos, Piel Biblioteca, Piel Medianoche, Lino Marfil y Revista Editorial*).
- **Modo Firma y sellado del autor:** Sustituye el candado de la página 50 por la firma del autor (trazada a mano o caligráfica) junto con sello de lacre y exportación de `book-config.sealed.json` para despliegues inmutables (`?sealed=1`).
- **PWA Offline + Service Worker:** Instalable en iOS, Android, macOS, Windows y Linux para leer sin conexión a internet.
- **Ecosistema Google y monetización escalable:** `firebase.json` listo para **Firebase Hosting** y adaptador nativo para **Google Play Billing** (Digital Goods API / TWA), además de **Stripe Payment Link** (`?unlocked=1`) o código de acceso manual.

---

## Crea tu propia obra o plantilla con IA

Como las plantillas de **Digital & Books** siguen un esquema JSON abierto y documentado en [`template.schema.json`](./template.schema.json), cualquier persona puede pedirle a su asistente de IA favorito (por ejemplo en **AI Studio**) que le genere un archivo `.template.json` listo para importar desde la página 50 → **Plantillas → Cargar archivo .json**.

### Prompt listo para copiar y pegar

```text
Crea un archivo .template.json válido para el proyecto "Digital & Books" siguiendo exactamente el esquema digital-and-books-template/v1 (https://github.com/TU-USUARIO/digital-and-books/blob/main/template.schema.json).

Tema de mi libro / curso / catálogo: [DESCRIBE TU TEMA AQUÍ]
Público objetivo: [niños / estudiantes / desarrolladores / clientes]
Acabado de portada preferido: [piel-espresso | piel-burdeos | piel-bosque | piel-medianoche | lino-marfil | revista]

Reglas obligatorias:
1. Usa "schema": "digital-and-books-template/v1".
2. Mantén "defaultMagicEffect": "none" y agrega efectos mágicos ("butterflies", "sparkles", "petals", "fireflies", "confetti") SOLO en 2 o 3 páginas clave o al tocar tarjetas "fact" (¿Sabías que?).
3. Incluye al menos:
   - Una sinopsis breve para la pasta trasera ("backCoverBadge", "backCoverHeading", "backCoverSynopsis", "backCoverFooter").
   - 2 tarjetas "fact" (¿Sabías que?).
   - 1 bloque "note" para que el lector tome apuntes.
   - 1 bloque "quiz" con explicación del porqué y "quizLockNext": true.
   - Si mi tema es técnico, agrega 1 bloque "terminal" (simulador seguro sin ejecutar código real).
4. Devuelve únicamente el JSON puro listo para guardar como mi-libro.template.json.
```

> **Consejo:** En lugar de compartir solo la URL de la app interactiva, pega en tu asistente el enlace directo a este `README.md` o a `template.schema.json` para que genere siempre archivos 100% compatibles.

---

## Inicio rápido

```bash
# 1. Clonar el repositorio
git clone https://github.com/TU-USUARIO/digital-and-books.git
cd digital-and-books

# 2. Instalar dependencias
npm install

# 3. Ejecutar en desarrollo
npm run dev

# 4. Verificar tipos y compilar para producción
npm run lint
npm run build
```

La aplicación se abre en `http://localhost:3000`.

---

## Uso del candado editorial (Página 50)

1. Avanza hasta la **última página (página 50)**.
2. Pulsa el pequeño icono de **candado**.
3. Introduce la clave inicial: **`1234`** (puedes cambiarla dentro del estudio con el icono de llave).
4. Desde el estudio tendrás acceso a 5 secciones:
   - **Instructivo:** Guía paso a paso, instalación PWA offline, licencia MIT y enlaces de comunidad.
   - **Lienzo libre:** Editor magnético por página (textos, media, URL, emojis, **Notas**, **Pregunta**, **¿Sabías que?**, **Terminal** y efecto mágico individual).
   - **Portada piel:** Material de encuadernación, vista previa **Frente / Pasta trasera**, **broche de latón**, sinopsis trasera y efecto mágico global.
   - **Plantillas:** 5 presets listos para aplicar, exportación e importación de archivos `.template.json`.
   - **Firma y Pago:** Derechos de autor, marca de agua, **Google Play Billing / Stripe / Código**, **Modo Firma**, sello de lacre y exportación de `book-config.sealed.json`.

> **Edición sellada inmutable:** Exporta `book-config.sealed.json` desde **Firma y Pago** o abre tu despliegue con `?sealed=1` para ocultar el candado de la página 50 dejando la firma del autor al frente.

---

## Despliegue en Google Firebase Hosting

El repositorio ya incluye un archivo `firebase.json` configurado para SPA y PWA (sin caché agresiva para `sw.js` y `manifest.webmanifest`, y caché inmutable para assets con hash).

```bash
npm install -g firebase-tools
firebase login
firebase init hosting   # Selecciona tu proyecto de Firebase y carpeta "dist"
npm run build
firebase deploy --only hosting
```

### Monetización con Google Play Billing (TWA)

Cuando publiques tu PWA en **Google Play Store** usando **Trusted Web Activity (TWA)** (por ejemplo, con Bubblewrap o PWABuilder):

1. Crea un producto único en **Google Play Console**.
2. Configura su **SKU** dentro de **Firma y Pago → Google Play** en el estudio.
3. El adaptador integrado (`src/utils/playBilling.ts`) usa automáticamente **Digital Goods API + Payment Request API** dentro de la app de Android para validar compras previas y procesar el desbloqueo.

> En navegadores web normales donde no existe Digital Goods API, el libro informa de manera transparente y mantiene disponible el desbloqueo por Stripe o código de acceso.

---

## Estructura principal

```text
├── public/                 # Iconos PWA (192, 512, maskable, apple-touch-icon, svg)
├── src/
│   ├── components/         # Visor 3D, pasta trasera, lienzo libre, terminal simulada, firma y controles discretos
│   ├── data/               # Historia fundacional de 50 páginas (Digital & Books)
│   ├── hooks/              # Hooks de instalación PWA y conectividad
│   ├── types/              # Modelos de portada, broche, lienzo, notas, quiz, terminal y firma
│   └── utils/              # Audio procedural, plantillas JSON, almacenamiento local/IndexedDB y Play Billing
├── template.schema.json    # Esquema JSON Draft 2020-12 oficial para plantillas compartibles
├── firebase.json           # Configuración nativa para Firebase Hosting
├── vite.config.ts          # Vite + vite-plugin-pwa (Service Worker y Web App Manifest)
└── LICENSE                 # Licencia MIT
```

---

## Invitación a colaborar

**Digital & Books** está abierto a creadores, educadores, diseñadores editoriales y desarrolladores que quieran convertir el libro digital interactivo en un estándar libre.

- **Comparte plantillas `.template.json`:** Cuentos infantiles, cuadernos escolares, guías de programación, portafolios o catálogos editoriales.
- **Reportar mejoras o errores:** Abre un *Issue* describiendo el caso o idea.
- **Nuevas encuadernaciones y efectos:** Más texturas de piel, tela, papel reciclado o efectos selectivos sutiles.
- **Accesibilidad y traducción:** Traducciones a otros idiomas, navegación asistida y mejoras táctiles.
- **Pull Requests:** Haz fork del proyecto, crea una rama (`git checkout -b feat/mi-mejora`), ejecuta `npm run lint && npm run build` y envía tu PR.

¿Quieres apoyar el desarrollo continuo del proyecto?  
Puedes hacerlo a través de **GitHub Sponsors** (configura tu enlace en la pestaña **Firma y Pago** del estudio).

---

## Licencia

Distribuido bajo la **Licencia MIT**. Consulta el archivo [`LICENSE`](./LICENSE) para más detalles.  
Eres libre de usar, modificar, estudiar, desplegar y monetizar tus propias ediciones creadas con **Digital & Books**.
