// ==========================================
// CREDICOMPANY
// ANÁLISIS DE CRECIMIENTO DE CARTERA
// ==========================================

let datosCarteraCrecimiento = [];
let datosAmortizaciones = [];
// ==========================================
// GUARDAR ESTADO PROVISIONAL EN FIREBASE
// ==========================================

function guardarEstadoCrecimientoCartera() {

    if (typeof db === "undefined") {
        console.error("Firebase no está disponible.");
        return;
    }

    const estado = {

        datosCartera: datosCarteraCrecimiento.map(r => ({
    fecha: r.fecha.toISOString(),
    desembolso: r.desembolso,
    saldo: r.saldo,
    diasAtraso: r.diasAtraso,
    clasificacion: r.clasificacion || "SIN CLASIFICAR",
    asesor: r.asesor || ""
})),

       datosAmortizaciones: datosAmortizaciones.map(r => ({
    fecha: r.fecha.toISOString(),
    capital: r.capital,
    asesor: r.asesor || "",
    total: r.total || 0,
    interes: r.interes || 0,
    mora: r.mora || 0
})),

        resultado: resultadoCierreCrecimiento,

        fechaActualizacion: new Date().toISOString()

    };

    return db.ref("estadoCrecimientoCartera")
        .set(estado)
        .then(() => {
            console.log("Estado provisional guardado en Firebase.");
        })
        .catch(error => {
            console.error("Error guardando estado provisional:", error);
        });
}
// Resultado pendiente de guardar como cierre mensual
let resultadoCierreCrecimiento = null;

// Normalizar encabezados
function normalizarCC(valor) {
    return String(valor || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .trim()
        .toUpperCase();
}

// Convertir importes
function numeroCC(valor) {
    if (typeof valor === "number") return valor;

    let texto = String(valor || "")
        .replace(/S\/?/gi, "")
        .replace(/\s/g, "")
        .trim();

    if (!texto) return 0;

    if (texto.includes(",") && texto.includes(".")) {
        texto = texto.replace(/,/g, "");
    } else if (texto.includes(",")) {
        texto = texto.replace(",", ".");
    }

    const numero = Number(texto);
    return Number.isFinite(numero) ? numero : 0;
}

// Convertir fechas
function fechaCC(valor) {

    if (valor instanceof Date && !isNaN(valor)) {
        return new Date(
            valor.getFullYear(),
            valor.getMonth(),
            valor.getDate()
        );
    }

    if (typeof valor === "number") {
        const fecha = XLSX.SSF.parse_date_code(valor);

        if (fecha) {
            return new Date(
                fecha.y,
                fecha.m - 1,
                fecha.d
            );
        }
    }

    const texto = String(valor || "").trim();

    let partes = texto.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);

    if (partes) {
        return new Date(
            Number(partes[3]),
            Number(partes[2]) - 1,
            Number(partes[1])
        );
    }

    partes = texto.match(/^(\d{4})-(\d{2})-(\d{2})/);

    if (partes) {
        return new Date(
            Number(partes[1]),
            Number(partes[2]) - 1,
            Number(partes[3])
        );
    }

    return null;
}

// Excluir filas TOTAL y subtotales
function filaResumenCC(fila) {

    const texto = fila
        .map(valor => normalizarCC(valor))
        .join(" ");

    return /\bTOTAL\b|\bSUBTOTAL\b|\bSUMA TOTAL\b/.test(texto);
}

// Leer archivo Excel
function leerExcelCC(archivo, callback) {

    const lector = new FileReader();

    lector.onload = function(e) {

        try {

            const libro = XLSX.read(
                e.target.result,
                { type: "array", cellDates: true }
            );

            const hoja = libro.Sheets[libro.SheetNames[0]];

            const filas = XLSX.utils.sheet_to_json(
                hoja,
                {
                    header: 1,
                    defval: "",
                    raw: true
                }
            );

            callback(filas);

        } catch(error) {

            alert("No se pudo leer el archivo Excel.");
            console.error(error);

        }
    };

    lector.readAsArrayBuffer(archivo);
}

// Buscar encabezados
function buscarEncabezadosCC(filas, requeridos) {

    for (let i = 0; i < Math.min(filas.length, 20); i++) {

        const encabezados = filas[i].map(normalizarCC);

        const posiciones = {};

        requeridos.forEach(nombre => {
            posiciones[nombre] = encabezados.indexOf(
                normalizarCC(nombre)
            );
        });

        if (
            requeridos.every(nombre =>
                posiciones[nombre] !== -1
            )
        ) {
            return {
                fila: i,
                columnas: posiciones
            };
        }
    }

    return null;
}

// Normalizar las cinco categorías de riesgo de DATA GENERAL.
function normalizarClasificacionCarteraCC(valor) {
    const texto = normalizarCC(valor).replace(/[_-]/g, " ").replace(/\s+/g, " ");
    if (!texto) return "SIN CLASIFICAR";
    if (texto.includes("NORMAL")) return "NORMAL";
    if (texto === "CPP" || texto.includes("CON PROBLEMAS POTENCIALES")) return "CPP";
    if (texto.includes("DEFICIENTE")) return "DEFICIENTE";
    if (texto.includes("DUDOSO")) return "DUDOSO";
    if (texto.includes("PERDIDA") || texto.includes("PÉRDIDA")) return "PERDIDA";
    return "SIN CLASIFICAR";
}

function calcularTramosClasificacionCC(registros) {
    const orden = ["NORMAL", "CPP", "DEFICIENTE", "DUDOSO", "PERDIDA"];
    const resultado = {};
    orden.forEach(nombre => resultado[nombre] = 0);
    resultado["SIN CLASIFICAR"] = 0;
    (registros || []).forEach(registro => {
        const categoria = orden.includes(registro.clasificacion)
            ? registro.clasificacion : "SIN CLASIFICAR";
        resultado[categoria] += Number(registro.saldo || 0);
    });
    resultado.total = Object.values(resultado).reduce((a,b) => a + Number(b || 0), 0);
    return resultado;
}

