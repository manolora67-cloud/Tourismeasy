// ============================================================
// transporte.js — Lógica propia de la página Transporte
// (modal de detalles, buscador y carga dinámica desde el backend)
// ============================================================


// ── MODAL VER DETALLES DE TRANSPORTE ──────────────────────────────

function formatTime24to12(t) {
    if (!t || t === "—") return t || "—";

    // Already has AM/PM — return as is
    if (t.indexOf("AM") !== -1 || t.indexOf("PM") !== -1) return t;

    var parts = t.split(":");
    if (parts.length < 2) return t;

    var h = parseInt(parts[0], 10);
    var m = parts[1];

    var ampm = h >= 12 ? "PM" : "AM";

    h = h % 12 || 12;

    return h + ":" + m + " " + ampm;
}


function formatDateLong(iso) {
    if (!iso || iso === "—") return iso || "—";

    // Already formatted (e.g. "21 de junio de 2026")
    if (iso.indexOf("-") === -1) return iso;

    var parts = iso.split("-");
    if (parts.length < 3) return iso;

    var months = [
        "enero",
        "febrero",
        "marzo",
        "abril",
        "mayo",
        "junio",
        "julio",
        "agosto",
        "septiembre",
        "octubre",
        "noviembre",
        "diciembre"
    ];

    return parseInt(parts[2], 10) +
        " de " +
        months[parseInt(parts[1], 10) - 1] +
        " de " +
        parts[0];
}


// Arma el link de WhatsApp a partir de un teléfono
// (con o sin +57, espacios, guiones)
// y un mensaje precargado.
// Devuelve null si no hay teléfono válido.

function buildWhatsAppLink(telefono, mensaje) {
    var digits = String(telefono || "").replace(/[^\d]/g, "");

    if (!digits) return null;

    if (digits.length === 10) {
        digits = "57" + digits;
    }

    return "https://wa.me/" +
        digits +
        (mensaje
            ? ("?text=" + encodeURIComponent(mensaje))
            : "");
}

function getTransportImageUrl(imagePath) {
    var path = String(imagePath || "").trim();
    if (!path) return "";

    try {
        var url = /^https?:\/\//i.test(path)
            ? new URL(path)
            : new URL(path.startsWith("../") ? "../" + path : "../../" + path, window.location.href);
        return url.protocol === "http:" || url.protocol === "https:" ? url.href : "";
    } catch (error) {
        return "";
    }
}

function escapeTransportHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (character) {
        return {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            "\"": "&quot;",
            "'": "&#39;"
        }[character];
    });
}


// Actualiza (o esconde) el botón de WhatsApp del modal
// según los datos del botón clickeado

function actualizarBotonWhatsApp(datos) {
    var waBtn = document.getElementById("vd-whatsapp");

    if (!waBtn) return;

    var telefono = datos.whatsapp || "";

    var mensaje =
        "Hola, vi el transporte " +
        (datos.titulo || "") +
        " en TourismEasy y quisiera más información.";

    var link = buildWhatsAppLink(telefono, mensaje);
    waBtn.dataset.idProducto = datos.idProducto || "";
    waBtn.dataset.categoria = "Transporte";

    if (link) {
        waBtn.href = link;
        waBtn.style.display = "";
    } else {
        waBtn.style.display = "none";
    }
}

function mostrarDetalleTransporte(datos) {
    var image = document.getElementById("vd-img");
    var imageUrl = getTransportImageUrl(datos.img);
    image.src = imageUrl;
    image.alt = datos.titulo || "";
    image.style.display = imageUrl ? "" : "none";

    document.getElementById("vd-titulo").textContent = datos.titulo || "";
    document.getElementById("vd-origen").textContent = datos.origen || "";
    document.getElementById("vd-destino").textContent = datos.destino || "";
    document.getElementById("vd-fecha").textContent = formatDateLong(datos.fecha || "");
    document.getElementById("vd-hora").textContent = formatTime24to12(datos.hora || "");
    document.getElementById("vd-empresa").textContent = datos.empresa || "";
    document.getElementById("vd-accesibilidad").textContent = datos.accesibilidad
        || "Consulta con la empresa sobre las condiciones de accesibilidad.";
    document.getElementById("vd-precio").textContent = datos.precio || "";

    var detalleClase = document.getElementById("vd-clase");
    if (detalleClase) detalleClase.textContent = datos.clase || "Sin clase";

    actualizarBotonWhatsApp(datos);
    var overlay = document.getElementById("transporte-detalle-overlay");
    overlay.removeAttribute("aria-hidden");
    overlay.classList.add("visible");
    document.body.style.overflow = "hidden";
    transporteDialogFocus.open(document.activeElement);
}

