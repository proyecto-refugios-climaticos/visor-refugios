/* 00 CONFIGURACIÓN PÚBLICA. No colocar aquí secretos ni URL de SheetDB. */
const CONFIGURACION_SERVIDOR = Object.freeze({
    urlServicio: "https://refugios-climaticos-altas.proyecto-refugios-climaticos.workers.dev",
    clavePublicaTurnstile: "0x4AAAAAAGy4njbLuLAoUFg4"
});

function obtenerDireccionServicio(ruta) {
    const base = CONFIGURACION_SERVIDOR.urlServicio;
    if (!/^https:\/\/[^/]+/i.test(base) || base.includes("SUSTITUIR")) {
        throw new Error("Configura urlServicio en js/00-configuracion-servicio.js");
    }
    return `${base.replace(/\/$/, "")}${ruta}`;
}

/* Encuestas: configurar únicamente con una cuenta gestionada por la UMA.
   Public key, service ID y template ID son identificadores públicos, NO secretos SMTP.
   La cuenta remitente y el destinatario se configuran en EmailJS. */
const CONFIGURACION_ENCUESTAS = Object.freeze({
    clavePublica: "0FUCANt6_vHNdj6HS",
    identificadorServicio: "refugios_encuestas",
    identificadorPlantilla: "template_dbyjkp9"
});


const CONFIGURACION_SEGURIDAD_ENCUESTAS = Object.freeze({
clavePublicaRecaptcha: "6LdpIEsuAAAAACfJ7IIViy5mHN1ApmBYU6JbeCaH",    
intervaloEnvios: 60000,
maximoObservaciones: 500,
bloquearNavegadoresAutomaticos: true,
versionAvisoPrivacidad: "1.0"
});