// Cargar DATA GENERAL
document.getElementById("excelCarteraCrecimiento")
.addEventListener("change", function() {

    const archivo = this.files[0];

    if (!archivo) return;

    leerExcelCC(archivo, function(filas) {

       const estructura = buscarEncabezadosCC(
    filas,
    [
        "Fecha Desembolso",
        "Monto Otorgado",
        "Saldo Capital",
        "Dias de retraso",
        "Asesor(a)"
    ]
);

        if (!estructura) {
            alert("No se encontraron las columnas requeridas en DATA GENERAL.");
            return;
        }

        // La clasificación es opcional en la búsqueda inicial para admitir
        // encabezados equivalentes: Clasificacion, Calificacion, Categoria, etc.
        const encabezadosCC = filas[estructura.fila].map(normalizarCC);
        // DATA GENERAL contiene dos campos distintos:
        // "Clasificacion SBS" = NORMAL / CPP / DEFICIENTE / DUDOSO / PÉRDIDA.
        // "Clasificacion" = Vigente / Crítico / Riesgoso / Atrasado.
        // Para el análisis de riesgo SIEMPRE priorizamos Clasificacion SBS.
        const posiblesClasificacionCC = [
            "CLASIFICACION SBS",
            "CALIFICACION SBS",
            "CLASIFICACION DE RIESGO",
            "CALIFICACION DE RIESGO",
            "CLASIFICACION",
            "CALIFICACION",
            "CATEGORIA DE RIESGO",
            "CATEGORIA",
            "RIESGO"
        ];
        let indiceClasificacionCC = -1;
        for (const encabezado of posiblesClasificacionCC) {
            indiceClasificacionCC = encabezadosCC.indexOf(encabezado);
            if (indiceClasificacionCC >= 0) break;
        }
        if (indiceClasificacionCC < 0) {
            alert("DATA GENERAL no contiene una columna de Clasificación/Calificación. Agrega esa columna para calcular NORMAL, CPP, DEFICIENTE, DUDOSO y PÉRDIDA.");
            return;
        }

        const registros = [];

        filas.slice(estructura.fila + 1).forEach(fila => {

            if (filaResumenCC(fila)) return;

            const fecha = fechaCC(
                fila[estructura.columnas["Fecha Desembolso"]]
            );

            const desembolso = numeroCC(
                fila[estructura.columnas["Monto Otorgado"]]
            );

            const saldo = numeroCC(
                fila[estructura.columnas["Saldo Capital"]]
            );
            const diasAtraso = numeroCC(
    fila[estructura.columnas["Dias de retraso"]]
);
            const clasificacion = normalizarClasificacionCarteraCC(
                fila[indiceClasificacionCC]
            );

            const asesor = String(
    fila[estructura.columnas["Asesor(a)"]] || ""
).trim();

        if (!fecha || desembolso < 0 || saldo < 0) return;

           registros.push({
    fecha,
    desembolso,
    saldo,
    diasAtraso,
    clasificacion,
    asesor
});

        });

        datosCarteraCrecimiento = registros;
        guardarEstadoCrecimientoCartera();

        document.getElementById("estadoExcelCartera").innerText =
            "Archivo cargado: " + registros.length + " registros válidos.";

    });

});

// Cargar INGRESO
document.getElementById("excelAmortizaciones")
.addEventListener("change", function() {

    const archivo = this.files[0];

    if (!archivo) return;

    leerExcelCC(archivo, function(filas) {

        const estructura = buscarEncabezadosCC(
    filas,
    [
        "FECHA DE PAGO",
        "CAPITAL",
        "ASESOR",
        "TOTAL",
        "INTERES",
        "MORA REAL"
    ]
);

        if (!estructura) {
            alert("No se encontraron las columnas requeridas en INGRESO.");
            return;
        }

        const registros = [];

        filas.slice(estructura.fila + 1).forEach(fila => {

            if (filaResumenCC(fila)) return;

            const fecha = fechaCC(
                fila[estructura.columnas["FECHA DE PAGO"]]
            );

            const capital = numeroCC(
    fila[estructura.columnas["CAPITAL"]]
);

const asesor = String(
    fila[estructura.columnas["ASESOR"]] || ""
).trim();

const total = numeroCC(
    fila[estructura.columnas["TOTAL"]]
);

const interes = numeroCC(
    fila[estructura.columnas["INTERES"]]
);

const mora = numeroCC(
    fila[estructura.columnas["MORA REAL"]]
);

if (!fecha || capital < 0) return;

registros.push({
    fecha,
    capital,
    asesor,
    total,
    interes,
    mora
});

        });

        datosAmortizaciones = registros;
        guardarEstadoCrecimientoCartera();

        document.getElementById("estadoExcelAmortizaciones").innerText =
            "Archivo cargado: " + registros.length + " registros válidos.";

    });

});

