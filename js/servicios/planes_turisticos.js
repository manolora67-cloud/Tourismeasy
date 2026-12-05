// ============================================================
// planes_turisticos.js — Lógica propia de la página Planes Turísticos
// (buscador/filtro, modal de detalles y carga dinámica desde el backend)
// ============================================================

// Arma el link de WhatsApp a partir de un teléfono (con o sin +57, espacios, guiones)
// y un mensaje precargado. Devuelve null si no hay teléfono válido.
function buildWhatsAppLink(telefono, mensaje) {
    var digits = String(telefono || "").replace(/[^\d]/g, "");
    if (!digits) return null;
    if (digits.length === 10) digits = "57" + digits; // número colombiano sin indicativo
    return "https://wa.me/" + digits + (mensaje ? ("?text=" + encodeURIComponent(mensaje)) : "");
}

function getPlanImageUrl(imagePath) {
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

// Actualiza (o esconde) el botón de WhatsApp del modal según los datos del plan
function actualizarBotonWhatsApp(plan) {
    var waBtn = document.getElementById("plan-whatsapp");
    if (!waBtn) return;
    var telefono = plan.whatsapp || "";
    var mensaje = "Hola, vi el plan " + (plan.titulo || "") + " en TourismEasy y quisiera más información.";
    var link = buildWhatsAppLink(telefono, mensaje);
    waBtn.dataset.idProducto = plan.idProducto || "";
    waBtn.dataset.categoria = "Plan";
    if (link) {
        waBtn.href = link;
        waBtn.style.display = "";
    } else {
        waBtn.style.display = "none";
    }
}

var planesDialogFocus = null;

function mostrarDetallePlan(plan) {
    var titulo = plan.titulo || "";
    var image = document.getElementById("plan-img");
    var imageUrl = getPlanImageUrl(plan.img);
    image.hidden = !imageUrl;
    if (imageUrl) image.src = imageUrl;
    else image.removeAttribute("src");
    image.alt = titulo;
    document.getElementById("plan-titulo").textContent = titulo;
    document.getElementById("plan-categoria").textContent = plan.categoria || "";
    document.getElementById("plan-ubicacion").textContent = plan.ubicacion || "";
    document.getElementById("plan-duracion").textContent = plan.duracion || "";
    document.getElementById("plan-incluye").textContent = plan.incluye || "";
    document.getElementById("plan-accesibilidad").textContent = plan.accesibilidad
        || "Consulta con la empresa sobre las condiciones de accesibilidad.";
    document.getElementById("plan-precio").textContent = plan.precio || "";
    actualizarBotonWhatsApp(plan);
    var overlay = document.getElementById("plan-detalle-overlay");
    overlay.removeAttribute("aria-hidden");
    overlay.classList.add("visible");
    document.body.style.overflow = "hidden";
    planesDialogFocus.open(document.activeElement);
}

// ── MODAL VER DETALLES DE PLAN TURÍSTICO ─────────────────────
(function () {
    var overlay = document.getElementById('plan-detalle-overlay');
    var cerrar = document.getElementById('plan-cerrar');
    planesDialogFocus = window.TEUI.createDialogFocusManager(overlay);

    document.querySelectorAll('.btn-ver-detalles').forEach(function (btn) {
        btn.addEventListener('click', function () {
            mostrarDetallePlan(btn.dataset);
        });
    });

    function cerrarModal() {
        if (!overlay.classList.contains('visible')) return;
        overlay.classList.remove('visible');
        overlay.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
        planesDialogFocus.close();
        window.TEUI.notifyClosed("Detalle");
    }

    cerrar.addEventListener('click', cerrarModal);
    overlay.addEventListener('click', function (e) {
        if (e.target === overlay) cerrarModal();
    });
    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') cerrarModal();
    });
})();

