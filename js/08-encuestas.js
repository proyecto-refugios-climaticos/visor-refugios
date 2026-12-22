
/* 08 ENCUESTAS */

//Bloque de la encuesta a partir de aquí

// La identidad emisora y el destinatario se gestionan
// en la cuenta institucional de EmailJS.

function encuestaConfigurada() {
    const cfg = CONFIGURACION_ENCUESTAS;
    return typeof emailjs !== "undefined" &&
        [cfg.clavePublica, cfg.identificadorServicio, cfg.identificadorPlantilla]
            .every(valor => typeof valor === "string" && valor.length > 0 &&
                !valor.includes("SUSTITUIR"));
}

if (encuestaConfigurada()) {
    emailjs.init({ publicKey: CONFIGURACION_ENCUESTAS.clavePublica });
} else {
    console.warn("Encuestas: cuenta institucional pendiente de configurar.");
}


let pasoActual = 0;
let respuestas = {};
let refugioSeleccionado = {
    nombre: "",
    id_dera: ""
};


const encuestaModal = document.getElementById("encuesta-modal");
const contenidoEncuesta = document.getElementById("modal-contenido");


const pasos = [{
    texto: "¿Cómo valorarías la accesibilidad?",
    opciones: ["Buena", "Aceptable", "Mala"]
}, {
    texto: "¿Cómo valorarías el confort térmico?",
    opciones: ["Adecuado", "Regular", "Inadecuado"]
}, {
    texto: "¿Qué servicios están disponibles?",
    opciones: ["Agua", "Electricidad", "Baño", "Ninguno"]
}, {
    texto: "Observaciones (máx. 500 caracteres)",
    observaciones: true
}];


/* ABRIR ENCUESTA */

function abrirEncuesta(nombre, id_dera) {

    if (envioEncuestaEnCurso) return;

    limpiarCaptchaEncuesta();

    pasoActual = 0;
    respuestas = {};

    refugioSeleccionado = {
        nombre,
        id_dera
    };

    establecerVisibilidadLeyenda(false);

    encuestaModal.classList.remove("modal-oculto");

    mostrarPaso(pasoActual);

}


/* MOSTRAR LOS DIFERENTES PASOS */

function mostrarPaso(paso) {

    const datosPaso = pasos[paso];

    contenidoEncuesta.innerHTML = "";

    if (datosPaso.observaciones) {

        // Último paso: observaciones, privacidad y seguridad

        contenidoEncuesta.innerHTML = `

            <h3>${datosPaso.texto}</h3>

            <textarea
                id="observaciones"
                maxlength="500"
                rows="4"
                placeholder="Deja aquí tus comentarios"
                oninput="actualizarContadorObservaciones()"
            ></textarea>

            <p
                id="contador-observaciones"
                class="contador-observaciones"
            >
                0 / 500 caracteres
            </p>

            <div class="aviso-privacidad-encuesta">

                <strong>Protección de datos</strong>

                <p>
                    Formulario de ensayo. Utiliza únicamente
                    respuestas ficticias.
                </p>

                <p>
                    Las respuestas se utilizarán para evaluar
                    y mejorar la accesibilidad, el confort
                    térmico y los servicios disponibles en
                    los refugios climáticos.
                </p>

                <p>
                    No introduzcas nombres, teléfonos,
                    direcciones personales, correos
                    electrónicos ni información médica
                    en las observaciones.
                </p>

                <p>
                    Consulta la
                    <a
                        href="./privacidad-encuestas.html"
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        información sobre protección de datos
                    </a>.
                </p>

                <label class="confirmacion-privacidad">

                    <input
                        type="checkbox"
                        id="aviso-privacidad-leido"
                    >

                    He leído la información sobre
                    protección de datos.

                </label>

            </div>

            <div
                id="captcha-encuesta"
                class="captcha-encuesta"
            ></div>

            <div class="boton-centro">

                <button
                    type="button"
                    id="btn-enviar-encuesta"
                    class="boton-enviar"
                    onclick="enviarResultados()"
                >
                    Enviar
                </button>

                <button
                    type="button"
                    class="boton-enviar"
                    onclick="cerrarEncuesta()"
                >
                    Cancelar
                </button>

            </div>

        `;

        montarCaptchaEncuesta();

    } else if (paso === 2) {

        // Paso de servicios: selección múltiple

        const casillasServicios = datosPaso.opciones.map(op => `

            <label>

                <input
                    type="checkbox"
                    name="servicios"
                    value="${op}"
                    onchange="controlarSeleccionServicios(this)"
                > ${op}

            </label>

        `).join("<br>");

        contenidoEncuesta.innerHTML = `

            <h3>${datosPaso.texto}</h3>

            <div class="opciones">
                ${casillasServicios}
            </div>

            <div class="boton-centro">

                <button
                    class="boton-enviar"
                    onclick="guardarServicios()"
                >
                    Siguiente
                </button>

                <button
                    class="boton-enviar"
                    onclick="cerrarEncuesta()"
                >
                    Cancelar
                </button>

            </div>

        `;

    } else {

        // Preguntas con opciones tipo botón

        const botones = datosPaso.opciones.map(op =>

            `<button
                class="boton-opcion"
                onclick="seleccionarOpcion('${op}')"
            >
                ${op}
            </button>`

        ).join("");

        contenidoEncuesta.innerHTML = `

            <h3>${datosPaso.texto}</h3>

            <div class="opciones">
                ${botones}
            </div>

            <div class="boton-centro">

                <button
                    class="boton-enviar"
                    onclick="cerrarEncuesta()"
                >
                    Cancelar
                </button>

            </div>

        `;

    }

}