// Procesar análisis
function procesarCrecimientoCartera() {

    if (!datosCarteraCrecimiento.length) {
        alert("Primero carga el archivo DATA GENERAL.");
        return;
    }

    if (!datosAmortizaciones.length) {
        alert("Primero carga el archivo INGRESO.");
        return;
    }

    // Cartera actual: suma de saldos de los registros individuales
    const carteraActual = datosCarteraCrecimiento.reduce(
        (total, registro) => total + registro.saldo,
        0
    );

    // Saldo de capital con más de 30 días de atraso
const saldoMora30 = datosCarteraCrecimiento.reduce(
    (total, registro) => {
        return registro.diasAtraso > 30
            ? total + registro.saldo
            : total;
    },
    0
);

// Indicador PAR mayor a 30 días
const par30 = carteraActual > 0
    ? (saldoMora30 / carteraActual) * 100
    : 0;

// Saldo capital distribuido por clasificación de riesgo (DATA GENERAL).
const saldoPorClasificacion = calcularTramosClasificacionCC(datosCarteraCrecimiento);

    // Agrupar movimientos por mes
    const mensual = {};

    function obtenerMes(fecha) {

        const anio = fecha.getFullYear();
        const mes = String(fecha.getMonth() + 1).padStart(2, "0");

        return anio + "-" + mes;
    }

    datosCarteraCrecimiento.forEach(registro => {

        const periodo = obtenerMes(registro.fecha);

        if (!mensual[periodo]) {
            mensual[periodo] = {
                desembolsos: 0,
                amortizaciones: 0
            };
        }

        mensual[periodo].desembolsos += registro.desembolso;

    });

    datosAmortizaciones.forEach(registro => {

        const periodo = obtenerMes(registro.fecha);

        if (!mensual[periodo]) {
            mensual[periodo] = {
                desembolsos: 0,
                amortizaciones: 0
            };
        }

        mensual[periodo].amortizaciones += registro.capital;

    });

    // Periodo automático según la fecha de la computadora
const ahora = new Date();

const periodoCierre =
    ahora.getFullYear() + "-" +
    String(ahora.getMonth() + 1).padStart(2, "0");

// Mostrar únicamente el mes de cierre
const periodos = mensual[periodoCierre]
    ? [periodoCierre]
    : [];

let totalDesembolsos = 0;
let totalAmortizaciones = 0;

periodos.forEach(periodo => {

    totalDesembolsos = mensual[periodo].desembolsos;
    totalAmortizaciones = mensual[periodo].amortizaciones;

    mensual[periodo].crecimiento =
        totalDesembolsos - totalAmortizaciones;

});

const crecimientoNeto =
    totalDesembolsos - totalAmortizaciones;

    // Evitar cierres sin movimientos del mes
if (totalDesembolsos === 0 && totalAmortizaciones === 0) {
    resultadoCierreCrecimiento = null;

    document.getElementById("btnGuardarCierreCartera").disabled = true;

    alert("No existen desembolsos ni amortizaciones para el mes de cierre.");
    return;
}

    // Datos del cierre mensual
resultadoCierreCrecimiento = {
    periodo: periodoCierre,
    carteraActual,
    desembolsos: totalDesembolsos,
    amortizaciones: totalAmortizaciones,
    crecimientoNeto,
    saldoMora30,
    par30,
    saldoPorClasificacion
};

    function soles(valor) {
        return valor.toLocaleString("es-PE", {
            style: "currency",
            currency: "PEN"
        });
    }

    let html = `
        <h3>📊 Resultados del análisis</h3>

        <div style="
            display:grid;
            grid-template-columns:repeat(auto-fit,minmax(180px,1fr));
            gap:10px;
        ">

            <div class="card-resumen">
                <div>💼 Cartera actual</div>
                <div>${soles(carteraActual)}</div>
            </div>

            <div class="card-resumen">
                <div>💰 Desembolsos</div>
                <div>${soles(totalDesembolsos)}</div>
            </div>

            <div class="card-resumen">
                <div>📥 Amortización de capital</div>
                <div>${soles(totalAmortizaciones)}</div>
            </div>

            <div class="card-resumen"
                 style="border:2px solid ${crecimientoNeto < 0 ? "#DC2626" : crecimientoNeto > 0 ? "#16A34A" : "#94A3B8"};">
                <div>📈 Crecimiento neto del periodo</div>
                <div style="
                    color:${crecimientoNeto < 0 ? "#DC2626" : crecimientoNeto > 0 ? "#16A34A" : "#64748B"};
                    font-weight:900;
                ">${soles(crecimientoNeto)}</div>
            </div>
<div class="card-resumen">
    <div>⚠️ Mora PAR > 30 días</div>
    <div>${par30.toFixed(2)}%</div>
    <small>Saldo: ${soles(saldoMora30)}</small>
</div>
        </div>

        <h3 style="margin-top:25px;">
            📅 Evolución mensual de movimientos
        </h3>

        <div style="overflow-x:auto;">
        <table style="
            width:100%;
            border-collapse:collapse;
            font-size:13px;
        ">

            <thead>
                <tr style="background:#123B63;color:white;">
                    <th style="padding:10px;">Periodo</th>
                    <th>Desembolsos</th>
                    <th>Amortizaciones</th>
                    <th>Crecimiento neto</th>
                </tr>
            </thead>

            <tbody>
    `;

    periodos.forEach(periodo => {

        const dato = mensual[periodo];

        html += `
            <tr style="border-bottom:1px solid #ddd;">
                <td style="padding:10px;text-align:center;">
                    ${periodo}
                </td>

                <td style="padding:10px;text-align:right;">
                    ${soles(dato.desembolsos)}
                </td>

                <td style="padding:10px;text-align:right;">
                    ${soles(dato.amortizaciones)}
                </td>

                <td style="
                    padding:10px;
                    text-align:right;
                    font-weight:bold;
                    color:${dato.crecimiento >= 0 ? "#16A34A" : "#DC2626"};
                ">
                    ${soles(dato.crecimiento)}
                </td>
            </tr>
        `;

    });

// ==========================================
// REPAGOS Y SALDO CAPITAL POR ASESOR
// ==========================================

const resumenAsesores = {};

function normalizarAsesorCC(nombre){

    return String(nombre || "")
        .trim()
        .toUpperCase();

}

// SALDO CAPITAL POR ASESOR - DATA GENERAL
datosCarteraCrecimiento.forEach(registro => {

    const nombre = normalizarAsesorCC(registro.asesor);

    if(!nombre) return;

    if(!resumenAsesores[nombre]){

        resumenAsesores[nombre] = {
            repagos: 0,
            capital: 0,
            interes: 0,
            mora: 0,
            saldoCapital: 0,
            pagos: 0
        };

    }

    resumenAsesores[nombre].saldoCapital +=
        Number(registro.saldo || 0);

});

// REPAGOS DEL MES - ARCHIVO INGRESO
datosAmortizaciones.forEach(registro => {

    const periodoPago = obtenerMes(registro.fecha);

    // Solo considerar el mes actual analizado
    if(periodoPago !== periodoCierre) return;

    const nombre = normalizarAsesorCC(registro.asesor);

    if(!nombre) return;

    if(!resumenAsesores[nombre]){

        resumenAsesores[nombre] = {
            repagos: 0,
            capital: 0,
            interes: 0,
            mora: 0,
            saldoCapital: 0,
            pagos: 0
        };

    }

    resumenAsesores[nombre].repagos +=
        Number(registro.total || 0);

    resumenAsesores[nombre].capital +=
        Number(registro.capital || 0);

    resumenAsesores[nombre].interes +=
        Number(registro.interes || 0);

    resumenAsesores[nombre].mora +=
        Number(registro.mora || 0);

    resumenAsesores[nombre].pagos++;

});

// FORMATO DE TABLA
const asesoresOrdenados = Object.keys(resumenAsesores)
    .sort((a,b) =>
        resumenAsesores[b].repagos -
        resumenAsesores[a].repagos
    );

let totalRepagosAsesores = 0;
let totalCapitalAsesores = 0;
let totalInteresAsesores = 0;
let totalMoraAsesores = 0;
let totalSaldoAsesores = 0;
let totalPagosAsesores = 0;

let tablaRepagosHTML = `

<h3 class="cc-repagos-titulo" style="margin-top:25px;">
    💰 Repagos y saldo capital por asesor
</h3>

<div class="cc-repagos-wrap">

<table class="cc-repagos-tabla" style="
    width:100%;
    border-collapse:collapse;
    font-size:13px;
">

<thead>

<tr style="
    background:#123B63;
    color:white;
">

<th>ASESOR</th>
<th>REPAGOS MES</th>
<th>CAPITAL RECUPERADO</th>
<th>INTERÉS</th>
<th>MORA</th>
<th>SALDO CAPITAL</th>
<th>N° PAGOS</th>

</tr>

</thead>

<tbody>
`;

asesoresOrdenados.forEach(nombre => {

    const dato = resumenAsesores[nombre];

    totalRepagosAsesores += dato.repagos;
    totalCapitalAsesores += dato.capital;
    totalInteresAsesores += dato.interes;
    totalMoraAsesores += dato.mora;
    totalSaldoAsesores += dato.saldoCapital;
    totalPagosAsesores += dato.pagos;

    tablaRepagosHTML += `

<tr style="border-bottom:1px solid #ddd;">

<td class="cc-repagos-asesor" style="font-weight:bold;">
    ${nombre}
</td>

<td class="cc-repagos-numero" style="text-align:right;">
    ${soles(dato.repagos)}
</td>

<td class="cc-repagos-numero" style="text-align:right;">
    ${soles(dato.capital)}
</td>

<td class="cc-repagos-numero" style="text-align:right;">
    ${soles(dato.interes)}
</td>

<td class="cc-repagos-numero" style="text-align:right;">
    ${soles(dato.mora)}
</td>

<td class="cc-repagos-numero" style="text-align:right;">
    ${soles(dato.saldoCapital)}
</td>

<td class="cc-repagos-pagos" style="text-align:center;">
    ${dato.pagos}
</td>

</tr>

`;

});

tablaRepagosHTML += `

<tr style="
    background:#E8F0F7;
    font-weight:bold;
    border-top:2px solid #123B63;
">

<td style="padding:10px;">
    TOTAL EMPRESA
</td>

<td style="text-align:right;">
    ${soles(totalRepagosAsesores)}
</td>

<td style="text-align:right;">
    ${soles(totalCapitalAsesores)}
</td>

<td style="text-align:right;">
    ${soles(totalInteresAsesores)}
</td>

<td style="text-align:right;">
    ${soles(totalMoraAsesores)}
</td>

<td style="text-align:right;">
    ${soles(totalSaldoAsesores)}
</td>

<td style="text-align:center;">
    ${totalPagosAsesores}
</td>

</tr>

</tbody>

</table>

</div>

`;
    html += `
            </tbody>
        </table>
        </div>
${tablaRepagosHTML}
        <p style="
            margin-top:15px;
            padding:12px;
            background:#F1F5F9;
            border-radius:10px;
            font-size:12px;
            color:#475569;
        ">
            El crecimiento neto representa desembolsos menos amortizaciones
            de capital del periodo. No equivale a la variación histórica
            del saldo total de cartera.
        </p>
    `;

document.getElementById("resultadoCrecimientoCartera").innerHTML = html;
    // Guardar automáticamente el análisis provisional
guardarEstadoCrecimientoCartera();
    // Consultar y mostrar el cierre del mes anterior
obtenerCierreMesAnterior(periodoCierre)
    .then(anterior => {
        mostrarComparativoCrecimiento(
            resultadoCierreCrecimiento,
            anterior
        );
    })
    .catch(error => {
        console.error("Error al consultar histórico:", error);
        alert("No se pudo consultar el cierre del mes anterior.");
    });

    // Habilitar guardado cuando el análisis esté procesado
document.getElementById("btnGuardarCierreCartera").disabled =
    !resultadoCierreCrecimiento;

}

