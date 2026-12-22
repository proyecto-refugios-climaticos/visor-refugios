/* ==================================================
   SEGURIDAD DE LAS ENCUESTAS
   Refugios climáticos - Ensayo
================================================== */

let captchaEncuestaId = null;
let envioEncuestaEnCurso = false;
let cargaRecaptcha = null;


/* CARGA DE RECAPTCHA */

function cargarRecaptchaEncuestas() {

    if (
        window.grecaptcha &&
        typeof window.grecaptcha.render === "function"
    ) {
        return Promise.resolve();
    }

    if (cargaRecaptcha) return cargaRecaptcha;

    cargaRecaptcha = new Promise((resolve, reject) => {

        window.recaptchaEncuestasPreparado = resolve;

        const script = document.createElement("script");

        script.src =
            "https://www.google.com/recaptcha/api.js" +
            "?onload=recaptchaEncuestasPreparado" +
            "&render=explicit&hl=es";

        script.async = true;

        script.onerror = () => {

            script.remove();
            cargaRecaptcha = null;

            reject(
                new Error("No se pudo cargar reCAPTCHA.")
            );

        };

        document.head.appendChild(script);

    });

    return cargaRecaptcha;

}


/* MOSTRAR EL CAPTCHA */

async function montarCaptchaEncuesta() {

    const contenedor = document.getElementById(
        "captcha-encuesta"
    );

    if (!contenedor) return;

    try {

        await cargarRecaptchaEncuestas();

        if (!contenedor.isConnected) return;

        if (
            contenedor.dataset.captchaMontado === "SI"
        ) return;

        captchaEncuestaId = grecaptcha.render(
            contenedor,
            {

                sitekey:
                    CONFIGURACION_SEGURIDAD_ENCUESTAS
                        .clavePublicaRecaptcha,

                theme: "light",

                size: window.innerWidth < 380
                    ? "compact"
                    : "normal"

            }
        );

        contenedor.dataset.captchaMontado = "SI";

    } catch (error) {

        contenedor.textContent =
            "No se ha podido cargar la verificación " +
            "de seguridad. Recarga la página.";

    }

}


/* REINICIAR EL CAPTCHA */

function reiniciarCaptchaEncuesta() {

    if (
        captchaEncuestaId !== null &&
        window.grecaptcha
    ) {

        grecaptcha.reset(captchaEncuestaId);

    }

}


/* LIMPIAR EL CAPTCHA AL CERRAR */

function limpiarCaptchaEncuesta() {

    reiniciarCaptchaEncuesta();

    captchaEncuestaId = null;

}


/* VALIDAR LOS DATOS */

function validarDatosEncuesta(payload) {

    const accesibilidades = [
        "Buena",
        "Aceptable",
        "Mala"
    ];

    const confortTermico = [
        "Adecuado",
        "Regular",
        "Inadecuado"
    ];

    const serviciosPermitidos = [
        "Agua",
        "Electricidad",
        "Baño",
        "Ninguno"
    ];

    const fid = Number(payload.idDera);

    if (!Number.isSafeInteger(fid) || fid <= 0) {

        throw new Error(
            "El identificador del refugio no es válido."
        );

    }

    if (!String(payload.nombreRefugio || "").trim()) {

        throw new Error(
            "No se ha identificado el refugio."
        );

    }

    if (
        !accesibilidades.includes(payload.accesibilidad)
    ) {

        throw new Error(
            "Valoración de accesibilidad incorrecta."
        );

    }

    if (!confortTermico.includes(payload.confort)) {

        throw new Error(
            "Valoración del confort incorrecta."
        );

    }

    const servicios = String(payload.servicios || "")
        .split(",")
        .map(s => s.trim())
        .filter(Boolean);

    if (
        servicios.length === 0 ||
        servicios.some(
            s => !serviciosPermitidos.includes(s)
        )
    ) {

        throw new Error(
            "Selecciona los servicios disponibles."
        );

    }

    if (
        servicios.includes("Ninguno") &&
        servicios.length > 1
    ) {

        throw new Error(
            "Ninguno no puede combinarse con otros servicios."
        );

    }

    if (
        String(payload.comentarios || "").length >
        CONFIGURACION_SEGURIDAD_ENCUESTAS
            .maximoObservaciones
    ) {

        throw new Error(
            "Las observaciones superan los 500 caracteres."
        );

    }

}


/* CONTADOR DE CARACTERES */

function actualizarContadorObservaciones() {

    const campo = document.getElementById(
        "observaciones"
    );

    const contador = document.getElementById(
        "contador-observaciones"
    );

    if (!campo || !contador) return;

    const maximo =
        CONFIGURACION_SEGURIDAD_ENCUESTAS
            .maximoObservaciones;

    contador.textContent =
        `${campo.value.length} / ${maximo} caracteres`;

    contador.classList.toggle(
        "limite-alcanzado",
        campo.value.length >= maximo
    );

}


/* CONTROL DE SERVICIOS INCOMPATIBLES */

function controlarSeleccionServicios(elemento) {

    if (!elemento.checked) return;

    document.querySelectorAll(
        "input[name='servicios']"
    ).forEach(opcion => {

        if (
            elemento.value === "Ninguno" &&
            opcion !== elemento
        ) {
            opcion.checked = false;
        }

        if (
            elemento.value !== "Ninguno" &&
            opcion.value === "Ninguno"
        ) {
            opcion.checked = false;
        }

    });

}


/* ENVÍO SEGURO MEDIANTE EMAILJS */

async function enviarEncuestaSegura(
    servicio,
    plantilla,
    payload,
    opcionesEmailJS = {}
) {

    if (envioEncuestaEnCurso) {

        throw new Error(
            "Ya existe una encuesta en proceso de envío."
        );

    }

    validarDatosEncuesta(payload);

    const aviso = document.getElementById(
        "aviso-privacidad-leido"
    );

    if (!aviso?.checked) {

        throw new Error(
            "Lee y confirma la información de privacidad."
        );

    }

    if (
        captchaEncuestaId === null ||
        !window.grecaptcha
    ) {

        throw new Error(
            "Verificación de seguridad no disponible."
        );

    }

    const token = grecaptcha.getResponse(
        captchaEncuestaId
    );

    if (!token) {

        throw new Error(
            "Completa la verificación de seguridad."
        );

    }

    const boton = document.getElementById(
        "btn-enviar-encuesta"
    );

    envioEncuestaEnCurso = true;

    if (boton) {

        boton.disabled = true;
        boton.textContent = "Enviando encuesta...";

    }

    let enviado = false;

    try {

        const resultado = await emailjs.send(

            servicio,

            plantilla,

            {
                ...payload,
                "g-recaptcha-response": token
            },

            {
                ...opcionesEmailJS,

                blockHeadless: true,

                limitRate: {

                    id: "refugios-encuestas-ensayo",

                    throttle:
                        CONFIGURACION_SEGURIDAD_ENCUESTAS
                            .intervaloEnvios

                }

            }

        );

        enviado = true;

        return resultado;

    } catch (error) {

        reiniciarCaptchaEncuesta();

        if (error.status === 429) {

            throw new Error(
                "Espera antes de enviar otra encuesta."
            );

        }

        if (error.status === 451) {

            throw new Error(
                "El navegador no ha superado " +
                "la comprobación de seguridad."
            );

        }

        throw error;

    } finally {

        envioEncuestaEnCurso = false;

        if (boton && !enviado) {

            boton.disabled = false;
            boton.textContent = "Enviar";

        }

    }

}