(() => {
    const API = '../../admin/contenido_portada.php';
    const list = document.getElementById('portadaDestinos');
    const editor = document.getElementById('portadaEditor');
    const status = document.getElementById('portadaEstado');
    const newButton = document.getElementById('btnNuevoDestino');
    const editorDialog = document.getElementById('portadaEditorDialog');
    const previewDialog = document.getElementById('portadaPreviewDialog');
    const previewFrame = document.getElementById('portadaPreviewFrame');
    const pagination = document.getElementById('portadaPaginacion');
    const paginationSummary = document.getElementById('portadaResumen');
    const pageLabel = document.getElementById('portadaPaginaActual');
    const previousPageButton = document.getElementById('portadaAnterior');
    const nextPageButton = document.getElementById('portadaSiguiente');
    if (!list || !editor || !status || !newButton || !editorDialog || !previewDialog || !previewFrame) return;

    let destinos = [];
    let currentPage = 1;
    const pageSize = 20;
    let csrf = '';
    let cargando = false;
    let uploadsEnCurso = 0;
    let portadaInicializada = false;
    let previewPendiente = null;
    let editorMap = null;
    let editorMarker = null;
    let geocodeController = null;
    let ultimoGeocode = 0;

    const escapeHtml = (value) => String(value == null ? '' : value).replace(/[&<>"']/g, (char) => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    }[char]));
    const adminAsset = (value) => /^(img|audio-video)\//.test(value || '') ? `../../${value}` : value;
    const slugify = (value) => String(value || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
    const parseArticle = (value) => {
        if (value && typeof value === 'object') return value;
        if (typeof value === 'string') {
            try { return JSON.parse(value); } catch (error) { return {}; }
        }
        return {};
    };
    const normalizeRows = (rows) => rows.map((row) => ({
        ...row,
        article: parseArticle(row.article),
        publicado: row.publicado === true || ['1', 't', 'true'].includes(String(row.publicado).toLowerCase())
    }));
    const compareByTitle = (a, b) => a.titulo.localeCompare(b.titulo, 'es', { sensitivity: 'base' });

    function showStatus(message, error = false) {
        status.textContent = message;
        status.classList.toggle('error', error);
        const editorStatus = document.getElementById('portadaEditorStatus');
        if (editorStatus) {
            editorStatus.textContent = message;
            editorStatus.classList.toggle('error', error);
        }
    }

    async function request(url, options = {}) {
        const response = await fetch(url, { credentials: 'include', ...options });
        const result = await response.json();
        if (!response.ok || !result.ok) throw new Error(result.error || 'No se pudo completar la solicitud.');
        return result;
    }

    async function cargar() {
        if (cargando) return;
        cargando = true;
        showStatus('Cargando destinos…');
        try {
            const result = await request(`${API}?admin=1`);
            csrf = result.csrf || '';
            portadaInicializada = result.initialized === true;
            destinos = Array.isArray(result.data) ? normalizeRows(result.data) : [];
            if (!portadaInicializada) {
                const defaultsDestinos = window.TE_DESTINOS || [];
                const defaultsArticulos = window.TE_ARTICULOS || [];
                if (defaultsDestinos.length) {
                    const initialized = await request(API, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
                        body: JSON.stringify({ action: 'bootstrap', destinos: defaultsDestinos, articulos: defaultsArticulos })
                    });
                    destinos = normalizeRows(initialized.data || []);
                    portadaInicializada = true;
                }
            }
            const municipios = await (window.TE_MUNICIPIOS_PROMISE || Promise.resolve([]));
            const guardados = destinos;
            const destinosMunicipales = municipios.map((municipio) => {
                const aliases = [municipio.key, slugify(municipio.titulo)];
                const guardado = guardados.find((item) =>
                    aliases.includes(item.key) || slugify(item.titulo) === slugify(municipio.titulo)
                );
                const mapaGuardado = guardado && guardado.article && guardado.article.mapa || {};
                return {
                    ...municipio,
                    ...(guardado || {}),
                    key: guardado ? guardado.key : municipio.key,
                    titulo: guardado ? guardado.titulo : municipio.titulo,
                    img: (guardado && guardado.img) || municipio.img,
                    publicado: guardado ? guardado.publicado : !portadaInicializada,
                    persistido: Boolean(guardado),
                    municipio: true,
                    mapaDestacado: mapaGuardado.destacado === undefined
                        ? municipio.mapaDestacado !== false
                        : mapaGuardado.destacado === true
                };
            }).sort(compareByTitle);
            const clavesMunicipales = new Set(destinosMunicipales.map((destino) => destino.key));
            const destinosAdicionales = guardados
                .filter((guardado) => !clavesMunicipales.has(guardado.key))
                .map((guardado) => {
                    const mapa = guardado.article && guardado.article.mapa || {};
                    return {
                        ...guardado,
                        municipio: false,
                        nombreMunicipio: guardado.titulo,
                        latitud: mapa.destacado === true ? Number(mapa.latitud) : null,
                        longitud: mapa.destacado === true ? Number(mapa.longitud) : null,
                        persistido: true
                    };
                });
            destinos = [...destinosMunicipales, ...destinosAdicionales].sort(compareByTitle);
            newButton.hidden = false;
            render();
            showStatus(
                municipios.length
                    ? `${destinos.length} destinos; ${destinos.filter((destino) => estadoMapaDestino(destino) === 'En mapa').length} configurados para el mapa.`
                    : `${destinos.length} destinos guardados. No se pudo cargar la lista de municipios; puedes seguir administrando los destinos existentes.`,
                !municipios.length
            );
        } catch (error) {
            showStatus(error.message + ' Verifica que importaste las funciones de contenido de portada indicadas en db/README.md.', true);
            list.innerHTML = '';
        } finally {
            cargando = false;
        }
    }

    function render() {
        const pageCount = Math.ceil(destinos.length / pageSize);
        currentPage = Math.max(1, Math.min(currentPage, pageCount || 1));
        const start = (currentPage - 1) * pageSize;
        if (pagination) {
            pagination.hidden = pageCount <= 1;
            paginationSummary.textContent = destinos.length
                ? `Mostrando ${start + 1}–${Math.min(start + pageSize, destinos.length)} de ${destinos.length} destinos`
                : 'Sin destinos';
            pageLabel.textContent = `Página ${pageCount ? currentPage : 0} de ${pageCount}`;
            previousPageButton.disabled = currentPage <= 1;
            nextPageButton.disabled = currentPage >= pageCount;
        }
        if (!destinos.length) {
            list.innerHTML = '<p class="portada-help">No hay destinos todavía. Usa “Crear destino” para agregar el primero.</p>';
            return;
        }
        list.innerHTML = destinos.slice(start, start + pageSize).map((destino) => `
            <article class="portada-card">
                <img src="${escapeHtml(adminAsset(destino.img))}" alt="${escapeHtml(destino.alt)}" loading="lazy">
                <div class="portada-card-body">
                    <span class="portada-label ${destino.publicado ? '' : 'off'}">${destino.publicado ? 'Publicado' : destino.persistido ? 'Oculto' : 'Eliminado de portada'}</span>
                    <span class="portada-label ${estadoMapaDestino(destino) === 'En mapa' ? 'map-on' : 'off'}">${escapeHtml(estadoMapaDestino(destino))}</span>
                    <h3>${escapeHtml(destino.titulo)}</h3>
                    <p>${escapeHtml(destino.desc)}</p>
                    <div class="portada-card-actions">
                        ${destino.publicado ? `<button type="button" class="portada-action preview" data-preview="${escapeHtml(destino.key)}"><i class="fa-solid fa-eye"></i> Vista previa</button>` : ''}
                        <button type="button" class="portada-action edit" data-edit="${escapeHtml(destino.key)}"><i class="fa-solid fa-pen"></i> Editar</button>
                        ${destino.persistido ? `<button type="button" class="portada-action delete" data-delete="${escapeHtml(destino.key)}"><i class="fa-solid fa-trash"></i> Eliminar</button>` : ''}
                    </div>
                </div>
            </article>`).join('');
    }

    function estadoMapaDestino(destino) {
        if (!destino.publicado) return 'No publicado';
        const mapa = destino.article && destino.article.mapa || {};
        const destacado = mapa.destacado === undefined
            ? destino.mapaDestacado !== false
            : mapa.destacado === true;
        if (!destacado) return 'Mapa desactivado';
        const latitud = Number(destino.latitud);
        const longitud = Number(destino.longitud);
        if (!coordenadasSantanderValidas(latitud, longitud)) return 'Sin coordenadas';
        return 'En mapa';
    }

    function closePreview() {
        previewPendiente = null;
        if (previewDialog.open) {
            previewDialog.close();
            window.TEUI.notifyClosed("Vista previa");
        }
        previewFrame.src = 'about:blank';
    }

    function closeEditor(notify) {
        if (!editorDialog.open) return;
        editorDialog.close();
        if (notify) window.TEUI.notifyClosed("Formulario");
    }

    function quitarMapaEditor() {
        if (geocodeController) {
            geocodeController.abort();
            geocodeController = null;
        }
        if (editorMap) {
            editorMap.remove();
            editorMap = null;
            editorMarker = null;
        }
    }

    function coordenadasValidas(latitud, longitud) {
        return Number.isFinite(latitud) && latitud >= -90 && latitud <= 90
            && Number.isFinite(longitud) && longitud >= -180 && longitud <= 180;
    }

    function coordenadasSantanderValidas(latitud, longitud) {
        return coordenadasValidas(latitud, longitud)
            && latitud >= 5.5 && latitud <= 8.5
            && longitud >= -74.5 && longitud <= -72;
    }

    function actualizarMarcadorEditor(latitud, longitud, centrar = false) {
        if (!coordenadasValidas(latitud, longitud)) return;
        const punto = [latitud, longitud];
        if (!editorMap) return;
        if (!editorMarker) {
            editorMarker = window.L.marker(punto, { draggable: true }).addTo(editorMap);
            editorMarker.on('dragend', () => {
                const ubicacion = editorMarker.getLatLng();
                if (!coordenadasSantanderValidas(ubicacion.lat, ubicacion.lng)) {
                    editorMarker.setLatLng([
                        Number(document.getElementById('pdLatitude').value),
                        Number(document.getElementById('pdLongitude').value)
                    ]);
                    document.getElementById('pdLocationStatus').textContent = 'El marcador debe permanecer dentro de Santander.';
                    return;
                }
                actualizarCoordenadasEditor(ubicacion.lat, ubicacion.lng);
            });
        } else {
            editorMarker.setLatLng(punto);
        }
        if (centrar) editorMap.setView(punto, 13);
    }

    function actualizarCoordenadasEditor(latitud, longitud) {
        document.getElementById('pdLatitude').value = latitud.toFixed(7);
        document.getElementById('pdLongitude').value = longitud.toFixed(7);
    }

    async function buscarUbicacionDestino() {
        const estadoUbicacion = document.getElementById('pdLocationStatus');
        const botonBuscar = document.getElementById('pdLocate');
        const nombre = document.getElementById('pdLocationQuery').value.trim();
        if (!nombre) {
            estadoUbicacion.textContent = 'Escribe el nombre del lugar que quieres ubicar.';
            return;
        }
        if (geocodeController) geocodeController.abort();
        const controller = new AbortController();
        geocodeController = controller;
        botonBuscar.disabled = true;
        estadoUbicacion.textContent = 'Buscando opciones de ubicación…';
        try {
            const espera = Math.max(0, 1100 - (Date.now() - ultimoGeocode));
            if (espera) await new Promise((resolve) => window.setTimeout(resolve, espera));
            const url = new URL('https://nominatim.openstreetmap.org/search');
            url.searchParams.set('format', 'jsonv2');
            url.searchParams.set('limit', '5');
            url.searchParams.set('countrycodes', 'co');
            url.searchParams.set('viewbox', '-74.5,8.5,-72,5.5');
            url.searchParams.set('bounded', '1');
            url.searchParams.set('q', `${nombre}, Santander, Colombia`);
            ultimoGeocode = Date.now();
            const response = await fetch(url, {
                signal: controller.signal,
                headers: { 'Accept-Language': 'es' }
            });
            if (!response.ok) throw new Error('No se pudo consultar el servicio de mapas.');
            const resultados = await response.json();
            const opciones = Array.isArray(resultados)
                ? resultados.filter((resultado) => coordenadasSantanderValidas(Number(resultado.lat), Number(resultado.lon)))
                : [];
            const lista = document.getElementById('pdLocationResults');
            lista.replaceChildren();
            if (!opciones.length) {
                estadoUbicacion.textContent = 'No encontramos opciones dentro de Santander. Prueba otro nombre o ubícalo manualmente en el mapa.';
                return;
            }
            opciones.forEach((opcion) => {
                const boton = document.createElement('button');
                boton.type = 'button';
                boton.className = 'portada-location-result';
                boton.setAttribute('role', 'option');
                boton.textContent = opcion.display_name || nombre;
                boton.addEventListener('click', () => {
                    const latitud = Number(opcion.lat);
                    const longitud = Number(opcion.lon);
                    document.getElementById('pdLocationQuery').value = opcion.display_name || nombre;
                    document.getElementById('pdLocationQuery').dataset.userEdited = 'true';
                    actualizarCoordenadasEditor(latitud, longitud);
                    actualizarMarcadorEditor(latitud, longitud, true);
                    lista.replaceChildren();
                    estadoUbicacion.textContent = 'Ubicación seleccionada. Puedes ajustar el marcador en el mapa.';
                });
                lista.appendChild(boton);
            });
            estadoUbicacion.textContent = `Encontramos ${opciones.length} opciones. Selecciona la ubicación correcta.`;
        } catch (error) {
            if (error.name !== 'AbortError') {
                estadoUbicacion.textContent = error.message || 'No se pudo buscar el lugar. Puedes ubicarlo manualmente en el mapa.';
            }
        } finally {
            if (geocodeController === controller) {
                botonBuscar.disabled = false;
                geocodeController = null;
            }
        }
    }

    function iniciarMapaEditor(item) {
        const mapaElemento = document.getElementById('pdLocationMap');
        const estadoUbicacion = document.getElementById('pdLocationStatus');
        if (!window.L) {
            mapaElemento.hidden = true;
            estadoUbicacion.textContent = 'No se pudo cargar el mini mapa. Puedes buscar el lugar o ingresar sus coordenadas manualmente.';
            return;
        }

        mapaElemento.hidden = false;
        const mapaGuardado = item.article && item.article.mapa || {};
        const latitudInicial = Number(item.latitud != null ? item.latitud : mapaGuardado.latitud);
        const longitudInicial = Number(item.longitud != null ? item.longitud : mapaGuardado.longitud);
        const tieneUbicacion = Number.isFinite(latitudInicial) && Number.isFinite(longitudInicial)
            && coordenadasValidas(latitudInicial, longitudInicial);
        estadoUbicacion.textContent = tieneUbicacion
            ? 'Ubicación actual. Haz clic en otro punto o arrastra el marcador para ajustarla.'
            : 'Busca el lugar o haz clic en el mapa para elegir su ubicación.';
        const centro = tieneUbicacion ? [latitudInicial, longitudInicial] : [6.8, -73.2];
        editorMap = window.L.map(mapaElemento, { scrollWheelZoom: false }).setView(centro, tieneUbicacion ? 13 : 8);
        window.L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
            maxZoom: 19,
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        }).addTo(editorMap);
        if (tieneUbicacion) actualizarMarcadorEditor(latitudInicial, longitudInicial);
        editorMap.on('click', (event) => {
            if (!coordenadasSantanderValidas(event.latlng.lat, event.latlng.lng)) {
                estadoUbicacion.textContent = 'Selecciona un punto dentro de Santander.';
                return;
            }
            actualizarCoordenadasEditor(event.latlng.lat, event.latlng.lng);
            actualizarMarcadorEditor(event.latlng.lat, event.latlng.lng);
            estadoUbicacion.textContent = 'Punto seleccionado. Puedes arrastrar el marcador para ajustarlo.';
        });
        window.requestAnimationFrame(() => editorMap && editorMap.invalidateSize());
    }

    function openPreview(key) {
        const destination = destinos.find((item) => item.key === key);
        if (!destination) return;
        const baseArticle = (window.TE_ARTICULOS || []).find((item) => item.key === destination.key) || {
            key: destination.key,
            titulo: destination.titulo,
            subtitulo: `Descubre ${destination.titulo} y planea tu próxima visita.`,
            datos: [],
            intro: destination.desc,
            secciones: [],
            ctaTexto: `¿Listo para explorar ${destination.titulo}?`
        };
        const customArticle = destination.article || {};
        const article = {
            ...baseArticle,
            ...customArticle,
            key: destination.key,
            poster: destination.img,
            badge: customArticle.badge || destination.badge || baseArticle.badge || '',
            titulo: customArticle.titulo || destination.titulo,
            subtitulo: customArticle.subtitulo !== undefined ? customArticle.subtitulo : baseArticle.subtitulo || '',
            datos: Array.isArray(customArticle.datos) ? customArticle.datos : baseArticle.datos || [],
            intro: customArticle.intro !== undefined ? customArticle.intro : baseArticle.intro || '',
            secciones: Array.isArray(customArticle.secciones) ? customArticle.secciones : baseArticle.secciones || [],
            ctaTexto: customArticle.ctaTexto !== undefined ? customArticle.ctaTexto : baseArticle.ctaTexto || ''
        };
        delete article.video;
        previewPendiente = {
            destination: {
                key: destination.key,
                img: destination.img,
                alt: destination.alt,
                badge: destination.badge,
                titulo: destination.titulo,
                desc: destination.desc
            },
            article
        };
        previewFrame.src = `vista_previa_destino.html?previewDestino=${encodeURIComponent(key)}&previewVersion=2`;
        previewDialog.showModal();
    }

    const blankDestination = () => ({
        key: '',
        img: '',
        alt: '',
        badge: '',
        titulo: '',
        desc: '',
        orden: destinos.reduce((maximum, destino) => Math.max(maximum, Number(destino.orden) || 0), 0) + 1,
        publicado: true,
        municipio: false,
        article: {
            video: '',
            badge: '',
            titulo: '',
            subtitulo: '',
            datos: [],
            intro: '',
            secciones: [],
            ctaTexto: '',
            mapa: { destacado: true }
        }
    });

    function editorMarkup() {
        editor.innerHTML = `
            <header class="portada-editor-header">
                <h3 id="portadaFormTitle">Crear destino</h3>
                <button type="button" class="portada-editor-close" id="pdClose" aria-label="Cerrar formulario de destino">
                    <i class="fa-solid fa-xmark" aria-hidden="true"></i>
                </button>
            </header>
            <p class="portada-editor-intro">Completa la tarjeta de la portada y el artículo asociado. Para los datos y secciones usa una entrada por línea con el formato indicado.</p>
            <p id="portadaEditorStatus" class="portada-status" role="status"></p>
            <form id="portadaForm">
                <div class="portada-form-grid">
                    <div class="portada-field"><label for="pdKey">Clave URL</label><input id="pdKey" required maxlength="50" pattern="[a-z0-9-]{2,50}" placeholder="ejemplo-destino"><small>Identificador corto, en minúsculas. No lo cambies en destinos ya publicados.</small></div>
                    <div class="portada-field"><label for="pdTitle">Nombre del destino</label><input id="pdTitle" required maxlength="150"></div>
                    <div class="portada-field full"><label for="pdDesc">Descripción de la tarjeta</label><textarea id="pdDesc" required maxlength="3000"></textarea></div>
                    <div class="portada-field"><label for="pdBadge">Insignia de la tarjeta (opcional)</label><input id="pdBadge" maxlength="80" placeholder="Popular"></div>
                    <div class="portada-field"><label for="pdAlt">Texto alternativo de la foto</label><input id="pdAlt" required maxlength="200"></div>
                    <div class="portada-field full"><label for="pdFile">Foto de la tarjeta</label><input id="pdImage" type="hidden"><input id="pdFile" type="file" accept="image/jpeg,image/png,image/webp,image/gif"><small>Selecciona una imagen JPG, PNG, WEBP o GIF (máximo 5 MB). Se subirá a Cloudinary.</small></div>
                    <div class="portada-field full"><div class="portada-image-preview"><img id="pdPreview" alt="Vista previa"><span id="pdUploadStatus"></span></div></div>
                    <section class="portada-field full portada-location-field" id="pdLocationField" aria-labelledby="pdLocationTitle">
                        <div class="portada-location-heading">
                            <span class="portada-location-icon" aria-hidden="true"><i class="fa-solid fa-map-location-dot"></i></span>
                            <div>
                                <h4 id="pdLocationTitle">Ubicación y mapa</h4>
                                <p>Agrega este destino al mapa público y selecciona su ubicación.</p>
                            </div>
                        </div>
                        <label class="portada-map-toggle" for="pdShowOnMap">
                            <input id="pdShowOnMap" type="checkbox">
                            <span><strong>Mostrar este destino en el mapa</strong><small>El destino también debe estar publicado en la portada para aparecer en el mapa.</small></span>
                        </label>
                        <div class="portada-location-search">
                            <div class="portada-field">
                                <label for="pdLocationQuery">Buscar lugar o referencia</label>
                                <input id="pdLocationQuery" type="search" maxlength="150" placeholder="Ej. Pangote, Molagavita">
                            </div>
                            <button type="button" class="portada-location-button" id="pdLocate"><i class="fa-solid fa-magnifying-glass-location" aria-hidden="true"></i> Buscar</button>
                        </div>
                        <div id="pdLocationResults" class="portada-location-results" role="listbox" aria-label="Opciones de ubicación"></div>
                        <div id="pdLocationMap" class="portada-location-map" role="application" aria-label="Mini mapa para ubicar el destino" hidden></div>
                        <div class="portada-location-coordinates">
                            <div class="portada-field"><label for="pdLatitude">Latitud</label><input id="pdLatitude" type="number" step="any" min="5.5" max="8.5"></div>
                            <div class="portada-field"><label for="pdLongitude">Longitud</label><input id="pdLongitude" type="number" step="any" min="-74.5" max="-72"></div>
                        </div>
                        <p id="pdLocationStatus" class="portada-location-status" role="status" aria-live="polite"></p>
                        <small>El buscador y el mini mapa requieren conexión a internet. Si no están disponibles, puedes ingresar las coordenadas manualmente.</small>
                    </section>
                    <div class="portada-field"><label for="pdOrder">Orden en la portada</label><input id="pdOrder" type="text" inputmode="numeric" readonly required aria-describedby="pdOrderHelp"><small id="pdOrderHelp">Asignado automáticamente. No se puede editar.</small></div>
                    <label class="portada-check"><input id="pdPublished" type="checkbox"> Publicado en la portada</label>
                    <div class="portada-field"><label for="paTitle">Título del artículo</label><input id="paTitle" maxlength="150"></div>
                    <div class="portada-field"><label for="paSubtitle">Subtítulo</label><input id="paSubtitle" maxlength="250"></div>
                    <div class="portada-field"><label for="paBadge">Insignia del artículo</label><input id="paBadge" maxlength="80"></div>
                    <div class="portada-field full"><label for="paVideoFile">Video de cabecera (opcional)</label><input id="paVideo" type="hidden"><input id="paVideoFile" type="file" accept="video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm"><small>Selecciona un video MP4, MOV o WEBM de máximo 10 segundos y 10 MB. Se subirá a Cloudinary.</small><span id="paVideoUploadStatus" role="status"></span><video id="paVideoPreview" class="portada-video-preview" controls muted playsinline hidden></video><button type="button" class="portada-video-remove" id="paVideoRemove" hidden><i class="fa-solid fa-trash"></i> Quitar video</button></div>
                    <div class="portada-field full"><label for="paFacts">Datos rápidos</label><textarea id="paFacts" placeholder="Altitud - 959 m.s.n.m.&#10;Clima - 24 °C promedio"></textarea><small>Una fila por línea: etiqueta - valor</small></div>
                    <div class="portada-field full"><label for="paIntro">Introducción del artículo</label><textarea id="paIntro"></textarea></div>
                    <div class="portada-field full"><label for="paSections">Secciones del artículo</label><textarea id="paSections" placeholder="Cómo moverte - Texto de la sección...&#10;Dónde alojarte - Texto de la sección..."></textarea><small>Una sección por línea: título - texto. Puedes usar emojis en el título.</small></div>
                    <div class="portada-field full"><label for="paCta">Texto final del artículo</label><input id="paCta" maxlength="250"></div>
                </div>
                <div class="portada-form-actions">
                    <button type="button" class="portada-cancel" id="pdCancel">Cancelar</button>
                    <button type="submit" class="portada-save" id="pdSave"><i class="fa-solid fa-floppy-disk"></i> Guardar destino</button>
                </div>
            </form>`;
    }

    function linesFromFacts(facts) {
        return (facts || []).map((item) => `${item.label || ''} - ${item.val || ''}`).join('\n');
    }

    function linesFromSections(sections) {
        return (sections || []).map((item) => `${item.titulo || ''} - ${item.texto || ''}`).join('\n');
    }

    function parseLines(value, firstKey, secondKey) {
        return value.split('\n').map((line) => {
            const modernDivider = line.indexOf(' - ');
            const divider = modernDivider >= 0 ? modernDivider : line.indexOf('|');
            const separatorLength = modernDivider >= 0 ? 3 : 1;
            return divider < 0 ? null : {
                [firstKey]: line.slice(0, divider).trim(),
                [secondKey]: line.slice(divider + separatorLength).trim()
            };
        }).filter((item) => item && item[firstKey] && item[secondKey]);
    }

    function parseFacts(value) {
        return value.split('\n').map((line) => {
            const divider = line.includes(' - ') ? line.indexOf(' - ') : line.indexOf('|');
            return divider < 0 ? null : {
                label: line.slice(0, divider).trim(),
                val: line.slice(divider + (line.startsWith(' - ', divider) ? 3 : 1)).trim()
            };
        }).filter((item) => item && item.label && item.val);
    }

    function openEditor(destination) {
        quitarMapaEditor();
        const isNew = !destination.key;
        const item = destination;
        const article = item.article || {};
        editorMarkup();
        editor.hidden = false;
        const form = document.getElementById('portadaForm');
        document.getElementById('portadaFormTitle').textContent = isNew ? 'Crear destino' : `Editar ${item.titulo}`;
        editor.querySelector('.portada-editor-intro').textContent = item.persistido
            ? 'Edita la tarjeta, su artículo y, si quieres, su ubicación en el mapa.'
            : 'Crea un destino de Santander para la portada y el mapa. Puede ser un municipio, corregimiento u otro lugar.';
        const values = {
            pdKey: item.key,
            pdTitle: item.titulo,
            pdDesc: item.desc,
            pdBadge: item.badge,
            pdAlt: item.alt,
            pdImage: item.img,
            pdOrder: item.orden,
            paTitle: article.titulo || item.titulo,
            paSubtitle: article.subtitulo,
            paBadge: article.badge,
            paVideo: article.video,
            paFacts: linesFromFacts(article.datos),
            paIntro: article.intro,
            paSections: linesFromSections(article.secciones),
            paCta: article.ctaTexto
        };
        Object.entries(values).forEach(([id, value]) => { document.getElementById(id).value = value == null ? '' : value; });
        document.getElementById('pdKey').readOnly = !isNew || item.municipio;
        document.getElementById('pdPublished').checked = item.publicado !== false;
        const latitudeField = document.getElementById('pdLatitude');
        const longitudeField = document.getElementById('pdLongitude');
        const savedMap = article.mapa || {};
        const initialLatitude = item.latitud != null ? item.latitud : savedMap.latitud;
        const initialLongitude = item.longitud != null ? item.longitud : savedMap.longitud;
        latitudeField.value = initialLatitude == null ? '' : initialLatitude;
        longitudeField.value = initialLongitude == null ? '' : initialLongitude;
        const showOnMap = document.getElementById('pdShowOnMap');
        showOnMap.checked = savedMap.destacado === true
            || (savedMap.destacado === undefined && coordenadasValidas(Number(initialLatitude), Number(initialLongitude)));
        latitudeField.required = showOnMap.checked;
        longitudeField.required = showOnMap.checked;
        const locationQuery = document.getElementById('pdLocationQuery');
        locationQuery.value = savedMap.busqueda || item.nombreMunicipio || item.titulo || '';
        locationQuery.dataset.userEdited = savedMap.busqueda ? 'true' : 'false';
        const preview = document.getElementById('pdPreview');
        preview.src = item.img ? adminAsset(item.img) : '';
        const videoPreview = document.getElementById('paVideoPreview');
        const videoRemove = document.getElementById('paVideoRemove');
        if (article.video) {
            videoPreview.src = adminAsset(article.video);
            videoPreview.hidden = false;
            videoRemove.hidden = false;
        } else {
            videoPreview.removeAttribute('src');
            videoPreview.hidden = true;
            videoRemove.hidden = true;
        }
        window.TEUI.markClean(form);
        document.getElementById('pdClose').addEventListener('click', async () => {
            if (await window.TEUI.confirmDiscard(form)) closeEditor(true);
        });
        document.getElementById('pdCancel').addEventListener('click', async () => {
            if (await window.TEUI.confirmDiscard(form)) closeEditor(true);
        });
        document.getElementById('pdFile').addEventListener('change', uploadImage);
        document.getElementById('paVideoFile').addEventListener('change', uploadVideo);
        document.getElementById('pdLocate').addEventListener('click', buscarUbicacionDestino);
        locationQuery.addEventListener('input', () => {
            locationQuery.dataset.userEdited = 'true';
        });
        showOnMap.addEventListener('change', () => {
            latitudeField.required = showOnMap.checked;
            longitudeField.required = showOnMap.checked;
            document.getElementById('pdLocationStatus').textContent = showOnMap.checked
                ? 'Este destino aparecerá en el mapa cuando guardes los cambios.'
                : 'Este destino no aparecerá en el mapa; su tarjeta puede seguir publicada.';
        });
        if (isNew) {
            document.getElementById('pdTitle').addEventListener('input', (event) => {
                const keyField = document.getElementById('pdKey');
                if (!keyField.readOnly) keyField.value = slugify(event.target.value);
                if (locationQuery.dataset.userEdited !== 'true') locationQuery.value = event.target.value;
            });
        }
        [latitudeField, longitudeField].forEach((field) => {
            field.addEventListener('change', () => {
                const latitud = Number(latitudeField.value);
                const longitud = Number(longitudeField.value);
                if (!latitudeField.value || !longitudeField.value) return;
                if (!coordenadasSantanderValidas(latitud, longitud)) {
                    document.getElementById('pdLocationStatus').textContent = 'Ingresa coordenadas dentro de Santander (latitud 5.5–8.5 y longitud -74.5–-72).';
                    return;
                }
                actualizarMarcadorEditor(latitud, longitud, true);
                document.getElementById('pdLocationStatus').textContent = 'Coordenadas actualizadas.';
            });
        });
        videoRemove.addEventListener('click', () => {
            document.getElementById('paVideo').value = '';
            document.getElementById('paVideoFile').value = '';
            videoPreview.pause();
            videoPreview.removeAttribute('src');
            videoPreview.hidden = true;
            videoRemove.hidden = true;
            document.getElementById('paVideoUploadStatus').textContent = 'Video quitado. Guarda el destino para aplicar el cambio.';
        });
        form.addEventListener('submit', (event) => save(event, item));
        if (!editorDialog.open) editorDialog.showModal();
        iniciarMapaEditor(item);
        document.getElementById('pdTitle').focus();
    }

    async function subirArchivo(file, field) {
        const body = new FormData();
        body.append(field, file);
        return request('../../subir_imagen.php', {
            method: 'POST',
            headers: { 'X-CSRF-Token': csrf, 'X-Upload-Type': field },
            body
        });
    }

    async function uploadImage(event) {
        const file = event.target.files && event.target.files[0];
        if (!file) return;
        const message = document.getElementById('pdUploadStatus');
        if (file.size > 5 * 1024 * 1024) {
            message.textContent = 'La imagen no puede superar 5 MB.';
            event.target.value = '';
            return;
        }
        message.textContent = 'Subiendo imagen…';
        uploadsEnCurso++;
        try {
            const result = await subirArchivo(file, 'imagen');
            document.getElementById('pdImage').value = result.url;
            document.getElementById('pdPreview').src = result.url;
            message.textContent = 'Imagen subida correctamente.';
        } catch (error) {
            message.textContent = error.message;
            showStatus(error.message, true);
        } finally {
            uploadsEnCurso--;
        }
    }

    function obtenerDuracionVideo(file) {
        return new Promise((resolve, reject) => {
            const video = document.createElement('video');
            const objectUrl = URL.createObjectURL(file);
            video.preload = 'metadata';
            video.onloadedmetadata = () => {
                URL.revokeObjectURL(objectUrl);
                resolve(video.duration);
            };
            video.onerror = () => {
                URL.revokeObjectURL(objectUrl);
                reject(new Error('No se pudo leer la duración del video. Usa MP4, MOV o WEBM.'));
            };
            video.src = objectUrl;
        });
    }

    async function uploadVideo(event) {
        const file = event.target.files && event.target.files[0];
        if (!file) return;
        const message = document.getElementById('paVideoUploadStatus');
        if (file.size > 10 * 1024 * 1024) {
            message.textContent = 'El video no puede superar 10 MB.';
            event.target.value = '';
            return;
        }

        try {
            const duration = await obtenerDuracionVideo(file);
            if (!Number.isFinite(duration) || duration > 10) {
                throw new Error('El video debe durar máximo 10 segundos.');
            }
        } catch (error) {
            message.textContent = error.message;
            event.target.value = '';
            return;
        }

        message.textContent = 'Subiendo video…';
        uploadsEnCurso++;
        try {
            const result = await subirArchivo(file, 'video');
            document.getElementById('paVideo').value = result.url;
            const preview = document.getElementById('paVideoPreview');
            preview.src = result.url;
            preview.hidden = false;
            document.getElementById('paVideoRemove').hidden = false;
            message.textContent = 'Video subido correctamente.';
        } catch (error) {
            message.textContent = error.message;
            showStatus(error.message, true);
            event.target.value = '';
        } finally {
            uploadsEnCurso--;
        }
    }

    async function save(event, original) {
        event.preventDefault();
        const button = document.getElementById('pdSave');
        if (uploadsEnCurso > 0) {
            showStatus('Espera a que termine la subida de los archivos.', true);
            return;
        }
        if (!document.getElementById('pdImage').value) {
            showStatus('Selecciona una foto de la tarjeta y espera a que termine la subida.', true);
            return;
        }
        const mostrarEnMapa = document.getElementById('pdShowOnMap').checked;
        const latitudValor = document.getElementById('pdLatitude').value;
        const longitudValor = document.getElementById('pdLongitude').value;
        const latitud = Number(latitudValor);
        const longitud = Number(longitudValor);
        if (mostrarEnMapa && (!latitudValor || !longitudValor || !coordenadasSantanderValidas(latitud, longitud))) {
            showStatus('Selecciona una ubicación válida dentro de Santander para mostrar el destino en el mapa.', true);
            return;
        }
        const municipio = original.municipio && original.id && latitudValor && longitudValor
            && coordenadasSantanderValidas(latitud, longitud)
            ? { id: original.id, latitud, longitud }
            : null;
        const value = (id) => document.getElementById(id).value.trim();
        const record = {
            ...original,
            key: original.municipio ? original.key : value('pdKey'),
            img: value('pdImage'),
            alt: value('pdAlt'),
            badge: value('pdBadge'),
            titulo: value('pdTitle'),
            desc: value('pdDesc'),
            orden: Number(original.orden) || Number(value('pdOrder')) || 0,
            publicado: document.getElementById('pdPublished').checked,
            article: {
                ...(original.article || {}),
                video: value('paVideo'),
                badge: value('paBadge'),
                titulo: value('paTitle') || value('pdTitle'),
                subtitulo: value('paSubtitle'),
                datos: parseFacts(value('paFacts')),
                intro: value('paIntro'),
                secciones: parseLines(value('paSections'), 'titulo', 'texto'),
                ctaTexto: value('paCta'),
                mapa: mostrarEnMapa ? {
                    destacado: true,
                    latitud,
                    longitud,
                    etiquetas: [String(value('pdLocationQuery') || value('pdTitle')).slice(0, 40)]
                } : { destacado: false }
            }
        };
        if (original.key && original.key !== record.key) {
            showStatus('La clave de un destino existente no se puede cambiar.', true);
            return;
        }
        const duplicate = destinos.find((destination) => destination.key !== original.key
            && (destination.key.toLowerCase() === record.key.toLowerCase()
                || slugify(destination.titulo) === slugify(record.titulo)));
        if (duplicate) {
            showStatus(`Ya existe un destino llamado “${duplicate.titulo}”.`, true);
            return;
        }
        button.disabled = true;
        showStatus('Guardando destino…');
        try {
            const result = await request(API, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
                body: JSON.stringify({ action: 'save', destino: record, municipio })
            });
            const index = destinos.findIndex((destination) => destination.key === record.key);
            const mapaGuardado = result.data.article && result.data.article.mapa || {};
            const savedDestination = {
                ...result.data,
                municipio: original.municipio,
                persistido: true,
                latitud: municipio
                    ? latitud
                    : mapaGuardado.destacado === true ? Number(mapaGuardado.latitud) : null,
                longitud: municipio
                    ? longitud
                    : mapaGuardado.destacado === true ? Number(mapaGuardado.longitud) : null,
                mapaDestacado: mapaGuardado.destacado === undefined
                    ? original.mapaDestacado !== false
                    : mapaGuardado.destacado === true
            };
            if (index < 0) destinos.push(savedDestination);
            else destinos[index] = savedDestination;
            destinos.sort(compareByTitle);
            if (index < 0) {
                const savedIndex = destinos.findIndex((destination) => destination.key === record.key);
                currentPage = Math.floor(savedIndex / pageSize) + 1;
            }
            render();
            window.TEUI.markClean(document.getElementById('portadaForm'));
            closeEditor(false);
            showStatus('Destino guardado. La portada pública ya mostrará los cambios.');
            window.TEUI.toast(original.persistido ? 'Destino actualizado correctamente.' : 'Destino guardado correctamente.');
        } catch (error) {
            showStatus(error.message, true);
        } finally {
            button.disabled = false;
        }
    }

    async function deleteDestination(key) {
        const item = destinos.find((destination) => destination.key === key);
        if (!item || !item.persistido || !await window.TEUI.confirm({
            title: 'Eliminar contenido de portada',
            message: `¿Eliminar definitivamente “${item.titulo}” de la portada y del mapa?${item.municipio ? ' El municipio permanecerá en el catálogo y podrás volver a agregar su tarjeta editándolo.' : ''}`,
            confirmText: 'Sí, eliminar'
        })) return;
        try {
            await request(API, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
                body: JSON.stringify({ action: 'delete', key })
            });
            destinos = destinos.map((destination) => destination.key === key
                ? { ...destination, persistido: false, publicado: false }
                : destination);
            render();
            showStatus(item.municipio
                ? 'Contenido eliminado de la portada. El municipio sigue en el catálogo y puedes volver a editarlo.'
                : 'Destino eliminado de la portada y del mapa.');
            window.TEUI.toast('Destino eliminado correctamente.');
        } catch (error) {
            showStatus(error.message, true);
        }
    }

    newButton.addEventListener('click', () => openEditor(blankDestination()));
    if (previousPageButton) previousPageButton.addEventListener('click', () => {
        if (currentPage <= 1) return;
        currentPage--;
        render();
    });
    if (nextPageButton) nextPageButton.addEventListener('click', () => {
        if (currentPage >= Math.ceil(destinos.length / pageSize)) return;
        currentPage++;
        render();
    });
    list.addEventListener('click', (event) => {
        const editButton = event.target.closest('[data-edit]');
        const deleteButton = event.target.closest('[data-delete]');
        const previewButton = event.target.closest('[data-preview]');
        if (editButton) {
            const item = destinos.find((destination) => destination.key === editButton.dataset.edit);
            if (item) openEditor(item);
        }
        if (deleteButton) deleteDestination(deleteButton.dataset.delete);
        if (previewButton) openPreview(previewButton.dataset.preview);
    });
    previewDialog.addEventListener('click', (event) => {
        if (event.target === previewDialog) closePreview();
    });
    previewFrame.addEventListener('load', () => {
        if (!previewPendiente) return;
        const previewUrl = new URL(previewFrame.contentWindow.location.href);
        if (!previewUrl.pathname.endsWith('/vista_previa_destino.html')) return;
        if (previewUrl.searchParams.get('previewDestino') !== previewPendiente.destination.key) return;
        previewFrame.contentWindow.postMessage({
            type: 'tourismeasy:preview-destino',
            destination: previewPendiente
        }, window.location.origin);
        previewPendiente = null;
    });
    previewDialog.addEventListener('close', () => { previewFrame.src = 'about:blank'; });
    previewDialog.querySelector('[data-preview-close]').addEventListener('click', closePreview);
    editorDialog.addEventListener('cancel', (event) => {
        event.preventDefault();
        const form = document.getElementById('portadaForm');
        window.TEUI.confirmDiscard(form).then((confirmed) => {
            if (confirmed) closeEditor(true);
        });
    });
    editorDialog.addEventListener('mousedown', (event) => {
        if (event.target === editorDialog) {
            event.preventDefault();
        }
    });
    editorDialog.addEventListener('close', () => {
        quitarMapaEditor();
        editor.hidden = true;
    });
    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && previewDialog.open) closePreview();
    });

    cargar();
})();