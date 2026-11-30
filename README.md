# TourismEasy

TourismEasy es una plataforma web para descubrir Santander, Colombia. Conecta a viajeros con empresas y experiencias turísticas, e incluye información de accesibilidad para ayudar a distintas personas a planear sus viajes.

## Funcionalidades

- Exploración de destinos, planes turísticos, hospedajes y transporte.
- Metaverso 3D de Santander con consentimiento explícito antes de cargar A-Frame desde su CDN, siete provincias explorables, mapa con límites y relieve, recorrido en primera persona con gravedad, detección del suelo y colisiones. Incluye controles de teclado, joysticks táctiles y una interfaz adaptada a celulares; permite salir al sitio principal desde la experiencia.
- Mapa interactivo de destinos de Santander en la portada, incluidos municipios, corregimientos y otros lugares. Sus marcadores son puntos dibujados en Canvas tanto en móvil como en computador para mantener una presentación uniforme. Las coordenadas de los municipios se guardan en `CIUDADES`; las de los destinos adicionales se guardan en el artículo de `CONTENIDO_PORTADA`. El panel permite buscar y seleccionar una ubicación, ajustarla en el mini mapa y decidir si se muestra en el mapa público.
- Acceso para administración y empresas, con solicitud de registro empresarial.
- Notificación por correo a las cuentas de administración activas cuando llega una solicitud empresarial o de artesano; el mensaje indica la sección del panel que se debe revisar e incluye un enlace al acceso.
- Carrusel administrable de destinos de Santander, con paginación responsive y navegación con flechas. Los municipios iniciales se consultan de `CIUDADES`; los nuevos lugares se crean desde el panel y sus tarjetas y artículos se guardan en `CONTENIDO_PORTADA`. Se pueden actualizar imágenes, videos y ubicaciones sin agregar municipios al catálogo oficial.
- Atención y contacto de viajeros por WhatsApp; no se crean cuentas de viajeros.
- Registro de clics de WhatsApp para empresas y artesanos. Los paneles muestran estadísticas y paginan los registros recientes de diez en diez; el backend determina la cuenta desde la sesión.
- Gestión de servicios y productos artesanales.
- Reseñas y reacciones de viajeros.
- Perfiles y preferencias de administración y empresas.
- Descarga de auditoría mensual para administración en un libro Excel con resumen y detalle completo, sin modificar los registros guardados.
- Menú de accesibilidad compartido: cambio de idioma, ajuste y restablecimiento del tamaño del texto, alto contraste y lectura en voz alta cuando el navegador lo admite. El pie de página incluye una declaración de accesibilidad emergente con herramientas disponibles, referencias normativas y datos de contacto; es informativa y no representa una certificación de conformidad.
- Pie de página compartido con cuatro enlaces en Plataforma, Soporte y Legal, redes sociales y acceso a las preferencias de cookies sin recargar la página. El botón de guardado queda separado de las opciones y con un espacio inferior compacto; al guardarlas, la ventana se cierra y aparece una confirmación flotante temporal. Incluye una ventana de reporte de problemas con teléfono, WhatsApp y correo; el copyright existente se conserva sin duplicarlo.
- Aviso de privacidad en la primera visita para aceptar todas las preferencias, guardar solo las necesarias o personalizar opciones. La elección se conserva en el navegador; se puede revisar o cambiar desde la ventana **Preferencias de cookies** del pie de página, sin recargar la página. Las opciones de análisis y marketing se guardan, pero actualmente no habilitan servicios externos.
- CAPTCHA verificado en el servidor para los inicios de sesión, y recuperación de contraseña con enlace por correo.
- Límites de seguridad configurables por administración para login, cambio de contraseña, recuperación y confirmación de dispositivos.
- Vista separada de **Plataforma** para la administración de límites de seguridad y colores globales del sitio.
- Menú de sesión compartido con opciones separadas por rol para administradores, empresas y artesanos.
- Confirmaciones, notificaciones y avisos de cambios sin guardar reutilizados en los paneles que los integran.
- Sesiones de administración, empresas y artesanos administradas por el servidor, con vencimiento tras 10 minutos de inactividad y cierre manual.
- Recuperación de contraseña por correo electrónico para administración, empresas y artesanos del e-commerce.
- Asistente virtual Sue para preguntas sobre turismo en Santander. Consulta en la base de datos transportes, hospedajes, planes, empresas, artesanos, productos artesanales, festividades y municipios; si Groq no está disponible, responde directamente con esos datos.
- Carga de imágenes mediante Cloudinary.