/* GUARDAR Y VALIDAR LOS SERVICIOS SELECCIONADOS */

function guardarServicios() {

    const seleccionados = Array.from(
        contenidoEncuesta.querySelectorAll(
            "input[name='servicios']:checked"
        )
    ).map(cb => cb.value);


    // Impedir avanzar sin seleccionar ningún servicio

    if (seleccionados.length === 0) {

        alert("Selecciona al menos una opción.");

        return;

    }


    // Impedir respuestas contradictorias

    if (
        seleccionados.includes("Ninguno") &&
        seleccionados.length > 1
    ) {

        alert(
            "La opción Ninguno no puede combinarse " +
            "con otros servicios."
        );

        return;

    }


    // Guardar las respuestas

    respuestas[`paso_${pasoActual + 1}`] =
        seleccionados.join(", ");

    pasoActual++;

    if (pasoActual < pasos.length) {

        mostrarPaso(pasoActual);

    }

}


/* GUARDAR RESPUESTAS INDIVIDUALES */

function seleccionarOpcion(opcion) {

    respuestas[`paso_${pasoActual + 1}`] = opcion;

    pasoActual++;

    if (pasoActual < pasos.length) {

        mostrarPaso(pasoActual);

    }

}


/* ENVIAR LOS RESULTADOS DE FORMA SEGURA */

function enviarResultados() {

    // Evitar envíos simultáneos o desde un paso incorrecto

    if (envioEncuestaEnCurso || pasoActual !== 3) return;


    // Obtener las observaciones

    const entradaObservaciones = document.getElementById(
        "observaciones"
    );

    if (!entradaObservaciones) return;

    respuestas["paso_4"] = entradaObservaciones.value;


    // Preparar los datos de la encuesta

    const datosEnvio = {

        nombreRefugio: refugioSeleccionado.nombre,

        idDera: refugioSeleccionado.id_dera,

        accesibilidad: respuestas["paso_1"],

        confort: respuestas["paso_2"],

        servicios: respuestas["paso_3"],

        comentarios: respuestas["paso_4"] || ""

    };


    // Comprobar la configuración institucional

    if (!encuestaConfigurada()) {

        alert(
            "La recepción institucional de encuestas " +
            "aún no está configurada."
        );

        return;

    }


    // Enviar mediante el módulo de seguridad

    enviarEncuestaSegura(
        CONFIGURACION_ENCUESTAS.identificadorServicio,
        CONFIGURACION_ENCUESTAS.identificadorPlantilla,
        datosEnvio,
        { publicKey: CONFIGURACION_ENCUESTAS.clavePublica }
    )

        .then(() => {

            mostrarBotonFinalizar();

        })

        .catch(error => {

            console.error(
                "Error de encuesta:",
                error?.status || error?.name || "Error"
            );

            alert(
                error?.message ||
                "No se ha podido enviar la encuesta."
            );

        });

}


/* MOSTRAR CONFIRMACIÓN DE ENVÍO */

function mostrarBotonFinalizar() {

    limpiarCaptchaEncuesta();

    contenidoEncuesta.innerHTML = `

        <h3>
            Gracias por tu respuesta.
            Se ha enviado correctamente.
        </h3>

        <div class="boton-centro">

            <button
                class="boton-enviar"
                id="boton-finalizar"
            >
                Finalizar
            </button>

        </div>

    `;

    const botonFinalizarEncuesta =
        document.getElementById("boton-finalizar");

    if (botonFinalizarEncuesta) {

        botonFinalizarEncuesta.addEventListener(
            "click",
            cerrarEncuesta
        );

    }

}


/* CERRAR ENCUESTA */

function cerrarEncuesta() {

    // Impedir el cierre durante el envío

    if (envioEncuestaEnCurso) return;


    // Reiniciar el CAPTCHA

    limpiarCaptchaEncuesta();


    // Cerrar y limpiar el formulario

    encuestaModal.classList.add("modal-oculto");

    contenidoEncuesta.innerHTML = "";
    pasoActual = 0;
    respuestas = {};
    refugioSeleccionado = { nombre: "", id_dera: "" };

}