// ==========================================
// GUARDAR CIERRE MENSUAL EN FIREBASE
// ==========================================

function guardarCierreCrecimientoCartera() {

    if (!resultadoCierreCrecimiento) {
        alert("Primero debes procesar el análisis.");
        return;
    }

    // Verificar que solo el administrador pueda cerrar
if (asesor !== "admin") {
    alert("Solo el administrador puede realizar el cierre mensual.");
    return;
}

// Confirmar cierre manual
const confirmar = confirm(
    "¿Confirma guardar el cierre de " +
    resultadoCierreCrecimiento.periodo +
    "?\n\nUna vez guardado, el histórico no podrá sobrescribirse."
);

if (!confirmar) {
    return;
}

    if (typeof db === "undefined") {
        alert("No se encuentra la conexión con Firebase.");
        return;
    }

    const periodo = resultadoCierreCrecimiento.periodo;

    const ruta = "historicoCrecimientoCartera/" + periodo;

    const datosGuardar = {
        ...resultadoCierreCrecimiento,
        fechaGuardado: new Date().toISOString()
    };

    db.ref(ruta).transaction(

        function(actual) {

            // No permitir sobrescribir un cierre existente
            if (actual !== null) {
                return;
            }

            return datosGuardar;
        },

        function(error, committed) {

            if (error) {
                alert("Error al guardar el cierre mensual.");
                console.error(error);
                return;
            }

            if (!committed) {
                alert("Este mes ya tiene un cierre guardado. No se modificó el histórico.");
                return;
            }

            alert("Cierre mensual guardado correctamente.");

            document.getElementById("btnGuardarCierreCartera").disabled = true;
        },

        false
    );
}

// ==========================================
// CONSULTAR CIERRE DEL MES ANTERIOR
// ==========================================