## Tecnologías

- Interfaz: HTML, CSS y JavaScript.
- Backend: PHP.
- Base de datos: PostgreSQL mediante PDO.
- Correo: PHPMailer, instalado con Composer.
- Servicios externos: Groq para el asistente, Cloudinary para imágenes, Leaflet desde un CDN y mapas de OpenStreetMap.
- Glosario local de español a inglés para la interfaz, aplicado también al contenido dinámico reconocido.

## Requisitos

- PHP 7.3 o posterior con `pdo_pgsql`, `mbstring`, `curl` y `zip`. Para SMTP cifrado se requiere `openssl`. `fileinfo` habilita la validación MIME de imágenes.
- Composer.
- PostgreSQL 9.5 o posterior (el esquema usa `ON CONFLICT`) y su cliente `psql` o una herramienta gráfica como pgAdmin.
- Una base de datos inicializada con el esquema del proyecto.

## Instalación y ejecución local

1. Clona el repositorio y entra en la carpeta del proyecto.
2. Instala las dependencias de PHP:

   ```sh
   composer install
   ```

3. Crea la base de datos e importa el esquema y los datos de referencia. Sigue la [guía de la base de datos](db/README.md).
4. Configura la conexión PostgreSQL de [con_db/db.php](con_db/db.php) para tu instancia local. La configuración está en un archivo versionado; no publiques cambios que incluyan credenciales.
5. Configura los servicios externos que necesites. Copia `api/config.local.php.example` como `api/config.local.php` y agrega tus credenciales locales. El asistente puede usar `GROQ_API_KEY` o `groq_key` en ese archivo. `api/config.local.php` está excluido de Git: en el servidor debes cargarlo por separado y mantenerlo privado. Cloudinary y el correo aún tienen credenciales configuradas en el código; no los habilites en un entorno compartido hasta migrarlas a una configuración local y no versionada.
6. Desde la raíz del proyecto, inicia el servidor integrado de PHP:

   ```sh
   php -S localhost:8000
   ```

