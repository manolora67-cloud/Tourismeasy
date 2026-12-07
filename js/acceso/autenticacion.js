(function() {
    "use strict";

    const inHtml = window.location.pathname.includes("/html/");
    const siteRoot = new URL("../../", document.currentScript.src);
    const apiBase = siteRoot.href;
    const pageBase = inHtml ? "../../" : "";
    const loginPage = document.getElementById("loginPageCard");

    const modal = `
<div class="auth-overlay" id="authOverlay" role="dialog" aria-modal="true" aria-labelledby="authDialogTitle">
  <div class="auth-box" id="authBox">
    <div class="auth-header">
      <button class="auth-close" id="authClose" aria-label="Cerrar">&times;</button>
      <div class="auth-logo">
        <img src="${new URL("img/TURISMEASY.png", siteRoot).href}" alt="TourismEasy" class="auth-logo-img">
        <span class="auth-logo-text">TOURISMEASY</span>
      </div>
      <p id="authDialogTitle">Acceso para empresas y administración</p>
    </div>
    <div class="auth-tabs">
      <button class="auth-tab active" id="tabLogin" type="button">Iniciar sesión</button>
      <button class="auth-tab" id="tabRegister" type="button">Registro de empresa</button>
    </div>
    <div class="auth-body">
      <form class="auth-form active" id="formLogin" novalidate>
        <div class="field-group">
          <label for="loginType">Tipo de cuenta</label>
          <select id="loginType">
            <option value="empresa">Empresa</option>
            <option value="admin">Administración</option>
          </select>
        </div>
        <div class="field-group">
          <label for="loginEmail">Correo electrónico</label>
          <div class="field-wrap"><i class="fa-solid fa-envelope field-icon"></i><input type="email" id="loginEmail" autocomplete="username" required></div>
          <span class="field-msg" id="loginEmailMsg"></span>
        </div>
        <div class="field-group">
          <label for="loginPass">Contraseña</label>
                    <div class="field-wrap has-toggle"><i class="fa-solid fa-lock field-icon"></i><input type="password" id="loginPass" autocomplete="current-password" required><button type="button" class="toggle-pass" data-target="loginPass" aria-label="Mostrar contraseña"><i class="fa-solid fa-eye"></i></button></div>
          <span class="field-msg" id="loginPassMsg"></span>
        </div>
        <div class="forgot-link"><a href="#" id="forgotLink">¿Olvidaste tu contraseña?</a></div>
        <button type="submit" class="btn-auth" id="btnLogin"><span class="btn-text">Iniciar sesión</span><div class="btn-spinner"></div></button>
        <p class="field-msg" id="loginStatus" role="status" aria-live="polite"></p>
        <section class="approval-code-card" id="approvalCodeSection" aria-labelledby="approvalCodeTitle" hidden>
          <div class="approval-code-heading">
            <span class="approval-code-icon" aria-hidden="true"><i class="fa-solid fa-shield-halved"></i></span>
            <div>
              <span class="approval-code-eyebrow">Verificación de seguridad</span>
              <h3 id="approvalCodeTitle">Confirma este dispositivo</h3>
            </div>
          </div>
          <p class="approval-code-copy">Aprueba el intento desde el correo de tu cuenta. Luego escribe aquí el código que te enviamos.</p>
          <ol class="approval-code-steps" aria-label="Pasos para confirmar el acceso">
            <li><span>1</span>Revisa tu correo</li>
            <li><span>2</span>Ingresa el código</li>
          </ol>
          <label class="approval-code-label" for="approvalCode">Código de seis dígitos</label>
          <input class="approval-code-input" id="approvalCode" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]{6}" placeholder="000000" aria-label="Código de confirmación de seis dígitos">
          <button type="button" class="btn-auth approval-code-submit" id="btnVerifyApproval"><i class="fa-solid fa-arrow-right-to-bracket" aria-hidden="true"></i><span>Verificar e iniciar sesión</span></button>
          <p class="approval-code-footnote"><i class="fa-regular fa-clock" aria-hidden="true"></i> El código vence en 5 minutos y solo se puede usar una vez.</p>
        </section>
      </form>
      <form class="auth-form" id="formRegister" novalidate>
                <div class="register-intro">
                    <span class="register-mark" aria-hidden="true"><i class="fa-solid fa-store"></i></span>
                    <div class="register-copy">
                        <span class="register-eyebrow">Portal para empresas</span>
                        <h2>Solicita acceso a TourismEasy</h2>
                        <p>Completa los datos de tu empresa. El acceso al panel se habilita después de la revisión.</p>
                    </div>
                </div>
                <ol class="register-flow" aria-label="Etapas de la solicitud">
                    <li><span class="register-step-number">01</span><span>Envías los datos</span></li>
                    <li><span class="register-step-number">02</span><span>Revisamos la solicitud</span></li>
                    <li><span class="register-step-number">03</span><span>Accedes al panel</span></li>
                </ol>
                <div class="register-field-grid">
                <div class="field-group register-field-wide">
          <label for="eNombre">Nombre de la empresa</label>
          <input type="text" id="eNombre" autocomplete="organization" placeholder="Ej: Hotel Los Pinos" maxlength="50" required>
          <span class="field-msg" id="eNombreMsg"></span>
        </div>
        <div class="field-group">
          <label for="eNit">NIT (10 dígitos)</label>
          <input type="text" id="eNit" inputmode="numeric" pattern="[0-9]{10}" placeholder="Ej: 9001234567" maxlength="10" required>
          <span class="field-msg" id="eNitMsg"></span>
        </div>
        <div class="field-group">
          <label for="eService">Servicio</label>
          <select id="eService" required>
            <option value="">Selecciona un servicio</option>
            <option value="PLANES">Planes turísticos</option>
            <option value="HOSPEDAJE">Hospedaje</option>
            <option value="TRANSPORTE">Transporte</option>
          </select>
          <span class="field-msg" id="eServiceMsg"></span>
        </div>
        <div class="field-group">
          <label for="eUbicacion">Ciudad / municipio</label>
          <select id="eUbicacion" required><option value="">Cargando municipios…</option></select>
          <span class="field-msg" id="eUbicacionMsg"></span>
        </div>
        <div class="field-group">
          <label for="eEmail">Correo institucional</label>
          <input type="email" id="eEmail" autocomplete="email" placeholder="contacto@tuempresa.com" required>
          <span class="field-msg" id="eEmailMsg"></span>
        </div>
        <div class="field-group">
          <label for="eTel">Teléfono de contacto</label>
          <input type="tel" id="eTel" inputmode="tel" pattern="[+]?[0-9]{7,15}" placeholder="3001234567 o +573001234567" maxlength="16" required>
          <span class="field-msg" id="eTelMsg"></span>
        </div>
                <div class="field-group register-field-wide">
                  <label for="ePass">Contraseña</label>
                          <div class="field-wrap has-toggle"><i class="fa-solid fa-lock field-icon"></i><input type="password" id="ePass" autocomplete="new-password" placeholder="8 a 72: letras, números y + o - al final" minlength="8" maxlength="72" pattern="[A-Za-z]+[0-9]+[+-]" title="Entre 8 y 72 caracteres: primero letras, luego números y termina con un solo + o -." required><button type="button" class="toggle-pass" data-target="ePass" aria-label="Mostrar contraseña"><i class="fa-solid fa-eye"></i></button></div>
          <span class="field-msg" id="ePassMsg"></span>
        </div>
                <div class="field-group register-field-wide">
                  <label for="ePassConfirm">Confirmar contraseña</label>
                  <div class="field-wrap has-toggle"><i class="fa-solid fa-lock field-icon"></i><input type="password" id="ePassConfirm" autocomplete="new-password" placeholder="Repite la contraseña" minlength="8" maxlength="72" required><button type="button" class="toggle-pass" data-target="ePassConfirm" aria-label="Mostrar contraseña"><i class="fa-solid fa-eye"></i></button></div>
                  <span class="field-msg" id="ePassConfirmMsg"></span>
                </div>
                </div>
        <label class="check-row"><input type="checkbox" id="eTerms" required> Acepto los términos y la política de privacidad.</label>
        <span class="field-msg" id="eTermsMsg"></span>
        <button type="submit" class="btn-auth" id="btnRegEmpresa"><span class="btn-text">Enviar solicitud</span><div class="btn-spinner"></div></button>
        <p class="field-msg" id="registerStatus" role="status"></p>
      </form>
    </div>
  </div>
</div>`;

    if (loginPage) {
        document.body.insertAdjacentHTML("beforeend", modal);
        const overlay = document.getElementById("authOverlay");
        const box = document.getElementById("authBox");
        loginPage.appendChild(box);
        overlay.remove();
        bindAuthForms();
    }

    function bindAuthForms() {
        const loginForm = document.getElementById("formLogin");
        const registerForm = document.getElementById("formRegister");
        const tabLogin = document.getElementById("tabLogin");
        const tabRegister = document.getElementById("tabRegister");
        const loginStatus = document.getElementById("loginStatus");
        const registerStatus = document.getElementById("registerStatus");
        const registrationFieldMap = {
            nit: "eNit",
            nombre: "eNombre",
            tipo_servicio: "eService",
            id_ciudad: "eUbicacion",
            email_inst: "eEmail",
            email_login: "eEmail",
            contacto: "eTel",
            password: "ePass",
            password_confirmation: "ePassConfirm",
            terms_accepted: "eTerms"
        };
        const approvalCodeSection = document.getElementById("approvalCodeSection");
        const approvalCodeInput = document.getElementById("approvalCode");
        const verifyApprovalButton = document.getElementById("btnVerifyApproval");
        const approvalStorageKey = "te_login_approval";
        let pendingApproval = sessionStorage.getItem(approvalStorageKey) || "";
        const sessionExpiredByDevice = new URLSearchParams(window.location.search).get("sesion_expirada") === "1";
        const forgotLink = document.getElementById("forgotLink");
        const loginEmail = document.getElementById("loginEmail");
        const loginEmailMsg = document.getElementById("loginEmailMsg");
        let recoveryRequestPending = false;

        function clearRegistrationFieldError(inputId) {
            const input = document.getElementById(inputId);
            const message = document.getElementById(inputId + "Msg");
            if (!input || !message) return;
            message.textContent = "";
            message.classList.remove("error");
            input.classList.remove("invalid");
            input.removeAttribute("aria-invalid");
            input.removeAttribute("aria-describedby");
        }

        function showRegistrationFieldError(inputId, text) {
            const input = document.getElementById(inputId);
            const message = document.getElementById(inputId + "Msg");
            if (!input || !message) return;
            message.textContent = text;
            message.classList.add("error");
            message.setAttribute("role", "alert");
            input.classList.add("invalid");
            input.setAttribute("aria-invalid", "true");
            input.setAttribute("aria-describedby", message.id);
        }

        function validateRegistrationFields() {
            let valid = true;
            const errors = {
                eNombre: "",
                eNit: "",
                eService: "",
                eUbicacion: "",
                eEmail: "",
                eTel: "",
                ePass: "",
                ePassConfirm: "",
                eTerms: ""
            };
            const nombre = document.getElementById("eNombre").value.trim();
            const nit = document.getElementById("eNit").value.trim();
            const service = document.getElementById("eService").value;
            const city = document.getElementById("eUbicacion").value;
            const email = document.getElementById("eEmail").value.trim();
            const phone = document.getElementById("eTel").value.trim();
            const password = document.getElementById("ePass").value;
            const passwordConfirmation = document.getElementById("ePassConfirm").value;

            if (!nombre) errors.eNombre = "Escribe el nombre de la empresa.";
            else if (Array.from(nombre).length < 2 || Array.from(nombre).length > 50) {
                errors.eNombre = "El nombre debe tener entre 2 y 50 caracteres.";
            }
            if (!nit) errors.eNit = "Escribe el NIT.";
            else if (!/^[0-9]{10}$/.test(nit)) errors.eNit = "El NIT debe tener exactamente 10 dígitos.";
            if (!service) errors.eService = "Selecciona un servicio.";
            if (!city) errors.eUbicacion = "Selecciona una ciudad o municipio.";
            if (!email) errors.eEmail = "Escribe el correo institucional.";
            else if (
                email.length > 254
                || !/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(email)
            ) {
                errors.eEmail = "Escribe un correo electrónico válido.";
            }
            if (!phone) errors.eTel = "Escribe el teléfono de contacto.";
            else if (!/^\+?[0-9]{7,15}$/.test(phone)) {
                errors.eTel = "Usa de 7 a 15 dígitos; puedes anteponer +.";
            }
            if (!password) errors.ePass = "Escribe una contraseña.";
            else if (
                password.length < 8
                || password.length > 72
                || !/^[A-Za-z]+[0-9]+[+-]$/.test(password)
            ) {
                errors.ePass = "Usa de 8 a 72 caracteres: primero letras, luego números y termina con + o -.";
            }
            if (!passwordConfirmation) errors.ePassConfirm = "Confirma la contraseña.";
            else if (password !== passwordConfirmation) {
                errors.ePassConfirm = "Las contraseñas no coinciden.";
            }
            if (!document.getElementById("eTerms").checked) {
                errors.eTerms = "Debes aceptar los términos y la política de privacidad.";
            }

            Object.keys(errors).forEach((inputId) => {
                clearRegistrationFieldError(inputId);
                if (!errors[inputId]) return;
                showRegistrationFieldError(inputId, errors[inputId]);
                valid = false;
            });
            return valid;
        }

        Array.from(new Set(Object.values(registrationFieldMap))).forEach((inputId) => {
            const input = document.getElementById(inputId);
            if (!input) return;
            input.addEventListener(input.type === "checkbox" || input.tagName === "SELECT" ? "change" : "input", () => {
                clearRegistrationFieldError(inputId);
                if (inputId === "ePass") clearRegistrationFieldError("ePassConfirm");
            });
        });

        if (sessionExpiredByDevice) {
            window.TourismSession.clear();
            sessionStorage.removeItem(approvalStorageKey);
            pendingApproval = "";
            loginStatus.textContent = "La sesión de este equipo se cerró porque se autorizó el acceso desde otro dispositivo. Puedes volver a iniciar sesión aquí.";
            loginStatus.classList.add("info");
            window.history.replaceState({}, "", window.location.pathname);
        }

        forgotLink.addEventListener("click", async function (event) {
            event.preventDefault();
            const email = loginEmail.value.trim();
            loginStatus.textContent = "";
            loginStatus.classList.remove("error", "ok");
            loginEmailMsg.textContent = "";
            loginEmailMsg.classList.remove("error", "ok");
            if (!email) {
                loginEmailMsg.textContent = "Escribe tu correo para enviarte el enlace de recuperación.";
                loginEmailMsg.classList.add("error");
                loginEmail.focus();
                return;
            }
            if (!loginEmail.checkValidity()) {
                loginEmailMsg.textContent = "Revisa que el correo tenga un formato válido.";
                loginEmailMsg.classList.add("error");
                return;
            }
            if (recoveryRequestPending) return;

            recoveryRequestPending = true;
            forgotLink.setAttribute("aria-disabled", "true");
            try {
                const response = await fetch(apiBase + "recuperacion/solicitar_recuperacion.php", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ email: email })
                });
                const result = await response.json();
                if (!response.ok || !result.success) {
                    throw new Error(result.message || "No se pudo solicitar la recuperación.");
                }
                await window.TEUI.alert({
                    title: "Revisa tu correo",
                    message: "Si ese correo está registrado, recibirás allí el enlace para recuperar tu contraseña.",
                    confirmText: "Entendido",
                    tone: "success"
                });
            } catch (error) {
                loginStatus.textContent = error instanceof TypeError || error instanceof SyntaxError
                    ? "No se pudo conectar con el servidor. Intenta de nuevo más tarde."
                    : (error.message || "No se pudo solicitar la recuperación.");
                loginStatus.classList.add("error");
            } finally {
                recoveryRequestPending = false;
                forgotLink.removeAttribute("aria-disabled");
            }
        });
        loginEmail.addEventListener("input", function () {
            loginEmailMsg.textContent = "";
            loginEmailMsg.classList.remove("error", "ok");
        });

        document.querySelectorAll(".toggle-pass[data-target]").forEach((button) => {
            button.addEventListener("click", () => {
                const input = document.getElementById(button.dataset.target);
                const icon = button.querySelector("i");
                const visible = input.type === "password";
                input.type = visible ? "text" : "password";
                icon.classList.toggle("fa-eye", !visible);
                icon.classList.toggle("fa-eye-slash", visible);
                button.setAttribute("aria-label", visible ? "Ocultar contraseña" : "Mostrar contraseña");
            });
        });

        function switchTab(register) {
            tabLogin.classList.toggle("active", !register);
            tabRegister.classList.toggle("active", register);
            loginForm.classList.toggle("active", !register);
            registerForm.classList.toggle("active", register);
            document.getElementById("authDialogTitle").textContent = register ?
                "Solicitud de acceso empresarial" :
                "Acceso para empresas y administración";
            if (loginPage) loginPage.classList.toggle("register-open", register);
            loginStatus.textContent = "";
            registerStatus.textContent = "";
        }

        tabLogin.addEventListener("click", () => switchTab(false));
        tabRegister.addEventListener("click", () => switchTab(true));

        fetch(apiBase + "datos_referencia.php?tipo=ciudades")
            .then((response) => {
                if (!response.ok) throw new Error("No se pudieron cargar los municipios.");
                return response.json();
            })
            .then((result) => {
                if (!result.ok || !result.data || !Array.isArray(result.data.ciudades)) {
                    throw new Error(result.error || "Respuesta de municipios inválida.");
                }
                const citySelect = document.getElementById("eUbicacion");
                citySelect.innerHTML = '<option value="">Selecciona una ciudad</option>';
                result.data.ciudades.forEach((city) => {
                    const option = document.createElement("option");
                    option.value = city.id;
                    option.textContent = city.nombre;
                    citySelect.appendChild(option);
                });
            })
            .catch((error) => {
                const citySelect = document.getElementById("eUbicacion");
                citySelect.innerHTML = '<option value="">No se pudieron cargar los municipios</option>';
                document.getElementById("eUbicacionMsg").textContent = error.message;
                document.getElementById("eUbicacionMsg").classList.add("error");
            });

        async function iniciarSesion(solicitudAprobacion, codigoAprobacion) {
            loginStatus.textContent = "";
            loginStatus.classList.remove("error", "ok");
            if (!loginForm.reportValidity()) return;
            if (!solicitudAprobacion && window.TeCaptcha && !window.TeCaptcha.isVerified()) {
                loginStatus.textContent = "Completa la verificación de seguridad.";
                loginStatus.classList.add("error");
                return;
            }

            const button = document.getElementById("btnLogin");
            button.disabled = true;
            verifyApprovalButton.disabled = true;
            button.classList.add("loading");
            try {
                const response = await fetch(apiBase + "login/login.php", {
                    method: "POST",
                    credentials: "include",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        email: document.getElementById("loginEmail").value.trim(),
                        password: document.getElementById("loginPass").value,
                        tipo: document.getElementById("loginType").value,
                        solicitud_aprobacion: solicitudAprobacion || "",
                        codigo_aprobacion: codigoAprobacion || "",
                        captcha_token: !solicitudAprobacion && window.TeCaptcha ? window.TeCaptcha.getToken() : ""
                    })
                });
                const result = await response.json();
                if (response.status === 409 && result.code === "APROBACION_REQUERIDA") {
                    pendingApproval = result.solicitud;
                    sessionStorage.setItem(approvalStorageKey, pendingApproval);
                    approvalCodeSection.hidden = false;
                    loginStatus.textContent = result.error;
                    loginStatus.classList.add("ok");
                    approvalCodeInput.focus();
                    return;
                }
                if (!response.ok || !result.ok) throw new Error(result.error || "No se pudo iniciar sesión.");
                sessionStorage.removeItem(approvalStorageKey);
                const session = window.TourismSession.save(result.session);
                if (!session) throw new Error("La respuesta de sesión no es válida.");
                window._loginSuccess = true;
                window.location.href = route(panelForSession(session));
            } catch (error) {
                loginStatus.textContent = error instanceof TypeError || error instanceof SyntaxError
                    ? "No se pudo comunicar con el servidor. Intenta de nuevo más tarde."
                    : (error.message || "No se pudo iniciar sesión.");
                loginStatus.classList.add("error");
                if (!solicitudAprobacion && window.TeCaptcha) window.TeCaptcha.invalidateOnFailedLogin();
            } finally {
                button.disabled = false;
                verifyApprovalButton.disabled = false;
                button.classList.remove("loading");
            }
        }

        loginForm.addEventListener("submit", (event) => {
            event.preventDefault();
            iniciarSesion("", "");
        });
        verifyApprovalButton.addEventListener("click", () => {
            const codigo = approvalCodeInput.value.trim();
            if (!pendingApproval || !/^[0-9]{6}$/.test(codigo)) {
                loginStatus.textContent = "Escribe el código de 6 dígitos enviado al correo de la cuenta.";
                loginStatus.classList.add("error");
                return;
            }
            iniciarSesion(pendingApproval, codigo);
        });
        approvalCodeInput.addEventListener("input", () => {
            approvalCodeInput.value = approvalCodeInput.value.replace(/\D/g, "").slice(0, 6);
        });
        if (pendingApproval) {
            approvalCodeSection.hidden = false;
        }

        registerForm.addEventListener("submit", async(event) => {
            event.preventDefault();
            registerStatus.textContent = "";
            registerStatus.classList.remove("error", "ok");
            if (!validateRegistrationFields()) return;
            const password = document.getElementById("ePass").value;
            const passwordConfirmation = document.getElementById("ePassConfirm").value;
            const button = document.getElementById("btnRegEmpresa");
            button.disabled = true;
            button.classList.add("loading");
            try {
                const email = document.getElementById("eEmail").value.trim();
                const response = await fetch(apiBase + "login/registro_empresa.php", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        nit: document.getElementById("eNit").value.trim(),
                        nombre: document.getElementById("eNombre").value.trim(),
                        email_inst: email,
                        contacto: document.getElementById("eTel").value.trim(),
                        id_ciudad: document.getElementById("eUbicacion").value,
                        tipo_servicio: document.getElementById("eService").value,
                        email_login: email,
                        password: password,
                        password_confirmation: passwordConfirmation,
                        terms_accepted: document.getElementById("eTerms").checked
                    })
                });
                const result = await response.json();
                if (!response.ok || !result.ok) {
                    const inputId = registrationFieldMap[result.field];
                    if (inputId) {
                        showRegistrationFieldError(inputId, result.error || "Revisa este campo.");
                        return;
                    }
                    throw new Error(result.error || "No se pudo enviar la solicitud.");
                }
                registerForm.reset();
                registerStatus.textContent = "¡Solicitud enviada con éxito! Revisaremos tus datos y te notificaremos el resultado en el correo registrado en un plazo estimado de 24 horas. Revisa también la carpeta de correo no deseado.";
                registerStatus.classList.add("ok");
            } catch (error) {
                registerStatus.textContent = error.message;
                registerStatus.classList.add("error");
            } finally {
                button.disabled = false;
                button.classList.remove("loading");
            }
        });

        document.querySelectorAll(".auth-close").forEach((button) => {
            button.addEventListener("click", () => window.TourismAuth.close());
        });
    }

    function clearSession() {
        window.TourismSession.clear();
    }

    function getSession() {
        const session = window.TourismSession.get();
        return session && ["admin", "empresa"].includes(session.tipo) ? session : null;
    }

    function route(file) {
        return pageBase + file;
    }

    function panelForSession(user) {
        if (user.tipo === "admin") return "html/administracion/panel_administrador.html";
        return {
            transporte: "html/empresas/panel_transporte.html",
            hospedaje: "html/empresas/panel_hospedaje.html",
            planes: "html/empresas/panel_planes.html"
        }[String(user.tipoServicio || "").toLowerCase()] || "html/empresas/panel_transporte.html";
    }

    function guardCompanyPage() {
        const user = getSession();
        if (!user || user.tipo !== "empresa") return true;

        const allowedPages = [
            "panel_transporte.html",
            "panel_hospedaje.html",
            "panel_planes.html",
            "perfil_empresa.html",
            "configuracion_empresa.html"
        ];
        const filename = window.location.pathname.split("/").pop();
        if (allowedPages.includes(filename)) return true;

        window.location.replace(route(panelForSession(user)));
        return false;
    }

    function applySession() {
        const user = getSession();
        document.querySelectorAll(".btn-acceder").forEach((button) => {
            button.style.display = user ? "none" : "";
        });
        document.querySelectorAll(".session-widget").forEach((widget) => widget.remove());
        if (!user) return;

        const panel = panelForSession(user);
        const menu = user.tipo === "admin" ?
            `<a class="session-menu-item" href="${pageBase}index.html"><i class="fa-solid fa-house" aria-hidden="true"></i> Ir al sitio</a><a class="session-menu-item session-menu-highlight" href="${route(panel)}"><i class="fa-solid fa-shield-halved" aria-hidden="true"></i> Panel Admin</a><a class="session-menu-item" href="${route("html/administracion/perfil_administrador.html")}"><i class="fa-solid fa-user" aria-hidden="true"></i> Mi Perfil</a><a class="session-menu-item" href="${route("html/administracion/configuracion_administrador.html")}"><i class="fa-solid fa-gear" aria-hidden="true"></i> Configuración</a><a class="session-menu-item" href="${route("html/administracion/plataforma_administrador.html")}"><i class="fa-solid fa-diagram-project" aria-hidden="true"></i> Plataforma</a><a class="session-menu-item" href="${route("html/administracion/festividades_administrador.html")}"><i class="fa-solid fa-calendar-days" aria-hidden="true"></i> Festividades</a><a class="session-menu-item" href="${route("html/administracion/catalogos_administrador.html")}"><i class="fa-solid fa-list-check" aria-hidden="true"></i> Catálogos</a>` :
            `<a class="session-menu-item session-menu-highlight" href="${route(panel)}">Mi Panel</a><a class="session-menu-item" href="${route("html/empresas/perfil_empresa.html")}">Mi Perfil</a><a class="session-menu-item" href="${route("html/empresas/configuracion_empresa.html")}">Configuración</a>`;
        const widget = document.createElement("div");
        widget.className = "session-widget";
        widget.innerHTML = `<button class="session-trigger"><span class="session-avatar"></span><span class="session-info"><span class="session-name"></span><span class="session-tipo"></span></span><i class="fa-solid fa-chevron-down session-chevron"></i></button><div class="session-dropdown">${menu}<a class="session-menu-item session-menu-danger logout-btn" href="#"><i class="fa-solid fa-right-from-bracket" aria-hidden="true"></i> Cerrar sesión</a></div>`;
        const name = String(user.nombre || (user.tipo === "admin" ? "Administrador" : "Empresa"));
        widget.querySelector(".session-avatar").textContent = name.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase();
        widget.querySelector(".session-name").textContent = name;
        widget.querySelector(".session-tipo").textContent = user.tipo === "admin" ? "Administrador" : "Empresa";
        const profileUrl = user.tipo === "admin"
            ? apiBase + "login/get_perfil_admin.php"
            : apiBase + "soli_empresas/get_perfil_empresa.php";
        fetch(profileUrl, { credentials: "include", cache: "no-store" })
            .then((response) => {
                if (!response.ok) throw new Error("No se pudo cargar el nombre de la cuenta.");
                return response.json();
            })
            .then((data) => {
                const profile = user.tipo === "admin"
                    ? data.admin
                    : data.empresa;
                if (!data.ok || !profile) throw new Error(data.error || "No se recibieron los datos de la cuenta.");
                const fullName = user.tipo === "admin"
                    ? [profile.nombre, profile.apellido].filter(Boolean).join(" ").trim()
                    : String(profile.nombre || "").trim();
                if (!fullName) return;
                widget.querySelector(".session-name").textContent = fullName;
                widget.querySelector(".session-avatar").textContent = fullName
                    .split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase();
            })
            .catch((error) => console.warn("[TourismEasy] No se pudo mostrar el nombre de la cuenta.", error));
        const darkMode = document.getElementById("dark-mode-toggle");
        if (darkMode && darkMode.parentElement) darkMode.parentElement.insertBefore(widget, darkMode);
        else {
            const navContainer = document.querySelector(".nav-container");
            if (navContainer) navContainer.appendChild(widget);
        }
        widget.querySelector(".session-trigger").addEventListener("click", () => {
            widget.querySelector(".session-dropdown").classList.toggle("open");
        });
        widget.querySelector(".logout-btn").addEventListener("click", async(event) => {
            event.preventDefault();
            await window.TEUI.logoutAdmin(apiBase + "login/logout_admin.php", pageBase + "index.html");
        });
    }

    window.TourismAuth = {
        open: function(tab) {
            if (!loginPage) {
                window.location.href = route("html/acceso/inicio_sesion.html");
                return;
            }
            if (tab === "register") document.getElementById("tabRegister").click();
        },
        close: function() {
            window._loginSuccess = true;
            window.location.href = pageBase + "index.html";
        }
    };

    const session = getSession();
    const filename = window.location.pathname.split("/").pop();
    if (session && filename === "inicio_sesion.html") {
        window.location.href = route(panelForSession(session));
    } else if (guardCompanyPage()) {
        applySession();
    }

    window.addEventListener("pageshow", (event) => {
        if (event.persisted && guardCompanyPage()) applySession();
    });

    window.addEventListener("te-session-expired", applySession);
})();