function obtenerCierreMesAnterior(periodo) {

    const [anio, mes] = periodo.split("-").map(Number);

    const fechaAnterior = new Date(anio, mes - 2, 1);

    const periodoAnterior =
        fechaAnterior.getFullYear() + "-" +
        String(fechaAnterior.getMonth() + 1).padStart(2, "0");

    return db.ref(
        "historicoCrecimientoCartera/" + periodoAnterior
    ).once("value").then(snapshot => {

        return snapshot.exists()
            ? snapshot.val()
            : null;

    });
}


// ==========================================
// CUADRO COMPARATIVO MENSUAL - DISEÑO MEJORADO
// ==========================================

function mostrarComparativoCrecimiento(actual, anterior) {

    const contenedor = document.getElementById(
        "resultadoComparativoCartera"
    );

    if (!contenedor || !actual) return;

    const formatoSoles = valor =>
        Number(valor || 0).toLocaleString("es-PE", {
            style: "currency",
            currency: "PEN"
        });

    const variacion = (actual, anterior) => {

        if (anterior == null) return "Sin histórico";
        if (anterior === 0) return "N/A";

        const porcentaje =
            ((actual - anterior) / Math.abs(anterior)) * 100;

        return (porcentaje > 0 ? "+" : "") +
            porcentaje.toFixed(2) + "%";
    };

    const variacionPP = (actual, anterior) => {

        if (anterior == null) return "Sin histórico";

        const diferencia = actual - anterior;

        return (diferencia > 0 ? "+" : "") +
            diferencia.toFixed(2) + " pp";
    };

    const filas = [
        {
            nombre: "💼 Cartera total",
            actual: formatoSoles(actual.carteraActual),
            anterior: anterior ? formatoSoles(anterior.carteraActual) : "Sin histórico",
            variacion: variacion(actual.carteraActual, anterior?.carteraActual)
        },
        {
            nombre: "💰 Desembolsos",
            actual: formatoSoles(actual.desembolsos),
            anterior: anterior ? formatoSoles(anterior.desembolsos) : "Sin histórico",
            variacion: variacion(actual.desembolsos, anterior?.desembolsos)
        },
        {
            nombre: "📥 Amortizaciones",
            actual: formatoSoles(actual.amortizaciones),
            anterior: anterior ? formatoSoles(anterior.amortizaciones) : "Sin histórico",
            variacion: variacion(actual.amortizaciones, anterior?.amortizaciones)
        },
        {
            nombre: "📈 Crecimiento neto",
            actual: formatoSoles(actual.crecimientoNeto),
            anterior: anterior ? formatoSoles(anterior.crecimientoNeto) : "Sin histórico",
            variacion: variacion(actual.crecimientoNeto, anterior?.crecimientoNeto)
        },
        {
            nombre: "⚠️ Mora PAR > 30 días",
            actual: Number(actual.par30 || 0).toFixed(2) + "%",
            anterior: anterior
                ? Number(anterior.par30 || 0).toFixed(2) + "%"
                : "Sin histórico",
            variacion: variacionPP(
                Number(actual.par30 || 0),
                anterior ? Number(anterior.par30 || 0) : null
            )
        }
    ];

    contenedor.innerHTML = `

        <style>

            .cc-comparativo-grid {
                display:grid;
                grid-template-columns:repeat(
                    auto-fit,
                    minmax(min(100%, 230px), 1fr)
                );
                gap:14px;
                margin-top:16px;
            }

            .cc-comparativo-card {
                background:#ffffff;
                border:1px solid #e2e8f0;
                border-radius:14px;
                padding:16px;
                box-shadow:0 3px 10px rgba(0,0,0,0.05);
                min-width:0;
            }

            .cc-comparativo-card strong {
                display:block;
                font-size:19px;
                color:#123B63;
                margin:12px 0;
                overflow-wrap:anywhere;
            }

            .cc-comparativo-card small {
                color:#64748b;
                font-size:12px;
                font-weight:600;
            }

            .cc-comparativo-detalle {
                display:flex;
                justify-content:space-between;
                align-items:center;
                gap:8px;
                padding-top:9px;
                margin-top:8px;
                border-top:1px solid #edf0f4;
                font-size:12px;
            }

            .cc-comparativo-variacion {
                font-size:13px;
                font-weight:800;
                margin-top:12px;
            }

            @media(max-width:600px) {

                .cc-comparativo-grid {
                    grid-template-columns:1fr;
                    gap:10px;
                }

                .cc-comparativo-card {
                    padding:14px;
                }

                .cc-comparativo-card strong {
                    font-size:18px;
                }

            }

        </style>

        <h3>📊 Comparativo mensual de cartera</h3>

        <div class="cc-comparativo-grid">

            ${filas.map(fila => `

                <div class="cc-comparativo-card">

                    <small>${fila.nombre}</small>

                    <strong>${fila.actual}</strong>

                    <div class="cc-comparativo-detalle">
                        <span>Mes anterior</span>
                        <b>${fila.anterior}</b>
                    </div>

                    <div class="cc-comparativo-variacion"
                        style="color:${
                            fila.variacion === "Sin histórico"
                                ? "#64748b"
                                : fila.variacion.startsWith("-")
                                    ? "#DC2626"
                                    : "#16A34A"
                        }">

                        Variación: ${fila.variacion}

                    </div>

                </div>

            `).join("")}

        </div>

        <style>
            .cc-riesgo-wrap{width:100%;max-width:100%;overflow-x:auto;-webkit-overflow-scrolling:touch;margin-top:8px;}
            .cc-riesgo-tabla{width:100%;border-collapse:collapse;table-layout:fixed;font-size:12px;}
            .cc-riesgo-tabla th,.cc-riesgo-tabla td{padding:7px 6px;overflow-wrap:anywhere;}
            .cc-riesgo-tabla th{background:#123B63;color:#fff;font-size:10px;line-height:1.2;}
            .cc-riesgo-tabla th:first-child,.cc-riesgo-tabla td:first-child{width:20%;text-align:left;}
            .cc-riesgo-tabla th:not(:first-child),.cc-riesgo-tabla td:not(:first-child){text-align:right;}
            .cc-riesgo-tabla tbody tr{border-bottom:1px solid #E2E8F0;}
            .cc-riesgo-nota{font-size:10px;color:#64748B;margin-top:6px;line-height:1.35;}

            /* Tabla de repagos por asesor: compacta y adaptable */
            .cc-repagos-wrap{width:100%;max-width:100%;overflow-x:auto;-webkit-overflow-scrolling:touch;margin-top:6px;}
            .cc-repagos-titulo{font-size:16px;line-height:1.25;margin-bottom:8px;}
            .cc-repagos-tabla{width:100%;table-layout:fixed;border-collapse:collapse;font-size:11px;}
            .cc-repagos-tabla th{background:#123B63;color:#fff;padding:7px 4px;font-size:10px;line-height:1.15;text-align:center;overflow-wrap:anywhere;}
            .cc-repagos-tabla td{padding:7px 4px;border-bottom:1px solid #D9E0E7;line-height:1.2;overflow-wrap:anywhere;}
            .cc-repagos-tabla th:nth-child(1),.cc-repagos-tabla td:nth-child(1){width:13%;text-align:left;}
            .cc-repagos-tabla th:nth-child(2),.cc-repagos-tabla td:nth-child(2){width:14%;}
            .cc-repagos-tabla th:nth-child(3),.cc-repagos-tabla td:nth-child(3){width:17%;}
            .cc-repagos-tabla th:nth-child(4),.cc-repagos-tabla td:nth-child(4){width:12%;}
            .cc-repagos-tabla th:nth-child(5),.cc-repagos-tabla td:nth-child(5){width:10%;}
            .cc-repagos-tabla th:nth-child(6),.cc-repagos-tabla td:nth-child(6){width:17%;}
            .cc-repagos-tabla th:nth-child(7),.cc-repagos-tabla td:nth-child(7){width:8%;text-align:center;}
            .cc-repagos-tabla tbody tr:last-child{background:#E8F0F7;font-weight:700;border-top:2px solid #123B63;}

            @media(max-width:600px){
                .cc-repagos-titulo{font-size:12px!important;line-height:1.2;margin-top:14px!important;margin-bottom:6px!important;}
                .cc-repagos-wrap{overflow-x:hidden;}
                .cc-repagos-tabla{font-size:7px;table-layout:fixed;}
                .cc-repagos-tabla th{font-size:6.5px;padding:5px 1px;line-height:1.1;letter-spacing:-.15px;}
                .cc-repagos-tabla td{font-size:7px;padding:5px 1px;line-height:1.15;letter-spacing:-.15px;}
                .cc-repagos-tabla th:nth-child(1),.cc-repagos-tabla td:nth-child(1){width:12%;}
                .cc-repagos-tabla th:nth-child(2),.cc-repagos-tabla td:nth-child(2){width:15%;}
                .cc-repagos-tabla th:nth-child(3),.cc-repagos-tabla td:nth-child(3){width:18%;}
                .cc-repagos-tabla th:nth-child(4),.cc-repagos-tabla td:nth-child(4){width:11%;}
                .cc-repagos-tabla th:nth-child(5),.cc-repagos-tabla td:nth-child(5){width:9%;}
                .cc-repagos-tabla th:nth-child(6),.cc-repagos-tabla td:nth-child(6){width:19%;}
                .cc-repagos-tabla th:nth-child(7),.cc-repagos-tabla td:nth-child(7){width:8%;}
                .cc-repagos-tabla .cc-repagos-asesor{font-size:6.8px;font-weight:700;}
            }

            @media(max-width:600px){
                .cc-riesgo-titulo{font-size:12px!important;line-height:1.25;margin-top:14px!important;margin-bottom:6px!important;}
                .cc-riesgo-tabla{font-size:8px;}
                .cc-riesgo-tabla th{font-size:7px;padding:5px 2px;letter-spacing:-.1px;}
                .cc-riesgo-tabla td{padding:5px 2px;line-height:1.2;}
                .cc-riesgo-tabla th:first-child,.cc-riesgo-tabla td:first-child{width:17%;}
                .cc-riesgo-tabla th:nth-child(2),.cc-riesgo-tabla td:nth-child(2){width:20%;}
                .cc-riesgo-tabla th:nth-child(3),.cc-riesgo-tabla td:nth-child(3){width:14%;}
                .cc-riesgo-tabla th:nth-child(4),.cc-riesgo-tabla td:nth-child(4){width:25%;}
                .cc-riesgo-tabla th:nth-child(5),.cc-riesgo-tabla td:nth-child(5){width:24%;}
                .cc-riesgo-nota{font-size:8px;line-height:1.25;margin-top:5px;}
            }
        </style>
        <h3 class="cc-riesgo-titulo" style="margin-top:24px;">📊 Saldo de capital por clasificación de riesgo · comparativo mensual</h3>
        <div class="cc-riesgo-wrap">
            <table class="cc-riesgo-tabla">
                <thead><tr>
                    <th>CLASIFICACIÓN SBS</th>
                    <th>SALDO ACTUAL</th>
                    <th>PARTICIPACIÓN</th>
                    <th>MES ANTERIOR</th>
                    <th>VARIACIÓN</th>
                </tr></thead>
                <tbody>
                ${["NORMAL","CPP","DEFICIENTE","DUDOSO","PERDIDA"].map(cat => {
                    const actualValor = Number(actual.saldoPorClasificacion?.[cat] || 0);
                    const anteriorValor = anterior && anterior.saldoPorClasificacion
                        ? Number(anterior.saldoPorClasificacion[cat] || 0) : null;
                    const diferencia = anteriorValor === null ? null : actualValor - anteriorValor;
                    const participacion = Number(actual.carteraActual || 0) > 0
                        ? (actualValor / Number(actual.carteraActual)) * 100 : 0;
                    return `<tr>
                        <td style="font-weight:700;">${cat === "PERDIDA" ? "PÉRDIDA" : cat}</td>
                        <td>${formatoSoles(actualValor)}</td>
                        <td>${participacion.toFixed(2)}%</td>
                        <td>${anteriorValor === null ? "Sin histórico" : formatoSoles(anteriorValor)}</td>
                        <td style="font-weight:700;color:${diferencia === null ? "#64748B" : diferencia > 0 ? "#DC2626" : diferencia < 0 ? "#15803D" : "#64748B"};">${diferencia === null ? "Sin histórico" : (diferencia > 0 ? "+" : "") + formatoSoles(diferencia)}</td>
                    </tr>`;
                }).join("")}
                <tr style="background:#E8F0F7;font-weight:800;">
                    <td>TOTAL CARTERA</td>
                    <td>${formatoSoles(actual.carteraActual)}</td>
                    <td>100.00%</td>
                    <td>${anterior ? formatoSoles(anterior.carteraActual) : "Sin histórico"}</td>
                    <td>${anterior ? (Number(actual.carteraActual || 0) - Number(anterior.carteraActual || 0) >= 0 ? "+" : "") + formatoSoles(Number(actual.carteraActual || 0) - Number(anterior.carteraActual || 0)) : "Sin histórico"}</td>
                </tr>
                </tbody>
            </table>
        </div>
        <p class="cc-riesgo-nota">La clasificación se toma de la columna “Clasificacion SBS” de DATA GENERAL (NORMAL, CPP, DEFICIENTE, DUDOSO y PÉRDIDA). La participación se calcula sobre el saldo total actual. Para cierres anteriores sin desglose guardado aparecerá “Sin histórico”.</p>

    `;
}