var transporteDialogFocus = null;

(function () {

    var overlay = document.getElementById(
        'transporte-detalle-overlay'
    );

    var cerrar = document.getElementById('vd-cerrar');
    transporteDialogFocus = window.TEUI.createDialogFocusManager(overlay);


    document.querySelectorAll('.btn-ver-detalles').forEach(function (btn) {

        btn.addEventListener('click', function () {
            mostrarDetalleTransporte(btn.dataset);
        });

    });


    function cerrarModal() {
        if (!overlay.classList.contains('visible')) return;
        overlay.classList.remove('visible');
        overlay.setAttribute('aria-hidden', 'true');
        document.getElementById('vd-img').src = '';
        document.getElementById('vd-img').style.display = '';
        document.body.style.overflow = '';
        transporteDialogFocus.close();
        window.TEUI.notifyClosed("Detalle");
    }


    cerrar.addEventListener('click', cerrarModal);


    overlay.addEventListener('click', function (e) {

        if (e.target === overlay) {
            cerrarModal();
        }

    });


    document.addEventListener('keydown', function (e) {

        if (e.key === 'Escape') {
            cerrarModal();
        }

    });

})();


// ── CARGAR CLASES DE TRANSPORTE DESDE LA BD ───────────────────────

function cargarCiudadesTransporte() {
    var origen = document.getElementById('tOrigen');
    var destino = document.getElementById('tDestino');
    if (!origen || !destino) return;

    [origen, destino].forEach(function (select) {
        select.disabled = true;
        select.replaceChildren(new Option('Cargando municipios...', ''));
    });

    window.TECatalogCache.fetchJson('../../datos_referencia.php?tipo=ciudades', {
        credentials: 'include'
    }, 'No se pudieron cargar los municipios.')
        .then(function (result) {
            if (!result.ok || !result.data || !Array.isArray(result.data.ciudades)) {
                throw new Error(result.error || 'Respuesta inválida al cargar municipios.');
            }

            [
                { select: origen, placeholder: 'Cualquier origen' },
                { select: destino, placeholder: 'Cualquier destino' }
            ].forEach(function (item) {
                item.select.replaceChildren(new Option(item.placeholder, ''));
                result.data.ciudades.forEach(function (ciudad) {
                    var option = document.createElement('option');
                    option.value = ciudad.id;
                    option.textContent = ciudad.nombre;
                    item.select.appendChild(option);
                });
                item.select.disabled = false;
            });
        })
        .catch(function (error) {
            console.error('Error cargando municipios de transporte:', error);
            [origen, destino].forEach(function (select) {
                select.replaceChildren(new Option('No se pudieron cargar los municipios', ''));
            });
        });
}

cargarCiudadesTransporte();

function cargarClasesTransporte() {

    var select =
        document.getElementById('tClase');

    // Si este HTML todavía no tiene el selector,
    // no hacemos nada.
    if (!select) return;

    select.disabled = true;
    select.replaceChildren(new Option('Cargando clases...', ''));

    window.TECatalogCache.fetchJson('../../transporte/clases.php', {
        credentials: 'include'
    }, 'No se pudieron cargar las clases de transporte.')

        .then(function (res) {

            if (!res.ok || !Array.isArray(res.data)) {
                throw new Error(res.error || 'Respuesta inválida al cargar las clases.');
            }


            select.replaceChildren(new Option('Todas las clases', ''));


            res.data.forEach(function (clase) {

                var option =
                    document.createElement('option');

                option.value = clase.id;

                option.textContent = clase.nombre;

                select.appendChild(option);

            });
            select.disabled = false;

        })

        .catch(function (error) {

            console.error(
                'Error cargando clases de transporte:',
                error
            );
            select.replaceChildren(new Option('No se pudieron cargar las clases', ''));

        });

}


cargarClasesTransporte();


// ── BUSCADOR DE TRANSPORTE ───────────────────────────────────────
// llama a transporte/buscar.php
// → fn_buscar_transporte

var busquedaTransporteId = 0;
var transportePaginaActual = 1;
var transporteResultadosPorPagina = 6;
var transporteRequestInFlight = false;
var transporteInFlightRequestId = 0;
var rutasPublicasSnapshot = null;

