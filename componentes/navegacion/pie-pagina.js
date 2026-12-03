(function() {
    const mount = document.getElementById("site-footer");
    if (!mount) return;

    const helpGuideHref = (fileName) =>
        new URL(`../../docs/centro-ayuda/${fileName}`, document.currentScript.src).href;

    mount.innerHTML = `
    <footer class="footer">
      <div class="footer-container">
        <div class="footer-grid">
          <div class="footer-col">
            <h4>Plataforma</h4>
            <ul>
              <li><a href="#" data-modal="sobre-nosotros">Sobre Nosotros</a></li>
              <li><a href="#" data-modal="como-funciona">Cómo Funciona</a></li>
              <li><a href="#" data-modal="aliados">Únete como Aliado</a></li>
              <li><a href="#" data-modal="prensa">Prensa</a></li>
            </ul>
          </div>
          <div class="footer-col">
            <h4>Soporte</h4>
            <ul>
              <li><a href="#" data-modal="contacto">Contacto</a></li>
              <li><a href="#" data-modal="faq">Preguntas Frecuentes</a></li>
              <li><a href="#" data-modal="ayuda">Centro de Ayuda</a></li>
              <li><a href="#" data-modal="reportar-problema">Reportar un problema</a></li>
            </ul>
          </div>
          <div class="footer-col">
            <h4>Legal</h4>
            <ul>
              <li><a href="#" data-modal="privacidad">Política de Privacidad</a></li>
              <li><a href="#" data-modal="terminos">Términos de Servicio</a></li>
              <li><a href="#" data-modal="accesibilidad">Declaración de Accesibilidad</a></li>
              <li><a href="#" data-modal="preferencias-cookies">Preferencias de cookies</a></li>
            </ul>
          </div>
          <div class="footer-col">
            <h4>Síguenos</h4>
            <div class="social-icons">
              <a href="https://www.facebook.com/share/1RiJvhh1Gp/" class="social-icon" aria-label="Visitar TourismEasy en Facebook"><i class="fab fa-facebook-f" aria-hidden="true"></i></a>
              <a href="https://www.instagram.com/d4iv_id?igsh=cGhhOWZmOTN6Y2Rn" class="social-icon" aria-label="Visitar TourismEasy en Instagram"><i class="fab fa-instagram" aria-hidden="true"></i></a>
              <a href="https://www.tiktok.com/@d4ividd?_r=1&_t=ZS-95d2BgEYsez" class="social-icon" aria-label="Visitar TourismEasy en TikTok"><i class="fab fa-tiktok" aria-hidden="true"></i></a>
              <a href="https://wa.me/573174613395" class="social-icon" aria-label="Contactar a TourismEasy por WhatsApp"><i class="fab fa-whatsapp" aria-hidden="true"></i></a>
            </div>
            <p class="footer-social-note">Descubre destinos y experiencias para tu próxima visita a Santander.</p>
          </div>
        </div>
        <div class="footer-bottom">
          <p>&copy; 2026 Javier Sanchez, Sergio Vasquez y David Ramirez. Código y logo originales.</p>
          <p class="footer-authors">Autores: Javier Sanchez, Sergio Vasquez y David Ramirez.</p>
        </div>
      </div>
    </footer>

    <div class="footer-action-toast" id="footerActionStatus" role="status" aria-live="polite" hidden></div>

    <div class="modal-overlay" id="modalOverlay" aria-hidden="true" inert>
      <section class="modal-box" id="modalBox" role="dialog" aria-modal="true" aria-labelledby="modalTitle" tabindex="-1">
        <button class="modal-close" id="modalClose" type="button" aria-label="Cerrar ventana">&times;</button>
        <h2 id="modalTitle"></h2>
        <div id="modalContent"></div>
      </section>
    </div>
  `;

    const helpGuideStyles = document.createElement("style");
    helpGuideStyles.textContent = `
      #modalBox.modal-box--help-guides {
        max-width: 700px;
      }
      #modalBox.modal-box--help-guides #modalContent details {
        padding: 1rem 1.15rem;
      }
      #modalBox.modal-box--help-guides #modalContent details[open] {
        border-color: var(--primary-light, #a855f7);
        background: rgba(124, 58, 237, 0.035);
      }
      #modalBox.modal-box--help-guides #modalContent summary {
        line-height: 1.45;
      }
      #modalBox.modal-box--help-guides #modalContent h3 {
        margin: 0.9rem 0 0.35rem;
        font-size: 0.92rem;
      }
      #modalBox.modal-box--help-guides #modalContent details p {
        margin: 0.55rem 0;
        line-height: 1.55;
      }
      #modalBox.modal-box--help-guides #modalContent ol,
      #modalBox.modal-box--help-guides #modalContent ul {
        margin: 0.65rem 0 0.85rem;
        padding-inline-start: 1.6rem;
        list-style-position: outside;
      }
      #modalBox.modal-box--help-guides #modalContent ol {
        list-style-type: decimal;
      }
      #modalBox.modal-box--help-guides #modalContent ul {
        list-style-type: disc;
      }
      #modalBox.modal-box--help-guides #modalContent li {
        margin: 0 0 0.45rem;
        padding-inline-start: 0.15rem;
        line-height: 1.55;
      }
      #modalBox.modal-box--help-guides #modalContent li:last-child {
        margin-bottom: 0;
      }
      #modalContent .footer-help-download {
        display: inline-flex;
        align-items: center;
        margin-top: 0.8rem;
        padding: 0.55rem 0.8rem;
        border: 1px solid var(--primary, #7c3aed);
        border-radius: 8px;
        color: var(--primary-dark, #5b21b6);
        font-weight: 600;
        text-decoration: none;
      }
      #modalBox.modal-box--help-guides #modalContent .footer-help-download {
        min-height: 44px;
      }
      #modalContent .footer-help-download:hover {
        background: rgba(124, 58, 237, 0.08);
        text-decoration: underline;
      }
      #modalContent .footer-help-download:focus-visible {
        outline: 3px solid var(--primary-light, #a855f7);
        outline-offset: 3px;
      }
    `;
    document.head.appendChild(helpGuideStyles);

    // ---- Contenido de cada modal del footer ----
    const modalData = {
        "sobre-nosotros": {
            title: "Sobre Nosotros",
            content: `<p>Tourismeasy es una plataforma digital nacida en Bucaramanga, Santander, con el propósito de conectar a las empresas del sector turístico con viajeros que buscan vivir experiencias únicas en el departamento.</p>
        <p>No somos una agencia de viajes. Somos el puente tecnológico entre los operadores, agencias, hoteles y transportadoras de Santander, y las personas que quieren conocerlo.</p>
        <p>Creemos que Santander, con toda su riqueza natural y cultural, tiene todo para posicionarse como uno de los grandes destinos turísticos de Colombia.</p>`,
        },
        "como-funciona": {
            title: "Cómo Funciona",
            content: `<p>Tourismeasy funciona como una plataforma de conexión entre empresas turísticas de Santander y viajeros interesados en sus servicios.</p>
        <h3>Para las empresas aliadas</h3>
        <ul>
          <li>Registras tu empresa y tus servicios</li>
          <li>Apareces en nuestra plataforma ante miles de viajeros</li>
          <li>Recibes contactos directos por WhatsApp de viajeros interesados</li>
          <li>Gestionas tu perfil y disponibilidad desde tu panel</li>
        </ul>
        <h3>Para los viajeros</h3>
        <ul>
          <li>Buscan destinos y servicios turísticos en Santander</li>
          <li>Filtran por el tipo de servicio que necesitan</li>
          <li>Se conectan con empresas verificadas</li>
          <li>Coordinan directamente por WhatsApp con confianza y seguridad</li>
        </ul>`,
        },
        aliados: {
            title: "Únete como Aliado",
            content: `<p>¿Tienes una empresa turística en Santander? ¡TourismEasy es tu plataforma!</p>
        <h3>¿Quiénes pueden unirse?</h3>
        <ul>
          <li>🏨 Hoteles y hospedajes</li>
          <li>✈️ Agencias de viaje</li>
          <li>🎒 Operadores turísticos</li>
        </ul>
        <h3>Beneficios de ser aliado</h3>
        <ul>
          <li>👀 Visibilidad ante un mercado en crecimiento</li>
          <li>✅ Verificación y sello TourismEasy</li>
          <li>📊 Panel de gestión de tu perfil y clientes</li>
        </ul>
        <p>Escríbenos a <strong>tourismeasyadso@gmail.com</strong> o llámanos al <strong>+57 317 461 3395</strong></p>`,
        },
        prensa: {
            title: "Prensa",
            content: `<p>Tourismeasy está posicionándose como el referente del turismo en Santander, conectando el sector empresarial con miles de viajeros interesados en el departamento.</p>
        <h3>Contacto de prensa</h3>
        <p>Para entrevistas, notas de prensa o información sobre nuestra plataforma:</p>
        <p><strong>tourismeasyadso@gmail.com</strong><br>+57 317 461 3395</p>`,
        },
        contacto: {
            title: "Contacto",
            content: `<p>Estamos aquí para ayudarte. Puedes contactarnos por cualquiera de estos medios:</p>
        <ul>
          <li>📧 <strong>Email:</strong> tourismeasyadso@gmail.com</li>
          <li>📞 <strong>Teléfono:</strong> +57 317 461 3395</li>
          <li>💬 <strong>WhatsApp:</strong> <a href="https://wa.me/573174613395" target="_blank" rel="noopener noreferrer">+57 317 461 3395</a></li>
          <li>📍 <strong>Ubicación:</strong> Bucaramanga, Santander, Colombia</li>
        </ul>
        <p>Horario de atención: Lunes a Viernes 8:00am – 8:00pm</p>`,
        },
        "reportar-problema": {
            title: "Reportar un problema",
            content: `<p>Cuéntanos qué ocurrió, en qué página y qué pasos seguiste. Puedes comunicarte por cualquiera de estos medios:</p>
        <ul class="footer-contact-options">
          <li><a href="tel:+573174613395">Llamar al +57 317 461 3395</a></li>
          <li><a href="https://wa.me/573174613395?text=Hola%2C%20quiero%20reportar%20un%20problema%20en%20TourismEasy." target="_blank" rel="noopener noreferrer">Escribir por WhatsApp</a></li>
          <li><a href="mailto:tourismeasyadso@gmail.com?subject=Reportar%20un%20problema%20en%20TourismEasy&body=Describe%20el%20problema%2C%20la%20p%C3%A1gina%20y%20los%20pasos%20para%20reproducirlo.">Enviar un correo</a></li>
        </ul>`,
        },
        "preferencias-cookies": {
            title: "Preferencias de cookies",
            content: `<p>Las cookies esenciales siempre están activas. Las preferencias de análisis y marketing se guardan, pero actualmente no hay servicios externos conectados a esas categorías.</p>
        <form class="footer-cookie-preferences" id="footerCookiePreferences">
          <label class="footer-cookie-option">
            <span><strong>Esenciales</strong><small>Mantienen la sesión y ayudan a proteger el sitio.</small></span>
            <input type="checkbox" checked disabled aria-label="Cookies esenciales siempre activas">
          </label>
          <label class="footer-cookie-option">
            <span><strong>Análisis</strong><small>Ayudan a entender el uso del sitio y detectar mejoras.</small></span>
            <input type="checkbox" name="analytics">
          </label>
          <label class="footer-cookie-option">
            <span><strong>Marketing</strong><small>Permiten personalizar publicidad y contenido promocional.</small></span>
            <input type="checkbox" name="marketing">
          </label>
          <button class="footer-cookie-save" type="submit">Guardar preferencias</button>
          <p class="footer-cookie-status" id="footerCookieStatus" role="status" aria-live="polite"></p>
        </form>`,
        },
        faq: {
            title: "Preguntas Frecuentes",
            content: `<details><summary>¿Tourismeasy es una agencia de viajes?</summary><p>No. Somos una plataforma que conecta empresas turísticas de Santander con viajeros interesados en el departamento. No vendemos paquetes directamente.</p></details>
        <details><summary>¿Solo trabajamos en Santander?</summary><p>Sí, por ahora nos enfocamos en Santander. Queremos ser el mejor directorio de turismo del departamento antes de expandirnos.</p></details>
        <details><summary>¿Qué tipo de empresas pueden unirse?</summary><p>Agencias de viaje, hoteles, operadores turísticos y transportadoras de Santander.</p></details>
        <details><summary>¿Cómo sé que una empresa es confiable?</summary><p>Todas las empresas aliadas pasan por un proceso de verificación y reciben nuestro sello TourismEasy.</p></details>`,
        },
        ayuda: {
            title: "Centro de Ayuda",
            content: `<p>Estas guías son borradores basados en ejemplos. No contienen requisitos, políticas ni cobros oficiales; confirma la información vigente con el equipo TourismEasy antes de actuar.</p>
        <details>
          <summary>Guía para empresas aliadas</summary>
          <p>Una empresa aliada presenta sus servicios turísticos para que los viajeros puedan conocerlos y contactarla.</p>
          <h3>Prepara tu perfil</h3>
          <ol>
            <li>Elige la categoría que mejor describe tu servicio.</li>
            <li>Prepara el nombre de tu empresa, municipio, descripción y datos de contacto.</li>
            <li>Añade información clara sobre tus servicios y fotografías propias.</li>
            <li>Revisa que los datos estén correctos antes de publicarlos.</li>
          </ol>
          <p>Los pasos y datos solicitados aquí son de demostración; pueden cambiar.</p>
          <a class="footer-help-download" href="${helpGuideHref("guia-empresas-aliadas.pdf")}" download="guia-empresas-aliadas.pdf" aria-label="Descargar guía para empresas aliadas en PDF, borrador">Descargar guía en PDF</a>
        </details>
        <details>
          <summary>Pasos para registrar tu empresa</summary>
          <p>Usa esta lista como orientación inicial; el proceso oficial debe confirmarse con el equipo.</p>
          <h3>Pasos de preparación</h3>
          <ol>
            <li>Selecciona el tipo de servicio que ofreces.</li>
            <li>Completa el formulario con los datos de tu empresa y una forma de contacto.</li>
            <li>Describe tus servicios con información útil para los viajeros.</li>
            <li>Envía el formulario y consulta con el equipo si tienes dudas sobre la publicación.</li>
          </ol>
          <p>Este proceso es un ejemplo y no confirma cómo funciona actualmente el registro.</p>
          <a class="footer-help-download" href="${helpGuideHref("pasos-registro-empresa.pdf")}" download="pasos-registro-empresa.pdf" aria-label="Descargar pasos para registrar tu empresa en PDF, borrador">Descargar guía en PDF</a>
        </details>
        <details>
          <summary>Guía de verificación de aliados</summary>
          <p>Esta lista orientativa ayuda a revisar que la información de un perfil esté clara antes de compartirla.</p>
          <h3>Lista de revisión</h3>
          <ul>
            <li>Que el nombre y los datos de contacto estén completos.</li>
            <li>Que la descripción explique claramente el servicio ofrecido.</li>
            <li>Que las fotografías correspondan al servicio o al negocio.</li>
            <li>Que la información de ubicación y accesibilidad sea clara y esté actualizada.</li>
          </ul>
          <p>Es un borrador, no una certificación ni una política oficial de verificación.</p>
          <a class="footer-help-download" href="${helpGuideHref("guia-verificacion-aliados.pdf")}" download="guia-verificacion-aliados.pdf" aria-label="Descargar guía de verificación de aliados en PDF, borrador">Descargar guía en PDF</a>
        </details>
        <details>
          <summary>Aporte por venta (comisión)</summary>
          <h3>Estado actual</h3>
          <p>La propuesta mencionada es un aporte por venta atribuida a la plataforma, no una suscripción mensual. Por ahora, no hay cobros activos.</p>
          <h3>Condiciones pendientes</h3>
          <ul>
            <li>El porcentaje o valor y cómo se calcularía.</li>
            <li>Cómo se confirmarían las ventas atribuibles a TourismEasy.</li>
            <li>Cuándo y cómo se realizaría un eventual pago.</li>
          </ul>
          <p>Las condiciones todavía no están definidas; este borrador no establece una tarifa ni una obligación de pago.</p>
          <a class="footer-help-download" href="${helpGuideHref("aporte-por-venta-comision.pdf")}" download="aporte-por-venta-comision.pdf" aria-label="Descargar borrador sobre aporte por venta y comisión en PDF">Descargar guía en PDF</a>
        </details>
        <p>¿No encuentras lo que buscas? <a href="#" data-modal="contacto">Contáctanos.</a></p>`,
        },
        privacidad: {
            title: "Política de Privacidad",
            content: `<p><strong>Última actualización:</strong> Enero 2026</p>
        <h3>1. Información que recopilamos</h3>
        <p>Recopilamos datos que nos proporcionas directamente, como nombre, correo electrónico, información de tu empresa y datos de uso de la plataforma.</p>
        <h3>2. Uso de la información</h3>
        <p>Usamos tu información para conectarte con empresas aliadas, mejorar nuestra plataforma y enviarte comunicaciones relevantes sobre turismo en Santander.</p>
        <h3>3. Compartir información</h3>
        <p>No vendemos tu información personal a terceros. Solo compartimos datos con empresas aliadas cuando realizas una solicitud de servicio.</p>
        <h3>4. Tus derechos</h3>
        <p>Tienes derecho a acceder, corregir o eliminar tus datos personales contactándonos a tourismeasyadso@gmail.com</p>`,
        },
        terminos: {
            title: "Términos de Servicio",
            content: `<h3>1. Aceptación de términos</h3>
        <p>Al usar Tourismeasy, aceptas estos términos. Si no estás de acuerdo, por favor no uses nuestra plataforma.</p>
        <h3>2. Naturaleza de la plataforma</h3>
        <p>Tourismeasy es una plataforma de conexión. No somos responsables por los servicios prestados directamente por las empresas aliadas.</p>
        <h3>3. Empresas aliadas</h3>
        <p>Las empresas deben cumplir con los estándares verificados por Tourismeasy para mantenerse activas en la plataforma.</p>
        <h3>4. Responsabilidad</h3>
        <p>Actuamos como intermediario tecnológico. Las condiciones específicas de cada servicio son responsabilidad de cada empresa aliada.</p>`,
        },
        accesibilidad: {
            title: "Declaración de Accesibilidad",
            content: `<p>En TourismEasy trabajamos para que más personas puedan consultar y utilizar la plataforma, con independencia de sus capacidades o de la tecnología que utilicen. Seguimos mejorando la accesibilidad; esta declaración no constituye una certificación de conformidad ni garantiza que todas las secciones cumplan completamente con una norma.</p>
        <h3>Herramientas de accesibilidad</h3>
        <p>El menú flotante de accesibilidad permite cambiar el idioma de la interfaz, aumentar o disminuir el tamaño del texto y restablecerlo al 100 %, activar alto contraste y usar lectura en voz alta cuando el navegador lo admite. El panel se abre desde el botón con el símbolo de accesibilidad.</p>
        <h3>Teclado y tecnologías de asistencia</h3>
        <p>Los controles interactivos se están adaptando para su uso con teclado y tecnologías de asistencia. La navegación y la compatibilidad pueden variar según la sección, el navegador y el dispositivo. La disponibilidad de la lectura en voz alta también depende de las voces instaladas.</p>
        <h3>Marco de referencia</h3>
        <p>Tomamos como referencia la <a href="https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=52081" target="_blank" rel="noopener noreferrer">Ley 1618 de 2013</a>, los lineamientos de accesibilidad web de la Resolución 1519 de 2020 y las pautas WCAG 2.1 nivel AA del W3C, en cuanto resulten aplicables. Esta referencia no significa que TourismEasy haya sido auditado o certificado bajo esas normas.</p>
        <h3>¿Encontraste una barrera?</h3>
        <p>Cuéntanos qué página y qué función te dieron dificultad para que podamos revisarlo. Escríbenos a <a href="mailto:tourismeasyadso@gmail.com">tourismeasyadso@gmail.com</a> o al <a href="https://wa.me/573174613395" target="_blank" rel="noopener noreferrer">+57 317 461 3395</a>.</p>`,
        },
    };

    const overlay = document.getElementById("modalOverlay");
    const modalTitle = document.getElementById("modalTitle");
    const modalContent = document.getElementById("modalContent");
    const modalClose = document.getElementById("modalClose");
    const modalBox = document.getElementById("modalBox");
    let modalTrigger = null;
    let footerStatusTimer = null;

    function openModal(key) {
        const data = modalData[key];
        if (!data) return;
        modalTrigger = document.activeElement;
        modalTitle.textContent = data.title;
        modalContent.innerHTML = data.content;
        modalBox.classList.toggle("modal-box--cookie-preferences", key === "preferencias-cookies");
        modalBox.classList.toggle("modal-box--help-guides", key === "ayuda");
        if (key === "preferencias-cookies") initializeCookiePreferences();
        overlay.inert = false;
        overlay.setAttribute("aria-hidden", "false");
        overlay.classList.add("active");
        modalClose.focus();
    }

    function closeModal() {
        overlay.classList.remove("active");
        overlay.inert = true;
        overlay.setAttribute("aria-hidden", "true");
        modalBox.classList.remove("modal-box--cookie-preferences");
        modalBox.classList.remove("modal-box--help-guides");
        if (modalTrigger instanceof HTMLElement) modalTrigger.focus();
    }

    function showFooterStatus(message) {
        const status = document.getElementById("footerActionStatus");
        if (!status) return;
        window.clearTimeout(footerStatusTimer);
        status.textContent = message;
        status.hidden = false;
        window.requestAnimationFrame(() => status.classList.add("is-visible"));
        footerStatusTimer = window.setTimeout(() => {
            status.classList.remove("is-visible");
            footerStatusTimer = window.setTimeout(() => {
                status.hidden = true;
                status.textContent = "";
            }, 250);
        }, 4500);
    }

    function initializeCookiePreferences() {
        const form = modalContent.querySelector("#footerCookiePreferences");
        if (!form) return;
        const status = form.querySelector("#footerCookieStatus");
        const analyticsInput = form.querySelector('[name="analytics"]');
        const marketingInput = form.querySelector('[name="marketing"]');
        try {
            const saved = localStorage.getItem("tourismeasy_cookie_consent");
            const consent = saved ? JSON.parse(saved) : null;
            analyticsInput.checked = Boolean(consent && consent.analytics);
            marketingInput.checked = Boolean(consent && consent.marketing);
        } catch (error) {
            console.error("[TourismEasy] No se pudieron cargar las preferencias de cookies:", error);
            status.textContent = "No se pudieron cargar las preferencias guardadas.";
            status.classList.add("is-error");
        }

        form.addEventListener("submit", (event) => {
            event.preventDefault();
            const consent = {
                essential: true,
                analytics: analyticsInput.checked,
                marketing: marketingInput.checked,
                date: new Date().toISOString()
            };
            try {
                localStorage.setItem("tourismeasy_cookie_consent", JSON.stringify(consent));
                window.cookieConsent = consent;
                document.dispatchEvent(new CustomEvent("cookieConsentUpdated", { detail: consent }));
                closeModal();
                showFooterStatus("Tus preferencias se guardaron.");
            } catch (error) {
                console.error("[TourismEasy] No se pudieron guardar las preferencias de cookies:", error);
                status.textContent = "No se pudieron guardar tus preferencias. Inténtalo de nuevo.";
                status.classList.add("is-error");
            }
        });
    }

    // Delegación de eventos: funciona con cualquier link [data-modal] presente
    // en la página, esté donde esté (footer, contenido de otro modal, etc.)
    document.addEventListener("click", (e) => {
        const trigger = e.target.closest("[data-modal]");
        if (!trigger) return;
        e.preventDefault();
        openModal(trigger.getAttribute("data-modal"));
    });

    modalClose.addEventListener("click", closeModal);
    overlay.addEventListener("click", (e) => {
        if (e.target === overlay) closeModal();
    });
    document.addEventListener("keydown", (e) => {
        if (!overlay.classList.contains("active")) return;
        if (e.key === "Escape") {
            closeModal();
            return;
        }
        if (e.key !== "Tab") return;

        const focusable = modalBox.querySelectorAll(
            'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
            e.preventDefault();
            last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first.focus();
        }
    });
})();