function cargarHistoricoCrecimientoCartera() {

    const contenedor = document.getElementById(
        "historicoCrecimientoCartera"
    );

    if (!contenedor || typeof db === "undefined") return;

    contenedor.innerHTML = "Consultando histórico...";

    db.ref("historicoCrecimientoCartera")
        .once("value")
        .then(snapshot => {

            if (!snapshot.exists()) {
                contenedor.innerHTML = `
                    <h3>📚 Histórico de cierres</h3>
                    <div class="cc-historico-vacio">
                        <strong>📊 Aún no hay cierres mensuales</strong>
                        <p>Guarda tu primer cierre mensual para comenzar a visualizar la evolución de cartera.</p>
                    </div>
                `;
                return;
            }

            const registros = Object.values(snapshot.val())
                .filter(r => r && r.periodo)
                .sort((a, b) =>
                    a.periodo.localeCompare(b.periodo)
                );

            const soles = valor =>
                Number(valor || 0).toLocaleString("es-PE", {
                    style: "currency",
                    currency: "PEN"
                });

            const compacto = valor =>
                "S/ " + Number(valor || 0).toLocaleString(
                    "es-PE",
                    {
                        notation: "compact",
                        maximumFractionDigits: 1
                    }
                );

            const etiquetaMes = periodo => {
                const partes = periodo.split("-");
                return partes[1] + "/" + partes[0].slice(2);
            };

            // ==================================
            // GRAFICO LINEAL DE CARTERA
            // ==================================

            function graficoCartera() {

                const valores = registros.map(r =>
                    Number(r.carteraActual || 0)
                );

                const ancho = 900;
                const alto = 270;

                const izq = 85;
                const der = 25;
                const arriba = 25;
                const abajo = 55;

                const anchoUtil = ancho - izq - der;
                const altoUtil = alto - arriba - abajo;

                let minimo = Math.min(...valores);
                let maximo = Math.max(...valores);

                const rango = maximo - minimo || maximo * 0.2 || 1;

                minimo = Math.max(0, minimo - rango * 0.15);
                maximo = maximo + rango * 0.15;

                const x = i =>
                    registros.length === 1
                    ? izq + anchoUtil / 2
                    : izq + i * anchoUtil /
                        (registros.length - 1);

                const y = valor =>
                    arriba + altoUtil -
                    ((valor - minimo) / (maximo - minimo)) *
                    altoUtil;

                const puntos = valores.map((v, i) =>
                    `${x(i)},${y(v)}`
                ).join(" ");

                let lineas = "";

                for (let i = 0; i <= 4; i++) {

                    const valor =
                        minimo + (maximo - minimo) * i / 4;

                    const py = y(valor);

                    lineas += `
                        <line
                            x1="${izq}" y1="${py}"
                            x2="${ancho - der}" y2="${py}"
                            stroke="#E5EAF0"
                            stroke-dasharray="4 4"
                        />

                        <text
                            x="${izq - 10}" y="${py + 4}"
                            text-anchor="end"
                            font-size="12"
                            fill="#64748B"
                        >${compacto(valor)}</text>
                    `;
                }

                return `
                    <div class="cc-chart-card">

                        <h4>📈 Evolución de cartera total</h4>

                        <div class="cc-chart-wrap">

                            <svg
                                viewBox="0 0 ${ancho} ${alto}"
                                class="cc-chart-svg"
                                role="img"
                                aria-label="Evolución histórica de cartera total"
                            >

                                ${lineas}

                                <polyline
                                    points="${puntos}"
                                    fill="none"
                                    stroke="#123B63"
                                    stroke-width="4"
                                    stroke-linejoin="round"
                                    stroke-linecap="round"
                                />

                                ${valores.map((v, i) => `
                                    <circle
                                        cx="${x(i)}"
                                        cy="${y(v)}"
                                        r="6"
                                        fill="#159653"
                                        stroke="#FFFFFF"
                                        stroke-width="2"
                                    >
                                        <title>
                                            ${registros[i].periodo}:
                                            ${soles(v)}
                                        </title>
                                    </circle>
                                `).join("")}

                                ${registros.map((r, i) => `
                                    <text
                                        x="${x(i)}"
                                        y="${alto - 20}"
                                        text-anchor="middle"
                                        font-size="12"
                                        fill="#64748B"
                                    >${etiquetaMes(r.periodo)}</text>
                                `).join("")}

                            </svg>

                        </div>

                    </div>
                `;
            }

            // ==================================
            // GRAFICO DE MOVIMIENTOS
            // ==================================

            function graficoMovimientos() {

                const ancho = 900;
                const alto = 290;

                const izq = 85;
                const der = 25;
                const arriba = 25;
                const abajo = 55;

                const valores = registros.flatMap(r => [
                    Number(r.desembolsos || 0),
                    Number(r.amortizaciones || 0),
                    Number(r.crecimientoNeto || 0)
                ]);

                let minimo = Math.min(0, ...valores);
                let maximo = Math.max(0, ...valores);

                if (minimo === maximo) maximo = 1;

                const rango = maximo - minimo;

                minimo -= rango * 0.12;
                maximo += rango * 0.12;

                const altoUtil = alto - arriba - abajo;
                const anchoUtil = ancho - izq - der;

                const y = valor =>
                    arriba + altoUtil -
                    ((valor - minimo) / (maximo - minimo)) *
                    altoUtil;

                const espacio = anchoUtil / registros.length;
                const grupo = Math.min(espacio * 0.72, 65);
                const barra = Math.min(18, grupo / 3.5);

                const series = [
                    { campo: "desembolsos", color: "#2563EB" },
                    { campo: "amortizaciones", color: "#F59E0B" },
                    { campo: "crecimientoNeto", color: "#16A34A" }
                ];

                let barras = "";

                registros.forEach((r, i) => {

                    const centro = izq + espacio * (i + 0.5);

                    series.forEach((serie, j) => {

                        const valor = Number(r[serie.campo] || 0);

                        const py = y(valor);
                        const cero = y(0);

                        const x = centro -
                            grupo / 2 +
                            j * barra * 1.15;

                        barras += `
                            <rect
                                x="${x}"
                                y="${Math.min(py, cero)}"
                                width="${barra}"
                                height="${Math.max(2, Math.abs(cero - py))}"
                                rx="3"
                                fill="${serie.color}"
                            >
                                <title>
                                    ${r.periodo} -
                                    ${serie.campo}: ${soles(valor)}
                                </title>
                            </rect>
                        `;
                    });

                    barras += `
                        <text
                            x="${centro}"
                            y="${alto - 20}"
                            text-anchor="middle"
                            font-size="12"
                            fill="#64748B"
                        >${etiquetaMes(r.periodo)}</text>
                    `;
                });

                let guias = "";

                for (let i = 0; i <= 4; i++) {

                    const valor =
                        minimo + (maximo - minimo) * i / 4;

                    const py = y(valor);

                    guias += `
                        <line
                            x1="${izq}" y1="${py}"
                            x2="${ancho - der}" y2="${py}"
                            stroke="#E5EAF0"
                            stroke-dasharray="4 4"
                        />

                        <text
                            x="${izq - 10}" y="${py + 4}"
                            text-anchor="end"
                            font-size="12"
                            fill="#64748B"
                        >${compacto(valor)}</text>
                    `;
                }

                return `
                    <div class="cc-chart-card">

                        <h4>📊 Desembolsos y amortizaciones</h4>

                        <div class="cc-chart-leyenda">
                            <span><i style="background:#2563EB"></i> Desembolsos</span>
                            <span><i style="background:#F59E0B"></i> Amortizaciones</span>
                            <span><i style="background:#16A34A"></i> Crecimiento neto</span>
                        </div>

                        <div class="cc-chart-wrap">

                            <svg
                                viewBox="0 0 ${ancho} ${alto}"
                                class="cc-chart-svg"
                                role="img"
                                aria-label="Histórico de movimientos mensuales"
                            >

                                ${guias}
                                ${barras}

                            </svg>

                        </div>

                    </div>
                `;
            }

            // ==================================
            // MOSTRAR HISTORICO Y GRAFICOS
            // ==================================

            contenedor.innerHTML = `

                <h3>📚 Histórico de cierres de cartera</h3>

                <div class="cc-historico-resumen">
                    <strong>${registros.length}</strong>
                    <span>cierres mensuales registrados</span>
                </div>

                <h4 class="cc-historico-subtitulo">
                    📅 Detalle de cierres mensuales
                </h4>

                <div class="cc-historico-lista">

                    ${[...registros].reverse().map(r => `

                        <div class="cc-historico-card">

                            <div class="cc-historico-titulo">
                                <strong>📅 ${r.periodo}</strong>
                                <span>Cierre mensual</span>
                            </div>

                            <div class="cc-historico-datos">

                                <div>
                                    <small>Cartera total</small>
                                    <strong>${soles(r.carteraActual)}</strong>
                                </div>

                                <div>
                                    <small>Desembolsos</small>
                                    <strong>${soles(r.desembolsos)}</strong>
                                </div>

                                <div>
                                    <small>Amortizaciones</small>
                                    <strong>${soles(r.amortizaciones)}</strong>
                                </div>

                                <div>
                                    <small>Crecimiento neto</small>
                                    <strong class="${
                                        Number(r.crecimientoNeto) >= 0
                                        ? "cc-positivo"
                                        : "cc-negativo"
                                    }">
                                        ${soles(r.crecimientoNeto)}
                                    </strong>
                                </div>

                                <div class="cc-historico-mora">
                                    <small>Mora PAR > 30 días</small>
                                    <strong>${Number(r.par30 || 0).toFixed(2)}%</strong>
                                </div>

                            </div>

                        </div>

                    `).join("")}

                </div>
            `;

        })
        .catch(error => {

            console.error("Error al recuperar histórico:", error);

            contenedor.innerHTML =
                "No se pudo recuperar el histórico de cierres.";

        });
}