7. Abre [http://localhost:8000](http://localhost:8000).

El servidor integrado de PHP es para desarrollo local, no para producción. Para desplegar, utiliza un servidor web compatible con PHP y configura la base de datos, HTTPS, permisos y credenciales fuera del código versionado.

### Autoría y derechos de autor

El aviso del pie de página y [CREDITOS.md](CREDITOS.md) identifican a los autores del código y del logo originales, y describen el origen reportado de imágenes y videos del sitio. Revisen las condiciones de Google Flow y las licencias o autorizaciones de las imágenes descargadas desde Google. La atribución no es una licencia de software ni concede permisos específicos de reutilización; no se ha agregado una licencia al proyecto.

### Página 404

La página personalizada está en [404.html](404.html). En Apache, `.htaccess` configura su uso y conserva el estado HTTP 404. La ruta configurada corresponde al despliegue actual bajo `/Tourismeasy/`; si cambia el nombre o la ubicación de esa carpeta, actualiza el prefijo de `ErrorDocument` y el de la etiqueta `base` de `404.html`. La etiqueta `base` permite que sus recursos y enlaces sigan apuntando a la raíz del sitio aunque el navegador conserve la URL inexistente. Apache debe permitir el uso de `.htaccess` para que la regla tenga efecto; asegúrate de subir tanto `.htaccess` (incluidos los archivos ocultos) como `404.html` y de que `AllowOverride` permita `FileInfo` o `All`. Si Apache muestra su página genérica, la regla no se está aplicando o no encuentra el documento personalizado. Otros servidores web deben configurarse para servir `404.html` con estado HTTP 404. El servidor integrado de PHP documentado arriba no procesa `.htaccess`, así que en desarrollo local hay que abrir `/404.html` directamente para verla.

### Traducción al inglés

El idioma inglés se aplica inmediatamente con un glosario local de palabras y frases conocidas; no hace solicitudes a MyMemory ni consume una cuota externa. También se procesa contenido dinámico cuando coincide con una frase del glosario. Los textos arbitrarios de backend (por ejemplo, nombres o descripciones ingresados por usuarios) requieren una traducción explícita en el glosario; no se traducen automáticamente.

## Estructura principal

| Ruta | Contenido |
| --- | --- |
| [index.html](index.html) | Página principal. |
| [html/](html/) | Páginas de acceso, perfiles, paneles y catálogos. |
| [metaverso/](metaverso/) | Experiencia 3D, estilos y lógica del metaverso de Santander. |
| [css/](css/) | Estilos de la interfaz. |
| [js/](js/) | Lógica de las páginas y controladores del navegador. |
| [js/artesano-product-dashboard.js](js/artesano-product-dashboard.js) | Filtros, paginación y estadísticas del panel de productos de artesanos. |
| [componentes/](componentes/) | Componentes compartidos de interfaz y contenido. |
| [login/](login/), [recuperacion/](recuperacion/), [resenas/](resenas/) | Endpoints de cuentas, recuperación y reseñas. |
| [planes/](planes/), [hospedaje/](hospedaje/), [transporte/](transporte/) | Endpoints de servicios turísticos. |
| [e-commerce/](e-commerce/) | Endpoints de productos y cuentas de artesanos. |
| [admin/](admin/) | Endpoint de contenido administrable de portada. |
| [api/](api/) | Asistente y configuración de servicios externos. |
| [con_db/](con_db/) | Conexión PDO y utilidades de sesión. |
| [db/](db/) | Esquema inicial, datos de referencia y migraciones de PostgreSQL. |
| [functions/](functions/) | Funciones PostgreSQL invocadas por los endpoints y procesos del backend. |
| [triggers/](triggers/) | Triggers de historial y actualización de fechas. |
| [mapa_interactuable/](mapa_interactuable/) | JavaScript y estilos del mapa turístico de la portada. |
| [img/](img/), [videos/](videos/) | Recursos multimedia del sitio. Las imágenes subidas se alojan en Cloudinary. |

Leaflet 1.9.4 se carga desde el CDN de unpkg mediante etiquetas `<link>` y `<script>` en [index.html](index.html); no se instaló ni descargó con un comando o gestor de paquetes. Los mosaicos del mapa se solicitan a OpenStreetMap y muestran su atribución en pantalla.

## Componentes compartidos

Los componentes se cargan desde las páginas que los usan; no requieren un proceso de compilación independiente.

| Archivo | Responsabilidad |
| --- | --- |
| [componentes/ui-feedback.js](componentes/ui-feedback.js) | Diálogos de confirmación, notificaciones, comprobación de formularios modificados y cierre de sesión para las páginas integradas. |
| [componentes/panel-modals.js](componentes/panel-modals.js) | Apertura, cierre y confirmación de salida de los modales de edición de hospedaje, planes y transporte. |
| [componentes/modal.js](componentes/modal.js) | Modal reutilizable con apertura/cierre y control de atributos ARIA para cualquier vista. |
| [componentes/toast.js](componentes/toast.js) | Sistema de notificaciones flotantes tipo toast para mensajes de éxito, error o información. |
| [componentes/boton-accion.js](componentes/boton-accion.js) | Botones de acción reutilizables con eventos personalizados para acciones de CTA. |
| [componentes/lista-tarjetas.js](componentes/lista-tarjetas.js) | Renderer genérico para listas de tarjetas y contenido dinámico en páginas de catálogo. |
| [componentes/panel-filtros.js](componentes/panel-filtros.js) | Panel de filtros reutilizable que captura el formulario y dispara eventos de búsqueda/filtro. |
| [componentes/panel_empresa_servicios.css](componentes/panel_empresa_servicios.css) | Estilos compartidos de los paneles de servicios de empresas. |
| [componentes/click-metrics-dashboard.js](componentes/click-metrics-dashboard.js) | Plantilla del tablero de clics de WhatsApp reutilizada por los paneles compatibles. |
| [componentes/destinos.js](componentes/destinos.js) y [componentes/articulos.js](componentes/articulos.js) | Contenido descriptivo de destinos y fichas de municipios. |
| [componentes/footer.js](componentes/footer.js) | Pie de página compartido y ventanas emergentes informativas, incluida la declaración de accesibilidad. |
| [menu_accesibilidad/menu.js](menu_accesibilidad/menu.js) y [menu_accesibilidad/menu.css](menu_accesibilidad/menu.css) | Menú flotante de accesibilidad, preferencias de presentación y carga del traductor local. |

### Convención de organización

- La capa de base de datos sigue en [functions/](functions/) como funciones PostgreSQL y SQL reutilizables.
- Los elementos repetidos de interfaz quedan en [componentes/](componentes/), sin crear capas extra de servicios o repositorios innecesarias.
- Las páginas de negocio viven en sus carpetas específicas, como [e-commerce/](e-commerce/), [hospedaje/](hospedaje/), [planes/](planes/), [transporte/](transporte/) y [admin/](admin/).
- La lógica de navegador y UI compartida no se duplica; se reutiliza desde un mismo componente base para mantener el proyecto claro y mantenible.

El panel artesanal reutiliza el tablero de clics, con datos limitados por la sesión de artesano. Para una base nueva, el esquema y las funciones relacionados se describen en [db/README.md](db/README.md); las funciones SQL no se ejecutan automáticamente al cargar PHP.

### Uso práctico de los componentes

Los componentes compartidos se cargan directamente en la vista que los usa con etiquetas `<script>` normales, sin pipeline ni compilación. La idea es mantenerlos reutilizables y simples.

```html
<script src="../componentes/modal.js"></script>
<script src="../componentes/toast.js"></script>
<script src="../componentes/boton-accion.js"></script>
<script src="../componentes/filtro-chips.js"></script>
```

#### Modal reutilizable

- Usa botones con `data-open-modal="idDelModal"`.
- El modal debe tener `id="idDelModal"` y el cierre con `[data-close-modal]`.
- El componente se inicializa solo con su selector por defecto, por lo que no hace falta más configuración.

```html
<button type="button" data-open-modal="miModal">Abrir</button>
<div id="miModal" class="modal" aria-hidden="true">
  <button type="button" data-close-modal>Cerrar</button>
</div>
```

#### Toast

```js
window.TourismEasyToast.show('Guardado correctamente.', { type: 'success', duration: 2500 });
```

#### Botón de acción

```html
<button type="button" data-cta="guardar">Guardar</button>
```

```js
document.addEventListener('cta:click', (event) => {
  console.log('Acción:', event.detail.action);
});
```

#### Filtros tipo chips

```html
<div data-filter-chip-group>
  <button type="button" data-filter-chip="todos" class="active">Todos</button>
  <button type="button" data-filter-chip="activos">Activos</button>
  <button type="button" data-filter-chip="inactivos">Inactivos</button>
</div>
```

```js
document.addEventListener('filter:change', (event) => {
  console.log(event.detail.value);
});
```

#### Tabla reutilizable

```html
<table data-table-data>
  <thead>
    <tr>
      <th>Nombre</th>
      <th>Estado</th>
    </tr>
  </thead>
  <tbody></tbody>
</table>
```

```js
window.TourismEasyTableData.render({
  selector: '[data-table-data]',
  rows: [{ nombre: 'Empresa A', estado: 'ACTIVO' }],
  columns: [
    { key: 'nombre' },
    { key: 'estado', value: (row) => '<span class="status-badge status-badge--active">' + row.estado + '</span>' }
  ],
  emptyText: 'Sin resultados'
});
```

### Reglas de uso

- No crear nuevas capas de servicios ni repositorios si la lógica es simple y se reutiliza en la misma página.
- Si un patrón se repite dos o más veces, conviene moverlo a [componentes/](componentes/).
- Mantener los nombres de archivo descriptivos y en español cuando se trata de UI reutilizable.
- Usar eventos personalizados (`CustomEvent`) para comunicar acciones entre componentes y páginas, sin acoplar demasiado el JavaScript.

## Configuración y seguridad

- No guardes claves API, contraseñas SMTP, credenciales de Cloudinary ni contraseñas de la base de datos en Git. **La configuración actual del proyecto todavía contiene credenciales en archivos versionados**: no las reutilices en un despliegue compartido. Rótalas si siguen activas y migra la configuración a variables de entorno o archivos locales ignorados por Git.
- `.gitignore` excluye `con_db/db.php`, `api/cloudinary_config.php` y `recuperacion/servicio_correo.php` para evitar que nuevos archivos no rastreados con esos nombres se agreguen por accidente. Como ya están rastreados por Git, esas reglas no los quitan del repositorio ni del historial; hay que migrar la configuración antes de dejar de rastrearlos. `api/config.local.php` sí es local y está ignorado.
- La llave Groq puede configurarse en el archivo local ignorado `api/config.local.php` o como variable de entorno `GROQ_API_KEY`. No la escribas en archivos versionados ni la compartas. En esta versión, la conexión PostgreSQL, Cloudinary y SMTP siguen configurados directamente en [con_db/db.php](con_db/db.php), [api/cloudinary_config.php](api/cloudinary_config.php) y [recuperacion/servicio_correo.php](recuperacion/servicio_correo.php), respectivamente.
- La sesión autenticada vive en el servidor y se identifica mediante la cookie de sesión de PHP (`HttpOnly`, `SameSite=Lax` y `Secure` cuando se detecta HTTPS). La inactividad vence a los 10 minutos; cerrar sesión invalida la sesión en el servidor. La cookie `te_device` es un token opaco de reconocimiento del dispositivo (400 días), también `HttpOnly`, `SameSite=Lax` y `Secure` cuando se detecta HTTPS; reconocer el dispositivo no prolonga una sesión vencida. Los navegadores pueden mostrar estas cookies en sus herramientas de desarrollo; `HttpOnly` impide que el JavaScript de la página las lea. Las claves de interfaz `te_session` y `te_ecommerce_session` solo conservan el rol y, para empresas, el tipo de servicio: no deben guardar identificadores, correos, nombres ni credenciales. Las listas públicas (por ejemplo, municipios) y preferencias de presentación pueden almacenarse en el navegador; no autentican al usuario. El historial de Sue se mantiene en memoria y se borra al recargar la página.
- En las herramientas de red del navegador es normal ver las respuestas HTML, CSS, JavaScript y JSON que el sitio necesita. PHP debe ejecutarse en el servidor: el navegador puede mostrar la solicitud y su respuesta, pero no debería recibir el código fuente PHP. No incluyas secretos en HTML o JavaScript; limita los datos personales enviados por cada endpoint a los necesarios para esa pantalla.
- Los registros insertados por el esquema son datos iniciales/de demostración; reemplázalos y revisa las cuentas antes de usar la plataforma en producción.

## Base de datos

El detalle del esquema, las instrucciones de instalación desde cero y la carga de funciones SQL están en [db/README.md](db/README.md). El repositorio actual no contiene el DWH ni documentación de un almacén analítico; la aplicación usa PostgreSQL directamente para las operaciones descritas arriba.
