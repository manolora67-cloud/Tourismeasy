(() => {
    const municipality = new URLSearchParams(window.location.search).get("municipio");
    const title = document.getElementById("panoramaTitle");
    const backLink = document.getElementById("backToMetaverso");

    function updateDocumentTitle() {
        const source = municipality
            ? `Prueba 360° · ${municipality} - TourismEasy`
            : "Prueba 360° - TourismEasy";
        document.title = typeof window.TE_TRANSLATE === "function"
            ? window.TE_TRANSLATE(source)
            : source;
    }

    if (municipality) {
        title.textContent = `Panorama de prueba · ${municipality}`;
    }
    updateDocumentTitle();
    document.addEventListener("te-language-change", updateDocumentTitle);

    backLink.addEventListener("click", (event) => {
        try {
            if (window.sessionStorage.getItem("tourismeasy.metaverso-return-state")) {
                event.preventDefault();
                window.history.back();
            }
        } catch (error) {
            console.error("No se pudo comprobar el estado de regreso al metaverso.", error);
        }
    });
})();