function finalizarCargaTransporte(solicitudId) {
    if (transporteInFlightRequestId !== solicitudId) return;
    transporteInFlightRequestId = 0;
    transporteRequestInFlight = false;
}

function ocultarPaginacionTransporte() {
    var paginacion = document.getElementById('transportePagination');
    if (paginacion) paginacion.hidden = true;
}

function actualizarPaginacionTransporte() {
    var grid = document.getElementById('resultsGrid');
    var paginacion = document.getElementById('transportePagination');
    var resumen = document.getElementById('transportePageSummary');
    var anterior = document.getElementById('transportePreviousPage');
    var siguiente = document.getElementById('transporteNextPage');
    if (!grid || !paginacion || !resumen || !anterior || !siguiente) return;

    var tarjetas = Array.from(grid.querySelectorAll('.card-item'));
    var total = tarjetas.length;
    var totalPaginas = Math.ceil(total / transporteResultadosPorPagina);

    if (!total) {
        paginacion.hidden = true;
        return;
    }

    transportePaginaActual = Math.max(1, Math.min(transportePaginaActual, totalPaginas));
    var inicio = (transportePaginaActual - 1) * transporteResultadosPorPagina;
    var fin = Math.min(inicio + transporteResultadosPorPagina, total);
    tarjetas.forEach(function (tarjeta, indice) {
        tarjeta.hidden = indice < inicio || indice >= fin;
    });

    resumen.textContent = 'Mostrando ' + (inicio + 1) + '–' + fin + ' de ' + total +
        ' rutas · Página ' + transportePaginaActual + ' de ' + totalPaginas;
    var focusedPageButton = document.activeElement;
    anterior.disabled = transportePaginaActual === 1;
    siguiente.disabled = transportePaginaActual === totalPaginas;
    paginacion.hidden = totalPaginas <= 1;
    if (focusedPageButton === siguiente && siguiente.disabled && !anterior.disabled) {
        anterior.focus();
    } else if (focusedPageButton === anterior && anterior.disabled && !siguiente.disabled) {
        siguiente.focus();
    }
}

document.getElementById('transportePreviousPage').addEventListener('click', function () {
    if (transportePaginaActual > 1) {
        transportePaginaActual--;
        actualizarPaginacionTransporte();
    }
});

document.getElementById('transporteNextPage').addEventListener('click', function () {
    transportePaginaActual++;
    actualizarPaginacionTransporte();
});

