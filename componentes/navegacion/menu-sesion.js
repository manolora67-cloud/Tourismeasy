(function () {
    "use strict";

    var panelesEmpresa = {
        TRANSPORTE: { ruta: "empresas/panel_transporte.html", icono: "fa-bus", nombre: "Transporte" },
        HOSPEDAJE: { ruta: "empresas/panel_hospedaje.html", icono: "fa-hotel", nombre: "Hospedaje" },
        PLANES: { ruta: "empresas/panel_planes.html", icono: "fa-map-location-dot", nombre: "Planes turísticos" },
        TODO: { ruta: null, icono: "fa-star", nombre: "Servicios turísticos" }
    };

    var menus = {
        admin: {
            etiqueta: "Administrador",
            avatar: "AD",
            items: [
                { texto: "Ir al sitio", ruta: "index.html", icono: "fa-house" },
                { texto: "Panel Administrador", ruta: "html/administracion/panel_administrador.html", icono: "fa-shield-halved", activo: "panel" },
                { texto: "Mi Perfil", ruta: "html/administracion/perfil_administrador.html", icono: "fa-user", activo: "perfil" },
                { texto: "Configuración", ruta: "html/administracion/configuracion_administrador.html", icono: "fa-gear", activo: "config" },
                { texto: "Plataforma", ruta: "html/administracion/plataforma_administrador.html", icono: "fa-diagram-project", activo: "plataforma" },
                { texto: "Festividades", ruta: "html/administracion/festividades_administrador.html", icono: "fa-calendar-days", activo: "festividades" },
                { texto: "Catálogos", ruta: "html/administracion/catalogos_administrador.html", icono: "fa-list-check", activo: "catalogos" }
            ]
        },
        empresa: {
            etiqueta: "Empresa",
            avatar: "EM",
            items: [
                { activo: "panel", panelEmpresa: true },
                { texto: "Mi Perfil", ruta: "html/empresas/perfil_empresa.html", icono: "fa-user", activo: "perfil" },
                { texto: "Configuración", ruta: "html/empresas/configuracion_empresa.html", icono: "fa-gear", activo: "config" }
            ]
        },
        artesano: {
            etiqueta: "Artesano",
            avatar: "AR",
            items: [
                { texto: "Mi Panel de Productos", ruta: "e-commerce/admin.php", icono: "fa-box", activo: "panel" },
                { texto: "Mi Perfil", ruta: "e-commerce/perfil_artesano.php", icono: "fa-user", activo: "perfil" }
            ]
        }
    };
    var actualizarServicioEmpresa = null;

    function obtenerSesion() {
        try {
            var raw = localStorage.getItem("te_session") || sessionStorage.getItem("te_session");
            return raw ? JSON.parse(raw) : null;
        } catch (error) {
            console.error("No se pudo leer la sesión para el menú.", error);
            return null;
        }
    }

    function nombreUsuario(usuario) {
        var nombre = usuario.nombreCompleto || usuario.nombre || usuario.nom_persona
            || usuario.nom_empresa || usuario.nombre_empresa || usuario.name || "";
        return typeof nombre === "string" && nombre.trim() ? nombre.trim() : "Cuenta TourismEasy";
    }

    function iniciales(nombre, predeterminadas) {
        var partes = nombre.trim().split(/\s+/).filter(Boolean);
        if (!partes.length || nombre === "Cuenta TourismEasy") return predeterminadas;
        return (partes[0][0] + (partes.length > 1 ? partes[partes.length - 1][0] : ""))
            .toLocaleUpperCase();
    }

    function cargarNombrePerfil(rol, raiz, aplicarNombre, manejarError) {
        var endpoints = {
            admin: "login/get_perfil_admin.php",
            empresa: "soli_empresas/get_perfil_empresa.php",
            artesano: "e-commerce/perfil_artesano.php"
        };

        fetch(raiz + endpoints[rol], {
            credentials: "include",
            cache: "no-store"
        })
            .then(function (response) {
                if (!response.ok) throw new Error("HTTP " + response.status);
                return response.json();
            })
            .then(function (data) {
                var perfil = rol === "admin" ? data.admin
                    : rol === "empresa" ? data.empresa
                        : data.perfil;
                if (!data.ok || !perfil) {
                    throw new Error(data.error || "La respuesta del perfil no es válida.");
                }

                var nombre = rol === "empresa"
                    ? String(perfil.nombre || "").trim()
                    : [perfil.nombre, perfil.apellido].filter(Boolean).join(" ").trim();
                if (!nombre) throw new Error("El servidor no devolvió el nombre de la cuenta.");
                aplicarNombre(nombre);
            })
            .catch(function (error) {
                console.error("No se pudo cargar el nombre de la cuenta.", error);
                manejarError(error);
            });
    }

    function agregarIcono(enlace, icono) {
        if (!icono) return;
        var elemento = document.createElement("i");
        elemento.className = "fa-solid " + icono;
        elemento.setAttribute("aria-hidden", "true");
        enlace.appendChild(elemento);
    }

    function cerrarSesion(rol, raiz) {
        if (rol === "artesano") return;
        if (window.TEUI && typeof window.TEUI.logoutAdmin === "function") {
            window.TEUI.logoutAdmin(raiz + "login/logout_admin.php", raiz + "index.html");
        } else {
            console.error("No está disponible el servicio común para cerrar sesión.");
        }
    }

    function montar() {
        var slot = document.getElementById("sessionWidgetSlot");
        if (!slot) return false;

        var usuario = obtenerSesion();
        var rol = slot.dataset.role || (usuario && usuario.tipo);
        if (!usuario || !menus[rol] || usuario.tipo !== rol) return false;
        var logoutAnterior = document.getElementById("btnLogoutArtesano");
        if (logoutAnterior) logoutAnterior.remove();

        var configuracion = menus[rol];
        var raiz = slot.dataset.root || "../../";
        var paginaActiva = slot.dataset.active || "";
        var nombre = nombreUsuario(usuario);
        var enlacePanelEmpresa = null;
        var tipoServicio = null;

        function obtenerServicioEmpresa(valor) {
            var servicio = String(valor || "TRANSPORTE").toUpperCase();
            if (servicio === "VIAJES") servicio = "TRANSPORTE";
            if (servicio === "PLANES TURÍSTICOS") servicio = "PLANES";
            if (servicio === "TODOS LOS SERVICIOS") servicio = "TODO";
            return panelesEmpresa[servicio] || null;
        }

        var widget = document.createElement("div");
        widget.id = "sessionWidget";
        widget.className = "session-widget";

        var boton = document.createElement("button");
        boton.type = "button";
        boton.className = "session-trigger";
        boton.id = "sessionTrigger";
        boton.setAttribute("aria-haspopup", "true");
        boton.setAttribute("aria-expanded", "false");

        var avatar = document.createElement("div");
        avatar.className = "session-avatar";
        avatar.textContent = configuracion.avatar;
        avatar.style.visibility = "hidden";
        var informacion = document.createElement("div");
        informacion.className = "session-info";
        var nombreElemento = document.createElement("span");
        nombreElemento.className = "session-name";
        if (rol === "artesano") nombreElemento.id = "artesanoNombre";
        nombreElemento.textContent = nombre;
        nombreElemento.title = nombre;
        nombreElemento.style.visibility = "hidden";
        var tipo = document.createElement("span");
        tipo.className = "session-tipo";
        tipo.textContent = configuracion.etiqueta;
        if (rol === "empresa") {
            tipoServicio = obtenerServicioEmpresa(usuario.tipoServicio || usuario.servicio);
            tipo.textContent = tipoServicio ? tipoServicio.nombre : configuracion.etiqueta;
        }
        informacion.append(nombreElemento, tipo);
        var chevron = document.createElement("i");
        chevron.className = "fa-solid fa-chevron-down session-chevron";
        chevron.id = "sessionChevron";
        chevron.setAttribute("aria-hidden", "true");
        boton.append(avatar, informacion, chevron);

        var menu = document.createElement("div");
        menu.className = "session-dropdown";
        menu.id = "sessionDropdown";
        menu.setAttribute("role", "menu");
        configuracion.items.forEach(function (item) {
            var enlace = document.createElement("a");
            enlace.className = "session-menu-item";
            if (
                (rol === "empresa" && item.panelEmpresa)
                || (rol === "admin" && item.activo === paginaActiva)
                || (rol === "artesano" && item.activo === paginaActiva)
            ) {
                enlace.classList.add("session-menu-highlight");
            }
            if (item.panelEmpresa) {
                enlacePanelEmpresa = enlace;
                var panel = tipoServicio;
                if (panel && panel.ruta) {
                    enlace.href = raiz + "html/" + panel.ruta;
                    agregarIcono(enlace, panel.icono);
                    enlace.appendChild(document.createTextNode("Panel de " + panel.nombre));
                } else {
                    enlace.href = raiz + "html/empresas/perfil_empresa.html";
                    agregarIcono(enlace, "fa-user");
                    enlace.appendChild(document.createTextNode("Mi Perfil"));
                }
            } else {
                enlace.href = raiz + item.ruta;
                agregarIcono(enlace, item.icono);
                enlace.appendChild(document.createTextNode(item.texto));
            }
            enlace.setAttribute("role", "menuitem");
            menu.appendChild(enlace);
        });

        var salir = document.createElement(rol === "artesano" ? "button" : "a");
        salir.className = rol === "artesano"
            ? "session-logout-direct"
            : "session-menu-item session-menu-danger";
        salir.id = rol === "artesano" ? "btnLogoutArtesano" : "btnLogout";
        if (rol === "artesano") {
            salir.type = "button";
            salir.setAttribute("aria-label", "Cerrar sesión");
            salir.title = "Cerrar sesión";
            var logoutIcon = document.createElement("i");
            logoutIcon.className = "fa-solid fa-right-from-bracket";
            logoutIcon.setAttribute("aria-hidden", "true");
            var logoutLabel = document.createElement("span");
            logoutLabel.className = "session-logout-label";
            logoutLabel.textContent = "Cerrar sesión";
            salir.append(logoutIcon, logoutLabel);
        } else {
            salir.href = "#";
            salir.setAttribute("role", "menuitem");
            agregarIcono(salir, "fa-right-from-bracket");
            salir.appendChild(document.createTextNode("Cerrar sesión"));
            menu.appendChild(salir);
        }

        widget.append(boton, menu);
        slot.replaceChildren(widget);
        if (rol === "artesano") {
            var darkModeToggle = document.getElementById("dark-mode-toggle");
            if (darkModeToggle && darkModeToggle.parentNode === slot.parentNode) {
                darkModeToggle.insertAdjacentElement("afterend", salir);
            } else {
                slot.insertAdjacentElement("afterend", salir);
            }
        }

        cargarNombrePerfil(rol, raiz, function (nombrePerfil) {
            nombreElemento.textContent = nombrePerfil;
            nombreElemento.title = nombrePerfil;
            nombreElemento.style.visibility = "visible";
            avatar.textContent = iniciales(nombrePerfil, configuracion.avatar);
            avatar.style.visibility = "visible";
        }, function () {
            nombreElemento.textContent = "No disponible";
            nombreElemento.title = "No disponible";
            nombreElemento.style.visibility = "visible";
            avatar.style.visibility = "visible";
        });

        function cerrarMenu() {
            menu.classList.remove("open");
            boton.setAttribute("aria-expanded", "false");
            chevron.style.transform = "rotate(0deg)";
        }

        boton.addEventListener("click", function (event) {
            event.stopPropagation();
            var abierto = menu.classList.toggle("open");
            boton.setAttribute("aria-expanded", String(abierto));
            chevron.style.transform = abierto ? "rotate(180deg)" : "rotate(0deg)";
        });
        menu.addEventListener("click", function (event) {
            event.stopPropagation();
        });
        document.addEventListener("click", cerrarMenu);
        document.addEventListener("keydown", function (event) {
            if (event.key === "Escape") {
                cerrarMenu();
                boton.focus();
            }
        });
        actualizarServicioEmpresa = function (valor) {
            if (rol !== "empresa") return;
            tipoServicio = obtenerServicioEmpresa(valor);
            tipo.textContent = tipoServicio ? tipoServicio.nombre : configuracion.etiqueta;
            if (!enlacePanelEmpresa) return;
            enlacePanelEmpresa.replaceChildren();
            if (tipoServicio && tipoServicio.ruta) {
                enlacePanelEmpresa.href = raiz + "html/" + tipoServicio.ruta;
                agregarIcono(enlacePanelEmpresa, tipoServicio.icono);
                enlacePanelEmpresa.appendChild(document.createTextNode("Panel de " + tipoServicio.nombre));
            } else {
                enlacePanelEmpresa.href = raiz + "html/empresas/perfil_empresa.html";
                agregarIcono(enlacePanelEmpresa, "fa-user");
                enlacePanelEmpresa.appendChild(document.createTextNode("Mi Perfil"));
            }
        };

        if (rol !== "artesano") {
            salir.addEventListener("click", function (event) {
                event.preventDefault();
                cerrarSesion(rol, raiz);
            });
        }
        return true;
    }

    window.TESessionMenu = {
        mount: montar,
        updateService: function (servicio) {
            var slot = document.getElementById("sessionWidgetSlot");
            if (!slot || slot.dataset.role !== "empresa") return;
            var widget = document.getElementById("sessionWidget");
            if (!widget) return;
            var usuario = obtenerSesion();
            if (!usuario || usuario.tipo !== "empresa") return;
            usuario.tipoServicio = servicio;
            try {
                var local = localStorage.getItem("te_session");
                if (local) localStorage.setItem("te_session", JSON.stringify(usuario));
                else sessionStorage.setItem("te_session", JSON.stringify(usuario));
            } catch (error) {
                console.error("No se pudo actualizar el servicio de la sesión.", error);
            }
            if (actualizarServicioEmpresa) actualizarServicioEmpresa(servicio);
        }
    };
})();
