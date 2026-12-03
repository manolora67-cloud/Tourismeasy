(function () {
    "use strict";

    document.addEventListener("DOMContentLoaded", function () {
        var form = document.getElementById("catalogoForm");
        var table = document.getElementById("catalogosTabla");
        var status = document.getElementById("catalogosEstado");
        var identifierTitle = document.getElementById("catalogoIdentificadorTitulo");
        var count = document.getElementById("catalogosConteo");
        var formTitle = document.getElementById("catalogoFormTitulo");
        var formHelp = document.getElementById("catalogoFormAyuda");
        var summaryName = document.getElementById("catalogosResumenNombre");
        var summaryActive = document.getElementById("catalogosActivos");
        var summaryInactive = document.getElementById("catalogosInactivos");
        var summaryTotal = document.getElementById("catalogosTotal");
        var summaryUsageTotal = document.getElementById("catalogosUsoTotal");
        var usageList = document.getElementById("catalogosUsoActual");
        if (!form || !table || !status || !identifierTitle || !count || !formTitle || !formHelp ||
            !summaryName || !summaryActive || !summaryInactive || !summaryTotal || !summaryUsageTotal || !usageList) return;

        var API_URL = "../../admin/catalogos.php?admin=1";
        var csrfToken = "";
        var catalogData = null;
        var editing = null;
        var typeSelect = document.getElementById("catalogoTipo");
        var nameInput = document.getElementById("catalogoNombre");
        var idInput = document.getElementById("catalogoId");
        var saveButton = document.getElementById("catalogoGuardar");
        var cancelButton = document.getElementById("catalogoCancelar");
        var labels = {
            tipos_plan: {
                name: "Tipos de plan turístico",
                maxLength: 28,
                example: "Ej. Ecoturismo",
                usoSingular: "plan turístico",
                usoPlural: "planes turísticos"
            },
            tipos_hospedaje: {
                name: "Tipos de hospedaje",
                maxLength: 30,
                example: "Ej. Hotel boutique",
                usoSingular: "alojamiento",
                usoPlural: "alojamientos"
            },
            categorias_artesania: {
                name: "Categorías artesanales",
                maxLength: 50,
                example: "Ej. Tejidos",
                usoSingular: "producto artesanal",
                usoPlural: "productos artesanales"
            },
            servicios_hospedaje: {
                name: "Servicios de hospedaje",
                maxLength: 100,
                example: "Ej. Desayuno incluido",
                usoSingular: "hospedaje con este servicio",
                usoPlural: "hospedajes con este servicio"
            },
            clases_transporte: {
                name: "Clases de transporte",
                maxLength: 100,
                example: "Ej. Servicio ejecutivo",
                usoSingular: "servicio de transporte",
                usoPlural: "servicios de transporte"
            }
        };

        function setStatus(message, isError) {
            status.textContent = message;
            status.classList.toggle("is-error", Boolean(isError));
        }

        function resetForm() {
            editing = null;
            form.reset();
            idInput.value = "";
            typeSelect.disabled = false;
            cancelButton.hidden = true;
            saveButton.innerHTML = '<i class="fa-solid fa-plus"></i> Agregar';
            formTitle.textContent = "Agregar opción";
            formHelp.textContent = "Añade una opción para que pueda seleccionarse en nuevas publicaciones.";
        }

        function addCell(row, value, label) {
            var cell = document.createElement("td");
            cell.textContent = value == null ? "" : String(value);
            if (label) cell.dataset.label = label;
            row.appendChild(cell);
            return cell;
        }

        function mostrarMensajeUso(message) {
            usageList.replaceChildren();
            var notice = document.createElement("p");
            notice.className = "catalogos-usage-message";
            notice.textContent = message;
            usageList.appendChild(notice);
        }

        function totalUsoOpciones(items) {
            if (!items.every(function (item) {
                return Number.isSafeInteger(item.uso_actual) && item.uso_actual >= 0;
            })) {
                return null;
            }
            var total = items.reduce(function (sum, item) {
                return sum + item.uso_actual;
            }, 0);
            return Number.isSafeInteger(total) ? total : null;
        }

        function renderUsage(items, type) {
            usageList.replaceChildren();
            if (totalUsoOpciones(items) === null) {
                mostrarMensajeUso("No se recibieron conteos válidos. Verifica la función fn_listar_catalogos instalada.");
                return;
            }
            if (!items.length) {
                mostrarMensajeUso("No hay opciones registradas en este catálogo.");
                return;
            }

            items.forEach(function (item) {
                var row = document.createElement("div");
                row.className = "catalogos-usage-item";
                var name = document.createElement("span");
                name.className = "catalogos-usage-item__name";
                name.textContent = item.nombre;
                name.title = item.nombre;
                var usage = document.createElement("span");
                usage.className = "catalogos-usage-item__count";
                usage.textContent = item.uso_actual + " " +
                    (item.uso_actual === 1 ? labels[type].usoSingular : labels[type].usoPlural);
                row.append(name, usage);
                usageList.appendChild(row);
            });
        }

        function render() {
            if (!catalogData) return;
            var type = typeSelect.value;
            var options = Array.isArray(catalogData[type]) ? catalogData[type] : [];
            identifierTitle.textContent = type === "categorias_artesania" ? "Código" : "ID";
            nameInput.maxLength = labels[type].maxLength;
            nameInput.placeholder = labels[type].example;
            summaryName.textContent = labels[type].name;
            formTitle.textContent = editing ? "Editar opción" : "Agregar opción";
            formHelp.textContent = editing
                ? "Actualiza el nombre de esta opción."
                : "Añade una opción para que pueda seleccionarse en nuevas publicaciones.";
            count.textContent = options.length + (options.length === 1 ? " opción" : " opciones");
            summaryActive.textContent = options.filter(function (item) { return item.activo; }).length;
            summaryInactive.textContent = options.filter(function (item) { return !item.activo; }).length;
            summaryTotal.textContent = options.length;
            var totalUsos = totalUsoOpciones(options);
            summaryUsageTotal.textContent = totalUsos === null ? "—" : totalUsos.toLocaleString("es-CO");
            var items = options;
            items = items.slice().sort(function (a, b) {
                return String(a.nombre).localeCompare(String(b.nombre), "es");
            });
            renderUsage(items, type);

            table.replaceChildren();
            if (!items.length) {
                var empty = document.createElement("tr");
                var emptyCell = addCell(empty, "No hay opciones registradas en este catálogo.");
                emptyCell.colSpan = 4;
                emptyCell.className = "catalog-empty";
                table.appendChild(empty);
                return;
            }

            items.forEach(function (item) {
                var row = document.createElement("tr");
                addCell(row, item.codigo || item.id, identifierTitle.textContent);
                addCell(row, item.nombre, "Nombre");

                var stateCell = document.createElement("td");
                stateCell.dataset.label = "Estado";
                var badge = document.createElement("span");
                badge.className = item.activo ? "status-badge status-badge--active" : "status-badge status-badge--inactive";
                badge.textContent = item.activo ? "Activo" : "Inactivo";
                stateCell.appendChild(badge);
                row.appendChild(stateCell);

                var actionsCell = document.createElement("td");
                actionsCell.dataset.label = "Acciones";
                var actions = document.createElement("div");
                actions.className = "table-actions";
                var edit = document.createElement("button");
                edit.type = "button";
                edit.className = "catalog-action";
                edit.textContent = "Editar";
                edit.addEventListener("click", function () {
                    editing = { type: type, item: item };
                    typeSelect.disabled = true;
                    idInput.value = item.id;
                    nameInput.value = item.nombre;
                    cancelButton.hidden = false;
                    saveButton.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Guardar';
                    formTitle.textContent = "Editar opción";
                    formHelp.textContent = "Actualiza el nombre de esta opción.";
                    nameInput.focus();
                    form.scrollIntoView({ behavior: "smooth", block: "center" });
                });

                var toggle = document.createElement("button");
                toggle.type = "button";
                toggle.className = "catalog-action";
                toggle.textContent = item.activo ? "Desactivar" : "Activar";
                toggle.addEventListener("click", function () {
                    guardar({
                        tipo: type,
                        accion: "toggle",
                        id: item.id,
                        activo: !item.activo
                    });
                });
                actions.append(edit, toggle);
                actionsCell.appendChild(actions);
                row.appendChild(actionsCell);
                table.appendChild(row);
            });
        }

        async function cargar() {
            setStatus("Cargando catálogos…", false);
            try {
                var response = await fetch(API_URL, { credentials: "include", cache: "no-store" });
                var result = await response.json();
                if (!response.ok || !result.ok || !result.data) {
                    throw new Error(result.error || "No se pudieron cargar los catálogos.");
                }
                csrfToken = result.csrf;
                catalogData = result.data;
                render();
                setStatus("Mostrando solo las opciones de " + labels[typeSelect.value].name + ".", false);
            } catch (error) {
                console.error("Error cargando catálogos:", error);
                setStatus(error.message || "No se pudieron cargar los catálogos.", true);
                table.replaceChildren();
                mostrarMensajeUso("No se pudieron cargar los conteos de uso.");
                var row = document.createElement("tr");
                var cell = addCell(row, "No se pudieron cargar los catálogos.");
                cell.colSpan = 4;
                table.appendChild(row);
            }
        }

        async function guardar(payload) {
            saveButton.disabled = true;
            try {
                var response = await fetch(API_URL, {
                    method: "POST",
                    credentials: "include",
                    headers: {
                        "Content-Type": "application/json",
                        "X-CSRF-Token": csrfToken
                    },
                    body: JSON.stringify(payload)
                });
                var result = await response.json();
                if (!response.ok || !result.ok) {
                    throw new Error(result.error || "No se pudo guardar el catálogo.");
                }
                if (payload.accion !== "toggle") resetForm();
                await cargar();
                setStatus("El catálogo se guardó correctamente.", false);
            } catch (error) {
                console.error("Error guardando catálogo:", error);
                setStatus(error.message || "No se pudo guardar el catálogo.", true);
            } finally {
                saveButton.disabled = false;
            }
        }

        form.addEventListener("submit", function (event) {
            event.preventDefault();
            guardar({
                tipo: editing ? editing.type : typeSelect.value,
                accion: editing ? "update" : "create",
                id: editing ? editing.item.id : null,
                nombre: nameInput.value.trim()
            });
        });

        typeSelect.addEventListener("change", function () {
            resetForm();
            render();
            setStatus("Mostrando solo las opciones de " + labels[typeSelect.value].name + ".", false);
        });
        cancelButton.addEventListener("click", resetForm);
        cargar();
    });
})();