function buscarTransporte() {

    var selOrigen =
        document.getElementById('tOrigen');

    var selDestino =
        document.getElementById('tDestino');


    var idCiudadOrigen =
        selOrigen.value;

    var idCiudadDestino =
        selDestino.value;

    var origenTexto =
        selOrigen.value
            ? selOrigen.options[
                selOrigen.selectedIndex
            ].text
            : '';


    var destinoTexto =
        selDestino.value
            ? selDestino.options[
                selDestino.selectedIndex
            ].text
            : '';


    var fecha =
        document.getElementById('tFecha').value;


    // NUEVO: clase
    var selClase =
        document.getElementById('tClase');

    var clase =
        selClase
            ? selClase.value
            : '';


    var claseTexto =
        (selClase && selClase.value)
            ? selClase.options[
                selClase.selectedIndex
            ].text
            : '';


    var statusBox =
        document.getElementById(
            'transporteStatus'
        );

    var statusText =
        document.getElementById(
            'transporteStatusText'
        );

    var emptyBox =
        document.getElementById(
            'transporteEmpty'
        );

    var grid =
        window.transporteGrid ||
        document.getElementById(
            'resultsGrid'
        );


    var solicitudId = ++busquedaTransporteId;
    emptyBox.style.display = 'none';

    if (
        !origenTexto &&
        !destinoTexto &&
        !fecha &&
        !clase
    ) {

        statusBox.style.display = 'none';

        emptyBox.style.display = 'none';


        if (window.transporteCargarTodo) {
            window.transporteCargarTodo();
        }

        return;
    }


    statusBox.style.display = 'none';

    ocultarPaginacionTransporte();


    grid.innerHTML =
        '<div style="grid-column:1/-1;text-align:center;padding:48px;color:#94a3b8">' +
        '<i class="fa-solid fa-spinner fa-spin fa-2x"></i>' +
        '<p style="margin-top:12px">Buscando rutas...</p>' +
        '</div>';


    var params =
        new URLSearchParams();


    if (idCiudadOrigen) {
        params.set(
            'id_ciudad_origen',
            idCiudadOrigen
        );
    }


    if (idCiudadDestino) {
        params.set(
            'id_ciudad_destino',
            idCiudadDestino
        );
    }


    if (fecha) {
        params.set(
            'fecha',
            fecha
        );
    }


    // NUEVO: enviar clase
    if (clase) {
        params.set(
            'id_clase',
            clase
        );
    }


    window.TECatalogCache.fetchJson(
        '../../transporte/buscar.php?' +
        params.toString(),
        {
            credentials: 'include'
        },
        'No se pudo buscar el transporte. Intenta de nuevo.'
    )

        .then(function (res) {
            if (solicitudId !== busquedaTransporteId) return;
            if (!res.ok || !Array.isArray(res.data)) {
                throw new Error(res.error || 'El servidor devolvió una respuesta inválida.');
            }

            grid.innerHTML = '';
            transportePaginaActual = 1;

            if (!res.data.length) {
                emptyBox.style.display = 'block';
                return;
            }


            res.data.forEach(function (item) {

                if (
                    window.transporteRenderCard
                ) {

                    window.transporteRenderCard(
                        item
                    );

                }

            });
            actualizarPaginacionTransporte();


            var msg =
                'Se encontraron ' +
                res.data.length +
                ' ruta' +
                (
                    res.data.length > 1
                        ? 's'
                        : ''
                );

            if (origenTexto) {
                msg += ' desde ' + origenTexto;
            }


            if (destinoTexto) {
                msg += ' hacia ' + destinoTexto;
            }

            if (claseTexto) {
                msg += ' · clase ' + claseTexto;
            }

            if (fecha) {
                msg += ' · fecha ' + formatDateLong(fecha);
            }

            statusText.textContent = msg;

            statusBox.style.display =
                'block';
        })

        .catch(function (error) {
            if (solicitudId !== busquedaTransporteId) return;

            statusBox.style.display = 'none';
            emptyBox.style.display = 'none';
            ocultarPaginacionTransporte();
            var errorMessage = document.createElement('p');
            errorMessage.textContent = error.message || 'Error al buscar. Intenta de nuevo.';
            errorMessage.style.cssText = 'grid-column:1/-1;text-align:center;padding:48px;color:#ef4444';
            grid.replaceChildren(errorMessage);

        });

}


// ── RESET BUSQUEDA ───────────────────────────────────────────────

function resetBusqueda() {
    busquedaTransporteId++;

    document.getElementById(
        'tOrigen'
    ).value = '';


    document.getElementById(
        'tDestino'
    ).value = '';


    document.getElementById(
        'tFecha'
    ).value = '';


    // NUEVO: limpiar clase
    var selClase =
        document.getElementById('tClase');

    if (selClase) {
        selClase.value = '';
    }


    document.getElementById(
        'transporteStatus'
    ).style.display = 'none';


    document.getElementById(
        'transporteEmpty'
    ).style.display = 'none';


    if (window.transporteCargarTodo) {
        window.transporteCargarTodo();
    }

}

document
    .getElementById('btnLimpiarTransporte')
    .addEventListener('click', resetBusqueda);

document
    .getElementById(
        'btnBuscarTransporte'
    )
    .addEventListener(
        'click',
        buscarTransporte
    );


document
    .querySelectorAll('.search-container select, .search-container input')
    .forEach(function (control) {
        control.addEventListener('keydown', function (event) {
            if (event.key === 'Enter') {
                event.preventDefault();
                buscarTransporte();
            }
        });
    });


// ══════════════════════════════════════════════════════════════════
// TRANSPORTE DINÁMICO DESDE PANEL EMPRESA
// ──────────────────────────────────────────────────────────────────
// Lee los servicios de transporte creados en panel_empresa.html
// y los convierte en tarjetas visibles en esta página.
//
// ¿Cómo funciona?
//   1. panel_empresa.html guarda los servicios en localStorage.
//   2. Este script los lee al cargar la página y genera las tarjetas.
//   3. Solo muestra registros con estado "Activo" y tipo "transporte".
// ══════════════════════════════════════════════════════════════════

