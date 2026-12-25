# Digital & Books

> **El libro digital que cobró vida.**  
> Motor editorial interactivo de código abierto (Licencia **MIT**) con física realista de papel doblado, fotografías y videos en bucle, sonido acústico en vivo, cuadernos de notas para lectores, lectura **offline (PWA)**, **Modo Firma** y arquitectura lista para **Google Firebase Hosting** y **Google Play Billing**.

---

## ¿Qué es Digital & Books?

**Digital & Books** nace para romper la rigidez del PDF tradicional y devolver el tacto, el silencio y la presencia de un libro físico al mundo digital.

Las páginas de lectura (**1 a 49**) se muestran a **pantalla completa pura**, sin menús, sin barras ni flechas que distraigan. Todo el taller de creación vive oculto detrás de un **candado permanente en la página 50**, desde donde el autor puede personalizar la obra, añadir zonas de notas para alumnos o lectores, elegir encuadernación en piel o lino, configurar monetización y **sellar el libro con su firma**.

---

## Características principales

- **Física diagonal realista de papel:** Arrastra desde cualquier esquina o borde (o usa rueda/teclado) para doblar la hoja con sombra dinámica, grosor real en los cantos laterales y reverso reflejado con precisión.
- **Imágenes vivas y videos en bucle:** Cada marco editorial soporta clips `MP4` / `WebM` / `MOV` silenciosos en bucle (incluso arrastrando el video directamente desde tu escritorio sobre la página).
- **Sonido realista de papel en tiempo real:** Síntesis acústica mediante Web Audio API acoplada a la velocidad del arrastre, sin depender de archivos de audio pesados.
- **Cuadernos de notas para lectores (educación y diarios):** Inserta bloques editables con estilo **rayas, cuadrícula, puntos o en blanco**. Cada lector o estudiante escribe y guarda sus apuntes de forma privada y automática en su propio dispositivo, **incluso si el libro ya está sellado**.
- **Portadas tipo piel, lino y revista:** 6 acabados de encuadernación (*Piel Espresso, Piel Burdeos, Piel Biblioteca, Piel Medianoche, Lino Marfil y Revista Editorial*).
- **Lienzo magnético libre por página:** Arrastra textos (5 tipografías), imágenes, videos, emojis y zonas de notas con guías magnéticas automáticas, rotación, opacidad, capas, modo en blanco y deshacer.
- **Modo Firma y sellado del autor:** Sustituye el candado de la página 50 por la firma del autor (trazada a mano o en tipografía caligráfica) junto con sello de lacre y exportación de `book-config.sealed.json` para despliegues inmutables.
- **PWA Offline + Service Worker:** Instalable en iOS, Android, macOS, Windows y Linux para leer las 50 páginas sin conexión a internet.
- **Ecosistema Google y monetización escalable:**
  - `firebase.json` listo para desplegar en **Firebase Hosting**.
  - Adaptador nativo para **Google Play Billing** vía **Digital Goods API** al empaquetar la PWA como Trusted Web Activity (**TWA**) en Google Play Store.
  - Opciones adicionales: **Stripe Payment Link** (`?unlocked=1`) o **código de acceso manual**.
- **Protección de autoría:** Aviso legal en el colofón, marca de agua discreta configurable y bloqueo opcional de clic derecho/arrastre de imágenes.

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
4. Desde el estudio tendrás acceso a 4 secciones:
   - **Instructivo:** Guía paso a paso, instalación PWA offline, licencia MIT y enlaces de comunidad.
   - **Lienzo libre:** Editor magnético por página (textos, media, URL, emojis y **Notas** del lector).
   - **Portada piel:** Selección de material de encuadernación, título, subtítulo y edición.
   - **Firma y Pago:** Derechos de autor, marca de agua, **Google Play Billing / Stripe / Código**, **Modo Firma**, sello de lacre y exportación a `.json`.

> **Edición sellada inmutable:** Antes de publicar tu copia definitiva en hosting, exporta `book-config.sealed.json` desde **Firma y Pago** o abre tu despliegue con `?sealed=1` para ocultar el candado de la página 50 dejando la firma del autor al frente.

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
│   ├── components/         # Visor 3D, páginas, lienzo libre, firma, PWA y aviso offline
│   ├── data/               # Historia fundacional de 50 páginas (Digital & Books)
│   ├── hooks/              # Hooks de instalación PWA y conectividad
│   ├── types/              # Modelos de portada, lienzo, notas, firma y monetización
│   └── utils/              # Audio procedural, almacenamiento local/IndexedDB y Play Billing
├── firebase.json           # Configuración nativa para Firebase Hosting
├── vite.config.ts          # Vite + vite-plugin-pwa (Service Worker y Web App Manifest)
└── LICENSE                 # Licencia MIT
```

---

## Invitación a colaborar

**Digital & Books** está abierto a creadores, educadores, diseñadores editoriales y desarrolladores que quieran llevar el libro digital al siguiente nivel.

Si te gusta la idea, puedes contribuir de muchas formas:

- **Reportar mejoras o errores:** Abre un *Issue* describiendo el caso o idea.
- **Nuevos diseños editoriales:** Propón plantillas para cuentos infantiles, libros escolares, recetarios, portafolios o revistas.
- **Nuevas encuadernaciones y temas:** Más texturas de piel, tela, papel reciclado o esquemas de color.
- **Accesibilidad y traducción:** Traducciones a otros idiomas, navegación asistida y mejoras táctiles.
- **Pull Requests:** Haz fork del proyecto, crea una rama con tu mejora (`git checkout -b feat/mi-mejora`), ejecuta `npm run lint && npm run build` y envía tu PR.

¿Quieres apoyar el desarrollo continuo del proyecto?  
Puedes hacerlo a través de **GitHub Sponsors** (configura tu enlace en la pestaña **Firma y Pago** del estudio).

---

## Licencia

Distribuido bajo la **Licencia MIT**. Consulta el archivo [`LICENSE`](./LICENSE) para más detalles.  
Eres libre de usar, modificar, estudiar, desplegar y monetizar tus propias ediciones creadas con **Digital & Books**.