(function () {
    var grid = document.getElementById("planes-results-grid");
    if (!grid) return;
    var selectLugar = document.getElementById("filtro-lugar");
    var selectTipo = document.getElementById("filtro-tipo");
    var selectAccesibilidad = document.getElementById("filtro-accesibilidad");
    var searchStatus = document.getElementById("plan-search-status");
    var pagination = document.getElementById("plan-pagination");
    var pageSummary = document.getElementById("plan-page-summary");
    var previousPage = document.getElementById("plan-previous-page");
    var nextPage = document.getElementById("plan-next-page");
    var noResults = document.createElement("p");
    var currentPage = 1;
    var pageSize = 6;
    var requestId = 0;
    var requestInFlight = false;
    var lastPlanSnapshot = null;
    var filterOptionsLoaded = false;
    var accessibilitySearchTimer = null;

    noResults.className = "plan-empty-state";
    noResults.textContent = "No encontramos planes con esos filtros. ¡Intenta otra combinación!";

    function setSearchStatus(message, error) {
        searchStatus.textContent = message;
        searchStatus.classList.toggle("error", Boolean(error));
    }

    function populateFilterOptions(items) {
        var destinations = new Map();
        var types = new Map();
        items.forEach(function (item) {
            var cityId = String(item.id_ciudad || "").trim();
            var cityName = String(item.ciudad || "").trim();
            var typeId = String(item.id_tipo_plan || "").trim();
            var typeName = String(item.tipo_plan || "").trim();
            if (cityId && cityName) destinations.set(cityId, cityName);
            if (typeId && typeName) types.set(typeId, typeName);
        });

        Array.from(destinations.entries()).sort(function (a, b) {
            return a[1].localeCompare(b[1], "es");
        }).forEach(function (entry) {
            var option = document.createElement("option");
            option.value = entry[0];
            option.textContent = entry[1];
            selectLugar.appendChild(option);
        });

        Array.from(types.entries()).sort(function (a, b) {
            return a[1].localeCompare(b[1], "es");
        }).forEach(function (entry) {
            var option = document.createElement("option");
            option.value = entry[0];
            option.textContent = entry[1];
            selectTipo.appendChild(option);
        });

    }

    function renderPage() {
        var cards = Array.from(grid.querySelectorAll(".card-item"));
        var totalPages = Math.ceil(cards.length / pageSize);
        currentPage = Math.max(1, Math.min(currentPage, totalPages || 1));
        var start = (currentPage - 1) * pageSize;
        var end = Math.min(start + pageSize, cards.length);
        var visibleCards = new Set(cards.slice(start, end));
        cards.forEach(function (card) {
            card.hidden = !visibleCards.has(card);
        });

        if (!cards.length) {
            pagination.hidden = true;
            noResults.hidden = false;
            grid.appendChild(noResults);
            return;
        }

        noResults.remove();
        pageSummary.textContent = "Mostrando " + (start + 1) + "–" + end + " de " + cards.length +
            " planes · Página " + currentPage + " de " + totalPages;
        var focusedPageButton = document.activeElement;
        previousPage.disabled = currentPage === 1;
        nextPage.disabled = currentPage === totalPages;
        pagination.hidden = totalPages <= 1;
        if (focusedPageButton === nextPage && nextPage.disabled && !previousPage.disabled) {
            previousPage.focus();
        } else if (focusedPageButton === previousPage && previousPage.disabled && !nextPage.disabled) {
            nextPage.focus();
        }
    }

    function searchPlans(options) {
        var backgroundRefresh = Boolean(options && options.background);
        if (backgroundRefresh && requestInFlight) return;

        var params = new URLSearchParams();
        if (selectLugar.value) params.set("id_ciudad", selectLugar.value);
        if (selectTipo.value) params.set("id_tipo_plan", selectTipo.value);
        if (selectAccesibilidad.value) params.set("accesibilidad", selectAccesibilidad.value);

        var currentRequest = ++requestId;
        if (!backgroundRefresh) {
            pagination.hidden = true;
            setSearchStatus("Buscando planes turísticos…");
            grid.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:48px;color:#94a3b8"><i class="fa-solid fa-spinner fa-spin fa-2x"></i><p style="margin-top:12px">Buscando planes turísticos…</p></div>';
        }
        requestInFlight = true;

        window.TECatalogCache.fetchJson(
            "../../planes/buscar.php?" + params.toString(),
            { credentials: "include" },
            "No se pudieron buscar los planes turísticos.",
            backgroundRefresh
        )
            .then(function (result) {
                if (currentRequest !== requestId) return;
                requestInFlight = false;
                if (!result.ok || !Array.isArray(result.data)) {
                    throw new Error(result.error || "El servidor devolvió una respuesta inválida.");
                }
                var snapshot = JSON.stringify(result.data);
                if (backgroundRefresh && snapshot === lastPlanSnapshot) return;
                lastPlanSnapshot = snapshot;

                grid.innerHTML = "";
                if (!filterOptionsLoaded) {
                    populateFilterOptions(result.data);
                    filterOptionsLoaded = true;
                }
                result.data.forEach(renderCard);
                if (!backgroundRefresh) currentPage = 1;
                renderPage();
                setSearchStatus(result.data.length + (result.data.length === 1
                    ? " plan publicado."
                    : " planes publicados."));
            })
            .catch(function (error) {
                if (currentRequest !== requestId) return;
                requestInFlight = false;
                if (backgroundRefresh) {
                    console.error("[TourismEasy] No se pudieron actualizar los planes en segundo plano:", error);
                    return;
                }
                grid.replaceChildren();
                pagination.hidden = true;
                setSearchStatus(error.message || "Error al buscar planes turísticos.", true);
            });
    }

    function renderCard(item) {
        var nombre = String(item.nombre || "Sin nombre");
        var categoria = String(item.tipo_plan || "Plan");
        var ciudad = String(item.ciudad || "");
        var precio = parseInt(item.precio, 10);
        var precioDisplay = precio ? "$" + precio.toLocaleString("es-CO") : "Consultar";
        var card = document.createElement("article");
        card.className = "card-item card-item--empresa";
        card.dataset.lugar = ciudad.toLowerCase();
        card.dataset.tipo = categoria.toLowerCase();

        var imageUrl = getPlanImageUrl(item.img_url);
        if (imageUrl) {
            var image = document.createElement("img");
            image.className = "card-banner";
            image.loading = "lazy";
            image.decoding = "async";
            image.src = window.TEImagenCloudinary
                ? window.TEImagenCloudinary.tarjeta(imageUrl)
                : imageUrl;
            image.alt = nombre;
            card.appendChild(image);
        } else {
            var imagePlaceholder = document.createElement("div");
            imagePlaceholder.className = "card-banner";
            imagePlaceholder.style.cssText = "background:linear-gradient(135deg,#1e1b4b,var(--theme-primary-dark,#4c1d95));display:flex;align-items:center;justify-content:center;height:200px;";
            var placeholderIcon = document.createElement("i");
            placeholderIcon.className = "fa-solid fa-map-location-dot";
            placeholderIcon.style.cssText = "font-size:3rem;color:var(--theme-primary-light,#a855f7);";
            imagePlaceholder.appendChild(placeholderIcon);
            card.appendChild(imagePlaceholder);
        }

        var body = document.createElement("div");
        body.className = "card-body";
        var tag = document.createElement("span");
        tag.className = "card-tag";
        tag.style.cssText = "background:rgba(var(--theme-primary-light-rgb,168,85,247),0.18);color:var(--theme-primary-light,#a855f7);text-transform:uppercase;font-size:.75rem;font-weight:800;";
        tag.textContent = categoria;
        var title = document.createElement("h3");
        title.textContent = nombre;
        var description = document.createElement("p");
        description.style.cssText = "display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;line-height:1.6;flex-grow:1;margin-bottom:16px;";
        description.textContent = String(item.descripcion || (ciudad + " · " + (item.accesibilidad || "")));
        var footer = document.createElement("div");
        footer.className = "card-footer";
        var price = document.createElement("span");
        price.className = "price";
        price.textContent = precioDisplay;
        var detailsButton = document.createElement("button");
        detailsButton.className = "btn-reservar btn-ver-detalles btn-ver-detalles-emp-plan";
        detailsButton.type = "button";
        detailsButton.textContent = "Ver detalles";
        detailsButton.addEventListener("click", function () {
            mostrarDetallePlan({
                titulo: nombre,
                categoria: String(item.tipo_plan || "Plan turistico"),
                idProducto: item.id || "",
                ubicacion: ciudad,
                duracion: item.duracion || "—",
                incluye: item.incluye || "—",
                accesibilidad: item.accesibilidad || "",
                precio: precioDisplay,
                whatsapp: item.whatsapp || item.telefono || item.num_contacto_empresa || "",
                img: item.img_url || ""
            });
        });
        var companyButton = document.createElement("button");
        companyButton.className = "btn-reservar btn-ver-empresa";
        companyButton.type = "button";
        companyButton.textContent = "Ver empresa";
        companyButton.addEventListener("click", function () {
            window.TEEmpresaModal.open({
                nombre: item.empresa,
                descripcion: item.descripcion_empresa,
                telefono: item.telefono || item.num_contacto_empresa,
                email: item.email_empresa
            });
        });
        footer.appendChild(price);
        footer.appendChild(detailsButton);
        footer.appendChild(companyButton);
        body.appendChild(tag);
        body.appendChild(title);
        body.appendChild(description);
        body.appendChild(footer);
        card.appendChild(body);
        grid.appendChild(card);
    }

    function searchPlansNow() {
        window.clearTimeout(accessibilitySearchTimer);
        searchPlans();
    }

    document.getElementById("btn-explorar").addEventListener("click", function () {
        searchPlansNow();
    });
    document.getElementById("btn-limpiar-planes").addEventListener("click", function () {
        window.clearTimeout(accessibilitySearchTimer);
        selectLugar.value = "";
        selectTipo.value = "";
        selectAccesibilidad.value = "";
        searchPlansNow();
    });
    [selectLugar, selectTipo].forEach(function (select) {
        select.addEventListener("change", function () {
            searchPlansNow();
        });
    });
    selectAccesibilidad.addEventListener("input", function () {
        window.clearTimeout(accessibilitySearchTimer);
        accessibilitySearchTimer = window.setTimeout(searchPlans, 250);
    });
    selectAccesibilidad.addEventListener("change", searchPlansNow);
    selectAccesibilidad.addEventListener("keydown", function (event) {
        if (event.key === "Enter") {
            event.preventDefault();
            searchPlansNow();
        }
    });
    previousPage.addEventListener("click", function () {
        if (currentPage > 1) {
            currentPage--;
            renderPage();
        }
    });
    nextPage.addEventListener("click", function () {
        currentPage++;
        renderPage();
    });

    searchPlans();

    window.setInterval(function () {
        if (document.visibilityState !== "visible" || !grid.getClientRects().length || requestInFlight) return;
        if ([selectLugar, selectTipo, selectAccesibilidad].indexOf(document.activeElement) !== -1) return;
        var detailModal = document.getElementById("plan-detalle-overlay");
        if (detailModal && detailModal.classList.contains("visible")) return;
        searchPlans({ background: true });
    }, 30000);
})();