(function () {

    var grid =
        document.getElementById(
            "resultsGrid"
        );


    if (!grid) return;


    function slugify(str) {

        return (str || "")
            .toLowerCase()
            .normalize("NFD")
            .replace(
                /[\u0300-\u036f]/g,
                ""
            )
            .replace(
                /[^a-z0-9]+/g,
                "-"
            )
            .replace(
                /^-|-$/g,
                ""
            );

    }


    function renderCard(item) {

        var origen =
            String(item.origen || "");

        var destino =
            String(item.destino || "");

        var titulo =
            origen + " → " + destino;

        var empresa =
            String(item.empresa || "Empresa");

        var clase =
            String(item.nombre_clase || "");

        var descripcion =
            String(item.descripcion || (
                "Salida: " +
                formatTime24to12(item.hora_salida || "") +
                " · " +
                (item.ciudad_origen || "")
            ));

        var fecha =
            String(item.fecha_salida || "—");

        var hora =
            String(item.hora_salida || "—");

        var whatsapp =
            item.whatsapp ||
            item.telefono ||
            item.num_contacto_empresa ||
            "";

        var origenSlug =
            slugify(origen);


        var destinoSlug =
            slugify(destino);


        var precioDisplay =
            item.precio
                ? "$" +
                parseInt(
                    item.precio
                ).toLocaleString(
                    "es-CO"
                )
                : "Consultar";


        var imageUrl =
            getTransportImageUrl(item.img_url);
        var cardImageUrl = window.TEImagenCloudinary
            ? window.TEImagenCloudinary.tarjeta(imageUrl)
            : imageUrl;

        var imgHtml =
            cardImageUrl
                ? '<img loading="lazy" decoding="async" src="' +
                escapeTransportHtml(cardImageUrl) +
                '" class="card-banner" alt="Transporte ' +
                escapeTransportHtml(titulo) +
                '">'
                : '<div class="card-banner" style="background:linear-gradient(135deg,#1e1b4b,var(--theme-primary-dark,#4c1d95));display:flex;align-items:center;justify-content:center;height:180px;">' +
                '<i class="fa-solid fa-bus" style="font-size:3rem;color:var(--theme-primary-light,#a855f7);"></i>' +
                '</div>';


        var card =
            document.createElement(
                "article"
            );


        card.className =
            "card-item card-item--empresa";


        card.setAttribute(
            "data-origen",
            origenSlug
        );


        card.setAttribute(
            "data-destino",
            destinoSlug
        );


        card.innerHTML =

            imgHtml +

            '<div class="card-body">' +

            '<span class="card-tag" style="background:rgba(var(--theme-primary-light-rgb,168,85,247),0.18);color:var(--theme-primary-light,#a855f7);">' +
            escapeTransportHtml(empresa) +
            '</span>' +

            // Mostrar la clase en la tarjeta
            (
                clase
                    ? '<span class="card-tag" style="margin-left:6px;">' +
                    escapeTransportHtml(clase) +
                    '</span>'
                    : ''
            ) +

            '<h3>' +
            escapeTransportHtml(titulo) +
            '</h3>' +

            '<p style="display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;line-height:1.5;min-height:3em;">' +
            escapeTransportHtml(descripcion) +
            '</p>' +

            '<div class="card-footer">' +

            '<span class="price">' +
            precioDisplay +
            '</span>' +

            '<button class="btn-reservar btn-ver-detalles-empresa"' +

            ' data-titulo="' +
            escapeTransportHtml(titulo) +
            '"' +

            ' data-id-producto="' +
            escapeTransportHtml(item.id || "") +
            '"' +

            ' data-origen="' +
            escapeTransportHtml(origen) +
            '"' +

            ' data-destino="' +
            escapeTransportHtml(destino) +
            '"' +

            ' data-precio="' +
            precioDisplay +
            '"' +

            // NUEVO: clase para el modal
            ' data-clase="' +
            escapeTransportHtml(clase) +
            '"' +

            ' data-fecha="' +
            escapeTransportHtml(fecha) +
            '"' +

            ' data-hora="' +
            escapeTransportHtml(hora) +
            '"' +

            ' data-empresa="' +
            escapeTransportHtml(item.empresa || "") +
            '"' +

            ' data-accesibilidad="' +
            escapeTransportHtml(item.accesibilidad || "") +
            '"' +

            ' data-whatsapp="' +
            escapeTransportHtml(whatsapp) +
            '"' +

            ' data-img="' +
            escapeTransportHtml(imageUrl) +
            '"' +

            '>Ver detalles</button>' +
            '<button class="btn-reservar btn-ver-empresa" type="button">Ver empresa</button>' +

            '</div></div>';


        card.querySelector(".btn-ver-detalles-empresa")
            .addEventListener("click", function () {
                mostrarDetalleTransporte(this.dataset);
            });

        card.querySelector(".btn-ver-empresa")
            .addEventListener("click", function () {
                window.TEEmpresaModal.open({
                    nombre: item.empresa,
                    descripcion: item.descripcion_empresa,
                    telefono: item.telefono || item.num_contacto_empresa,
                    email: item.email_empresa
                });
            });

        grid.appendChild(card);

    }


    // Spinner mientras carga

    grid.innerHTML =
        '<div style="grid-column:1/-1;text-align:center;padding:48px;color:#94a3b8">' +
        '<i class="fa-solid fa-spinner fa-spin fa-2x"></i>' +
        '<p style="margin-top:12px">Cargando rutas disponibles...</p>' +
        '</div>';


    function cargarTodo(options) {
        var backgroundRefresh = Boolean(options && options.background);
        if (backgroundRefresh && transporteRequestInFlight) return;

        var solicitudId = ++busquedaTransporteId;
        if (!backgroundRefresh) {
            transportePaginaActual = 1;
            ocultarPaginacionTransporte();
            document.getElementById('transporteEmpty').style.display = 'none';
            document.getElementById('transporteStatus').style.display = 'none';
            grid.innerHTML =
                '<div style="grid-column:1/-1;text-align:center;padding:48px;color:#94a3b8">' +
                '<i class="fa-solid fa-spinner fa-spin fa-2x"></i>' +
                '<p style="margin-top:12px">Cargando rutas disponibles...</p>' +
                '</div>';
        }
        transporteRequestInFlight = true;
        transporteInFlightRequestId = solicitudId;

        window.TECatalogCache.fetchJson(
            "../../transporte/listar.php",
            {
                credentials: "include"
            },
            'No se pudieron cargar las rutas disponibles.',
            backgroundRefresh
        )

            .then(function (res) {
                if (solicitudId !== busquedaTransporteId) {
                    finalizarCargaTransporte(solicitudId);
                    return;
                }
                finalizarCargaTransporte(solicitudId);
                if (!res.ok || !Array.isArray(res.data)) {
                    throw new Error(res.error || 'El servidor devolvió una respuesta inválida.');
                }

                var snapshot = JSON.stringify(res.data);
                if (backgroundRefresh && snapshot === rutasPublicasSnapshot) return;
                rutasPublicasSnapshot = snapshot;

                grid.innerHTML = "";


                if (!res.data.length) {

                    grid.innerHTML =
                        '<div style="grid-column:1/-1;text-align:center;padding:48px;color:#94a3b8">' +
                        '<i class="fa-solid fa-bus fa-2x"></i>' +
                        '<p style="margin-top:12px">No hay rutas disponibles por el momento.</p>' +
                        '</div>';

                    return;
                }


                res.data.forEach(
                    function (item) {

                        renderCard(item);

                    }
                );

                actualizarPaginacionTransporte();
            })

            .catch(function (error) {
                if (solicitudId !== busquedaTransporteId) {
                    finalizarCargaTransporte(solicitudId);
                    return;
                }
                finalizarCargaTransporte(solicitudId);
                if (backgroundRefresh) {
                    console.error('[TourismEasy] No se pudieron actualizar las rutas en segundo plano:', error);
                    return;
                }
                ocultarPaginacionTransporte();
                console.error('Error cargando rutas de transporte:', error);

                var errorMessage = document.createElement('p');
                errorMessage.textContent = error.message || 'Error al cargar las rutas. Intenta recargar la página.';
                errorMessage.style.cssText = 'grid-column:1/-1;text-align:center;padding:48px;color:#ef4444';
                grid.replaceChildren(errorMessage);

            });

    }


    cargarTodo();

    window.setInterval(function () {
        var filtros = ['tOrigen', 'tDestino', 'tFecha', 'tClase']
            .map(function (id) { return document.getElementById(id); });
        if (document.visibilityState !== 'visible' ||
            !grid.getClientRects().length ||
            transporteRequestInFlight ||
            filtros.some(function (input) { return input && input.value; }) ||
            filtros.indexOf(document.activeElement) !== -1) return;
        var detailModal = document.getElementById('transporte-detalle-overlay');
        if (detailModal && detailModal.classList.contains('visible')) return;
        cargarTodo({ background: true });
    }, 30000);


    // Se exponen para que el script del buscador
    // pueda renderizar resultados de búsqueda
    // y recargar el listado completo.

    window.transporteRenderCard =
        renderCard;


    window.transporteCargarTodo =
        cargarTodo;


    window.transporteGrid =
        grid;

})();