// ==========================================
// RESTAURAR ESTADO PROVISIONAL DESDE FIREBASE
// ==========================================

function restaurarEstadoCrecimientoCartera() {

    if (typeof db === "undefined") return;

    return db.ref("estadoCrecimientoCartera")
        .once("value")
        .then(snapshot => {

            if (!snapshot.exists()) return;

            const estado = snapshot.val();

            datosCarteraCrecimiento =
                (estado.datosCartera || []).map(r => ({
                    ...r,
                    fecha: new Date(r.fecha)
                }));

            datosAmortizaciones =
                (estado.datosAmortizaciones || []).map(r => ({
                    ...r,
                    fecha: new Date(r.fecha)
                }));

            resultadoCierreCrecimiento = estado.resultado || null;

            if (datosCarteraCrecimiento.length) {
                document.getElementById("estadoExcelCartera").innerText =
                    "Trabajo recuperado: " +
                    datosCarteraCrecimiento.length + " registros.";
            }

            if (datosAmortizaciones.length) {
                document.getElementById("estadoExcelAmortizaciones").innerText =
                    "Trabajo recuperado: " +
                    datosAmortizaciones.length + " registros.";
            }

            if (resultadoCierreCrecimiento) {

                procesarCrecimientoCartera();

                console.log("Trabajo provisional restaurado.");
            }

        })
        .catch(error => {
            console.error("Error restaurando trabajo:", error);
        });
}
