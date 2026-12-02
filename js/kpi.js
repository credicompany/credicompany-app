/* ================================================================
   CREDICOMPANY E.I.R.L. — MÓDULO ÚNICO KPI GERENCIAL + FINANCIERO
   Consolidación de los dos archivos KPI adjuntados el 02/12/2026.
   Optimización segura: índice en caché para resolver encabezados repetidos.

   ORDEN DEL MÓDULO
   01. Configuración general
   02. Utilidades compartidas
   03. Estilos
   04. KPI Gerencial (producción, metas, clientes y ranking)
   05. Desembolsos y bonos
   06. KPI de Cobranza
   07. KPI de Reducción de Mora 31+
   08. Modal de clientes morosos
   09. Histórico mensual
   10. Sincronización Firebase
   11. KPI Financiero
   12. Carga de Excel e inicialización

   Dependencias esperadas por la aplicación: XLSX y db (Firebase).
   Este archivo conserva la estructura funcional del módulo unificado
   más reciente; no requiere cambios en el HTML principal.
   ================================================================ */

// ======================================================
// KPI CREDICOMPANY · MÓDULO UNIFICADO Y OPTIMIZADO
// Requiere (globales de tu app): XLSX y db (Firebase Realtime Database)
// ------------------------------------------------------
//  1. Configuración        7. KPI Reducción de mora 31+
//  2. Utilidades           8. Modal de clientes morosos
//  3. Estilos (una vez)    9. Histórico mensual
//  4. KPI Gerencial       10. Firebase gerencial / financiero
//  5. Desembolsos/Bonos   11. KPI Financiero
//  6. KPI Cobranza        12. Cargas de Excel e inicio
// ======================================================

// ======================================================
// 1. CONFIGURACIÓN
// ======================================================
const KPI_CFG = {
    EXCLUIDOS: ["ADMIN", "OPERACIONES", "SLOPEZ"],
    COBRANZA_USER: "SLOPEZ",
    MORA31: { META_MENSUAL: 3000, META_SEMANAL: 750, BONO_SEMANAL: 250, BONO_MENSUAL: 800 },
    COBRANZA_DEFAULT: { metaSaldo: 3000, metaOper: 5, saldoIni: 88245, operIni: 70 },
    // Si el nombre del asesor en el Excel CONTIENE el fragmento, se usa la clave del usuario.
    ALIAS: [["BENITES", "EBENITES"], ["TLEON", "TLEON"], ["LEON", "TLEON"],
            ["BHUERTA", "BHUERTA"], ["HUERTA", "BHUERTA"], ["SLOPEZ", "SLOPEZ"], ["LOPEZ", "SLOPEZ"]],
    MESES: ["ENERO", "FEBRERO", "MARZO", "ABRIL", "MAYO", "JUNIO", "JULIO", "AGOSTO",
            "SEPTIEMBRE", "OCTUBRE", "NOVIEMBRE", "DICIEMBRE"]
};

// ======================================================
// 2. UTILIDADES (una sola versión para todo el módulo)
// ======================================================
const KU = {
    norm(v) {
        return String(v ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
            .replace(/\s+/g, " ").trim().toUpperCase();
    },
    key(v) { return KU.norm(v).replace(/[^A-Z0-9]/g, ""); },
    esc(v) {
        return String(v ?? "").replace(/[&<>"']/g, c =>
            ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    },
    // Convierte "S/ 1,805.00", "1.805,50", "12%" o números a Number
    num(v) {
        if (typeof v === "number") return isFinite(v) ? v : 0;
        let s = String(v ?? "").replace(/S\/\.?/gi, "").replace(/[%\s]/g, "");
        if (!s) return 0;
        if (s.includes(",") && s.includes(".")) {
            s = s.lastIndexOf(",") > s.lastIndexOf(".")
                ? s.replace(/\./g, "").replace(",", ".")
                : s.replace(/,/g, "");
        } else if (s.includes(",")) {
            s = /^-?\d{1,3}(,\d{3})+$/.test(s) ? s.replace(/,/g, "") : s.replace(",", ".");
        }
        const n = Number(s.replace(/[^0-9.\-]/g, ""));
        return isFinite(n) ? n : 0;
    },
    // Acepta Date, serial de Excel, dd/mm/aaaa, aaaa-mm-dd. Devuelve Date UTC o null.
    fecha(v) {
        if (v instanceof Date) {
            return isNaN(v) ? null : new Date(Date.UTC(v.getUTCFullYear(), v.getUTCMonth(), v.getUTCDate()));
        }
        if (typeof v === "number") {
            return isFinite(v) && v > 20000 ? new Date(Date.UTC(1899, 11, 30) + Math.floor(v) * 864e5) : null;
        }
        const t = String(v ?? "").trim();
        if (!t) return null;
        let m = t.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
        if (m) return new Date(Date.UTC(+m[3], +m[2] - 1, +m[1]));
        m = t.match(/^(\d{4})-(\d{2})-(\d{2})/);
        if (m) return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
        if (/^\d+(\.\d+)?$/.test(t)) return KU.fecha(Number(t));
        const d = new Date(t);
        return isNaN(d) ? null : new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    },
    fkey(d) { // Date UTC -> "aaaa-mm-dd"
        return d.getUTCFullYear() + "-" + String(d.getUTCMonth() + 1).padStart(2, "0") + "-" + String(d.getUTCDate()).padStart(2, "0");
    },
    hoy() { // fecha local de hoy -> "aaaa-mm-dd"
        const d = new Date();
        return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    },
    ls(k, def) {
        try {
            const r = localStorage.getItem(k);
            if (r === null || r === "") return def;
            const p = JSON.parse(r);
            return p ?? def;
        } catch (e) { return def; }
    },
    lsSet(k, v) {
        try { localStorage.setItem(k, typeof v === "string" ? v : JSON.stringify(v)); return true; }
        catch (e) { console.error("localStorage lleno o bloqueado:", k, e); return false; }
    },
    // Clave única de asesor (sin tildes/espacios, en mayúsculas, con alias)
    asesor(v) {
        const k = KU.key(v);
        for (const [frag, clave] of KPI_CFG.ALIAS) if (k.includes(frag)) return clave;
        return k;
    },
    // Índice reutilizable de encabezados: evita normalizar y recorrer columnas
    // en cada celda/fila de DATA GENERAL. Se limita la caché para evitar crecimiento.
    _columnasCache: new Map(),
    col(fila, nombres) {
        if (!fila || typeof fila !== "object") return null;
        const ks = Object.keys(fila);
        const firma = ks.join("\u001f");
        let indice = KU._columnasCache.get(firma);
        if (!indice) {
            indice = new Map();
            for (const k of ks) {
                const normalizada = KU.key(k);
                if (!indice.has(normalizada)) indice.set(normalizada, k);
            }
            if (KU._columnasCache.size >= 100) KU._columnasCache.clear();
            KU._columnasCache.set(firma, indice);
        }
        for (const n of nombres) {
            const k = indice.get(KU.key(n));
            if (k !== undefined) return k;
        }
        return null;
    },
    campo(fila, nombres, def = "") {
        const k = KU.col(fila, nombres);
        return k === null ? def : fila[k];
    },
    money(v, d = 2) {
        return Number(v || 0).toLocaleString("es-PE", { minimumFractionDigits: d, maximumFractionDigits: d });
    }
};

const KPI_COLS = {
    asesor: ["Asesor(a)", "Asesor", "Asesor de crédito", "Asesor Crédito", "Usuario"],
    dias: ["Dias de retraso", "Días de retraso", "Dias atraso", "Días atraso", "Dias de mora", "Días de mora", "Atraso"],
    saldo: ["Saldo Capital", "Saldo Capital Vigente", "MN Deuda Directa Vigente", "Deuda Directa Vigente"],
    cliente: ["Cod Cliente", "COD CLIENTE", "DNI", "Documento", "N° Documento", "Nº Documento", "DNI Cliente"]
};

function kpiMesCoincide(texto, mes) {
    const n = KU.norm(texto);
    return n.includes(mes) || (mes === "SEPTIEMBRE" && n.includes("SETIEMBRE"));
}

function kpiColMes(meta, tipo, mes) {
    const t = KU.norm(tipo);
    return Object.keys(meta || {}).find(c => KU.norm(c).includes(t) && kpiMesCoincide(c, mes));
}

// Detecta en METAS la última columna "CLIENTES <MES>"
function kpiDetectarMesClientes(metas) {
    let mejor = null;
    Object.keys((metas && metas[0]) || {}).forEach(col => {
        const n = KU.norm(col);
        if (!n.includes("CLIENTES") || n.includes("META")) return;
        KPI_CFG.MESES.forEach((mes, i) => {
            if (kpiMesCoincide(n, mes) && (!mejor || i > mejor.indice)) mejor = { columna: col, mes, indice: i };
        });
    });
    return mejor;
}

// FIX 7: el rol se evalúa al mostrar, no al generar (el HTML se comparte por Firebase)
function kpiEsAdmin() {
    const cand = [window.asesor, window.usuarioActual, window.usuarioLogueado,
        localStorage.getItem("usuarioActual"), localStorage.getItem("usuarioActivo"),
        localStorage.getItem("usuario"), localStorage.getItem("user"), localStorage.getItem("asesor")];
    return cand.some(v => {
        if (!v) return false;
        let s = v;
        if (typeof v === "string") { try { const o = JSON.parse(v); if (o && typeof o === "object") s = o; } catch (e) {} }
        if (typeof s === "object") s = s.user || s.usuario || s.nombre || "";
        return String(s).trim().toLowerCase() === "admin";
    });
}

function kpiAplicarPermisos() {
    const adm = kpiEsAdmin();
    document.querySelectorAll(".kpi-solo-admin").forEach(e => { e.style.display = adm ? "flex" : "none"; });
}

// ======================================================
// 3. ESTILOS (se inyectan UNA vez; ya no viajan en cada render)
// ======================================================
function kpiInyectarEstilos() {
    if (document.getElementById("kpiEstilosGlobales")) return;
    const st = document.createElement("style");
    st.id = "kpiEstilosGlobales";
    st.textContent = `
/* ---- Tarjetas de asesores ---- */
#tarjetasMetasAsesores{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;margin-bottom:12px}
.tarjeta-meta-asesor{display:flex;align-items:center;gap:10px;padding:10px;background:#fff;border:1px solid #DCE5ED;border-radius:12px;box-shadow:0 2px 6px rgba(18,63,99,.06)}
.tarjeta-meta-foto{width:55px;height:55px;min-width:55px;border-radius:50%;overflow:hidden;background:#123F63;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:18px}
.tarjeta-meta-foto img{width:100%;height:100%;object-fit:cover}
.tarjeta-meta-info{flex:1;min-width:0}
.tarjeta-meta-nombre{font-size:12px;font-weight:800;color:#123F63}
.tarjeta-meta-avance{font-size:17px;font-weight:900;color:#159447;margin-top:3px}
.tarjeta-meta-meta{font-size:10px;color:#64748B}
.tarjeta-meta-barra{height:6px;background:#E5E7EB;border-radius:10px;overflow:hidden;margin-top:6px}
.tarjeta-meta-barra div{height:100%;border-radius:10px}
.tarjeta-meta-porcentaje{font-size:9px;color:#64748B;margin-top:3px}

/* ---- Resumen gerencial ---- */
.kr-head{text-align:center;margin-bottom:18px}
.kr-titulo{font-size:26px;font-weight:800;color:#123F63;letter-spacing:.3px}
.kr-sub{font-size:13px;color:#657789;margin-top:4px}
.kr-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px}
.kr-card{background:#fff;border:1px solid #DCE4EC;border-top:4px solid var(--c,#123F63);border-radius:12px;padding:14px;text-align:center;box-shadow:0 3px 10px rgba(18,63,99,.07);min-width:0}
.kr-ico{font-size:23px}
.kr-lab{font-size:12px;color:#657789;margin-top:3px}
.kr-val{font-size:25px;font-weight:800;color:#172B3A;margin-top:3px}
.kr-nota{font-size:11px;color:#657789;margin-top:3px}
.kr-barra-wrap{background:#F6F8FA;border:1px solid #DCE4EC;border-radius:12px;padding:13px;margin-top:12px}
.kr-barra-top{display:flex;justify-content:space-between;font-size:12px;font-weight:700;margin-bottom:7px}
.kr-barra{width:100%;height:10px;background:#DCE4EC;border-radius:20px;overflow:hidden}
.kr-barra>div{height:100%;border-radius:20px}
.kr-barra-pie{display:flex;justify-content:space-between;margin-top:6px;font-size:11px;color:#657789}
.kr-lider{background:#fff;border-left:5px solid #123F63;color:#243746;padding:12px;border-radius:12px;margin:12px 0}
@media(max-width:768px){
 .kr-titulo{font-size:17px;line-height:1.25}.kr-sub{font-size:10px}.kr-head{margin-bottom:10px}
 .kr-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}
 .kr-card{padding:8px 5px;border-radius:9px}.kr-ico{font-size:19px}.kr-lab{font-size:10px;line-height:1.2}
 .kr-val{font-size:17px;overflow-wrap:anywhere;line-height:1.2}.kr-nota{font-size:9px}
 #tarjetasMetasAsesores{grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
 .tarjeta-meta-asesor{padding:6px;gap:6px}.tarjeta-meta-foto{width:38px;height:38px;min-width:38px;font-size:13px}
 .tarjeta-meta-nombre{font-size:10px}.tarjeta-meta-avance{font-size:13px}.tarjeta-meta-meta{font-size:8px}
}

/* ---- KPI por asesor ---- */
.kpi-asesor-card{background:#fff;border:1px solid #DCE5ED;border-radius:10px;padding:6px;margin-top:5px;box-shadow:0 2px 7px rgba(18,63,99,.05)}
.kpi-asesor-head{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:8px}
.kpi-asesor-titulo{margin:0;color:#123F63;font-size:14px;font-weight:800;letter-spacing:.3px;text-align:center}
.kpi-solo-admin{display:none;align-items:center;gap:8px;flex-wrap:wrap}
.kpi-btn{background:#123F63;color:#fff;border:0;padding:9px 12px;border-radius:6px;font-weight:700;cursor:pointer}
.kpi-btn.sec{background:#EAF1F6;color:#123F63;border:1px solid #CCD6DF}
.kpi-select{padding:9px;border:1px solid #CCD6DF;border-radius:6px;font-weight:600}
.kpi-asesor-scroll{width:100%;overflow-x:auto;overflow-y:hidden;-webkit-overflow-scrolling:touch;padding-bottom:5px}
.kpi-asesor-table{width:100%;min-width:1450px;border-collapse:collapse;text-align:center;color:#263746;font-variant-numeric:tabular-nums}
.kpi-asesor-table th{background:#123F63;color:#fff;padding:4px;font-size:9px;line-height:1.15;font-weight:750;vertical-align:middle;border-right:1px solid rgba(255,255,255,.12);border-bottom:2px solid #0B2E4A}
.kpi-asesor-table td{padding:4px;font-size:10px;line-height:1.15;white-space:nowrap;vertical-align:middle;border-bottom:1px solid #E8EDF2;background:#fff}
.kpi-asesor-table tbody tr:nth-child(even):not(.kpi-total-row) td{background:#F7F9FB}
.kpi-asesor-table tbody tr:hover:not(.kpi-total-row) td{background:#EEF4F8}
.kpi-asesor-table th:first-child,.kpi-asesor-table td:first-child{position:sticky;left:0;z-index:2;min-width:90px;box-shadow:2px 0 4px rgba(0,0,0,.08)}
.kpi-asesor-table th:first-child{z-index:5;background:#123F63}
.kpi-asesor-table .kpi-total-row td{padding:9px 7px;font-size:14px;font-weight:900;background:#EAF1F6;border-top:2px solid #123F63;border-bottom:0}
.kpi-asesor-table .kpi-total-row td:first-child{color:#123F63;font-size:15px;line-height:1.1;z-index:3}
.kpi-mora{font-weight:700;cursor:pointer;text-decoration:underline;text-underline-offset:3px}
@media(max-width:768px){
 .kpi-asesor-card{padding:5px;margin:4px;border-radius:8px}
 .kpi-asesor-titulo{font-size:12px}
 .kpi-btn,.kpi-select{height:32px;padding:4px 8px;font-size:11px}
 .kpi-asesor-table{width:max-content;min-width:100%}
 .kpi-asesor-table th{font-size:6.5px;padding:3px 2px;line-height:1}
 .kpi-asesor-table td{font-size:7px;padding:2px 3px;line-height:1.05}
 .kpi-asesor-table .kpi-total-row td{font-size:8px;padding:3px}
}

/* ---- KPI Cobranza ---- */
.cob-box{margin-top:6px;padding:8px;border-radius:10px;background:#fff;border:1px solid #DCE5ED;box-shadow:0 1px 4px rgba(0,0,0,.04);box-sizing:border-box;width:100%}
.cob-header{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:5px;margin-bottom:8px}
.cob-titulo{margin:0;color:#123F63;font-size:13px;font-weight:700;line-height:1.2}
.cob-subtitulo{margin-top:2px;color:#64748B;font-size:9px}
.cob-badge{background:#FEE2E2;color:#991B1B;padding:3px 6px;border-radius:20px;font-size:8px;font-weight:700;white-space:nowrap}
.cob-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}
.cob-card{min-width:0;padding:6px;border-radius:7px;box-sizing:border-box;overflow:hidden;border:1px solid}
.cob-label{font-size:8px;line-height:1.15;color:#64748B}
.cob-value{font-size:11px;font-weight:700;line-height:1.15;margin-top:2px;white-space:nowrap;overflow:hidden;display:block}
.cob-prog{margin-top:7px}
.cob-prog-t{display:flex;justify-content:space-between;gap:4px;font-size:8px;font-weight:600;margin-bottom:3px}
.cob-barra{height:4px;background:#E5E7EB;border-radius:20px;overflow:hidden}
.cob-barra>div{height:100%;border-radius:20px;transition:width .3s}
.cob-base{margin-top:7px;padding:6px;background:#F8FAFC;border-radius:7px;color:#64748B;font-size:8px;line-height:1.25}
.aviso-kpi{margin-top:18px;padding:16px;border-radius:14px;background:#FFF7ED;border:1px solid #FED7AA;color:#9A3412}

/* ---- KPI Reducción de mora 31+ ---- */
.m31{width:100%;margin-top:8px;background:#fff;border:1px solid #D8E3EF;border-radius:8px;overflow:hidden;box-sizing:border-box}
.m31-head{padding:8px 10px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:5px}
.m31-t{font-size:13px;font-weight:800;color:#173F67}.m31-s{font-size:9px;color:#64748B}
.m31-scroll{width:100%;overflow-x:auto;-webkit-overflow-scrolling:touch}
.m31 table{width:100%;min-width:620px;border-collapse:collapse;font-size:10px}
.m31 thead tr{background:#28577D;color:#fff}.m31 th{padding:5px 3px;min-width:45px}
.m31 td{padding:7px 4px;text-align:center;border:1px solid #D6E1EC;color:#173F67}
.m31 .dc{display:none}
.m31-pie{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:3px;padding:6px;background:#F3F6FA;border-top:1px solid #D6E1EC;text-align:center}
.m31-pie small{display:block;font-size:8px;color:#64748B}.m31-pie strong{font-size:10px}
.m31-mes{padding:4px 8px 7px;font-size:9px;color:#64748B;background:#F3F6FA;text-align:center}
@media(max-width:600px){.m31 .dl{display:none}.m31 .dc{display:inline}.m31 table{min-width:520px;font-size:9px}.m31 th,.m31 td{padding:4px 2px}}

/* ---- Cuadro de desembolsos y bonos ---- */
#cuadroDesembolsosAsesor{margin-top:9px;padding:8px;width:100%;box-sizing:border-box;background:#fff;border:1px solid #dbe4ee;border-radius:10px;box-shadow:0 2px 8px rgba(18,59,99,.06)}
#cuadroDesembolsosAsesor h3{text-align:center;color:#123B63;font-size:15px;font-weight:800;margin:2px 0 5px}
#cuadroDesembolsosAsesor .meta{text-align:right;color:#526579;font-size:10px;margin:0 0 6px}
#cuadroDesembolsosAsesor .scroll{width:100%;overflow-x:auto;-webkit-overflow-scrolling:touch}
#cuadroDesembolsosAsesor table{width:100%;min-width:790px;border-collapse:collapse;font-size:10px;color:#17212b}
#cuadroDesembolsosAsesor th{background:#24547b;color:#fff;border:1px solid #d6dee7;padding:6px 4px;text-align:center;font-size:9px}
#cuadroDesembolsosAsesor td{border:1px solid #d6dee7;padding:5px 4px;line-height:1.15}
#cuadroDesembolsosAsesor tbody tr:nth-child(even){background:#f7fafc}
#cuadroDesembolsosAsesor .asesor{color:#123B63;font-weight:800;white-space:nowrap;text-align:center}
#cuadroDesembolsosAsesor .clientes,#cuadroDesembolsosAsesor .operaciones{text-align:center;white-space:nowrap;font-weight:700}
#cuadroDesembolsosAsesor .monto{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}
#cuadroDesembolsosAsesor .total-semana{background:#edf3fb;font-weight:800}
#cuadroDesembolsosAsesor tfoot td{background:#dce6f7;font-weight:800;border-top:2px solid #123B63}
#bonosTarjetasCompactas{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px;margin:7px 0 9px}
.bono-card-compacta{display:flex;align-items:center;gap:7px;padding:6px;border:1px solid #dbe4ee;border-radius:8px;background:#f8fafc;min-width:0;box-sizing:border-box}
.bono-card-compacta.ganado{background:#f0fdf4;border-color:#bbf7d0}
.bono-avatar{width:38px;height:38px;min-width:38px;flex:0 0 38px;border-radius:50%;overflow:hidden;background:#24547b;color:#fff;display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:800}
.bono-avatar img{width:38px;height:38px;object-fit:cover;object-position:center;border-radius:50%;display:block}
.bono-info{min-width:0;flex:1}
.bono-nombre{font-size:8px;font-weight:800;color:#123B63;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bono-monto{font-size:12px;font-weight:900;color:#64748b;margin-top:2px;white-space:nowrap}
.bono-card-compacta.ganado .bono-monto{color:#15803d}
.bono-etiqueta{font-size:7px;color:#64748b;margin-top:1px}
@media(max-width:600px){
 #bonosTarjetasCompactas{grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}
 .bono-card-compacta{padding:5px;gap:5px}
 .bono-avatar,.bono-avatar img{width:34px;height:34px;min-width:34px;flex-basis:34px}
 .bono-nombre,.bono-etiqueta{font-size:7px}.bono-monto{font-size:11px}
 #cuadroDesembolsosAsesor{margin-top:6px;padding:5px;border-radius:8px}
 #cuadroDesembolsosAsesor h3{font-size:12px}#cuadroDesembolsosAsesor .meta{font-size:9px}
 #cuadroDesembolsosAsesor table{min-width:740px;font-size:9px}
 #cuadroDesembolsosAsesor th{font-size:8px;padding:5px 3px}#cuadroDesembolsosAsesor td{padding:4px 3px}
}

/* ---- KPI Financiero ---- */
.fin-nav{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:15px}
.fin-nav .card-resumen{min-height:65px;padding:9px 5px;border-radius:11px;font-size:12px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;box-shadow:0 2px 6px rgba(18,63,99,.06);cursor:pointer}
.fin-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:10px}
.fin-card{background:#fff;color:#243746;border:1px solid #DEE4EA;box-shadow:0 3px 10px rgba(18,63,99,.07);border-radius:12px;text-align:center;min-height:80px;padding:10px;display:flex;flex-direction:column;justify-content:center;align-items:center;box-sizing:border-box}
.fin-card.rojo{background:#FFF7F7;color:#991B1B;border-color:#F1C1C1}
.fin-ico{font-size:22px}.fin-val{font-size:22px;font-weight:800;line-height:1.15}
.fin-duo{display:grid;grid-template-columns:repeat(2,1fr);gap:10px;margin-top:15px}
.fin-duo>div{color:#fff;padding:15px;border-radius:12px;text-align:center}
.fin-fila{background:#fff;padding:12px;margin:6px 0;border-radius:12px;border:1px solid #DEE4EA;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:4px;font-size:14px;box-shadow:0 2px 7px rgba(18,63,99,.06)}
.fin-prod{padding:14px;margin:10px 0;border-radius:12px;box-shadow:0 3px 10px rgba(18,63,99,.07);cursor:pointer;color:#243746;border-left:5px solid}
.fin-h3{text-align:center;color:#000}
@media(max-width:768px){
 .fin-nav{gap:6px;margin-bottom:10px}.fin-nav .card-resumen{min-height:58px;padding:7px 4px;font-size:11px}
 .fin-grid{gap:6px}.fin-card{min-height:62px;padding:6px 4px}.fin-ico{font-size:16px}.fin-val{font-size:16px}
 .fin-duo{gap:6px}.fin-duo>div{padding:8px 5px}
}`;
    document.head.appendChild(st);
}

// ======================================================
// 4. KPI GERENCIAL
// ======================================================

// Tarjetas con foto y avance de meta por asesor
function generarTarjetasAsesores(produccion) {
    const usuarios = KU.ls("usuarios", []);
    const metas = KU.ls("metasKPI", []);
    const filas = Array.isArray(produccion) ? produccion : [];

    const avance = {};
    filas.forEach(f => {
        const k = KU.asesor(f["Asesor(a)"] || "SIN ASESOR");
        avance[k] = (avance[k] || 0) + KU.num(f["Monto Otorgado"]);
    });

    const metaMap = {};
    metas.forEach(m => {
        const k = KU.asesor(m["Asesor (A)"] || m["ASESOR"] || m["Asesor"] || "");
        if (k) metaMap[k] = KU.num(m["COLOCACION"] ?? m["COLOC."] ?? m["META COLOCACION"] ?? m["META COLOCACIÓN"] ?? 0);
    });

    const lista = usuarios
        .map(u => ({ u, nombre: u.user || u.usuario || u.nombre || "" }))
        .map(x => ({ ...x, k: KU.asesor(x.nombre) }))
        .filter(x => x.k && !KPI_CFG.EXCLUIDOS.includes(x.k))
        .map(x => {
            const av = avance[x.k] || 0, meta = metaMap[x.k] || 0;
            return { ...x, av, meta, pct: meta > 0 ? av / meta * 100 : 0 };
        })
        .sort((a, b) => b.av - a.av);

    const html = lista.map(it => {
        const ini = String(it.nombre).split(/\s+/).map(p => p.charAt(0)).join("").substring(0, 2).toUpperCase();
        const foto = it.u.foto ? `<img src="${KU.esc(it.u.foto)}" alt="${KU.esc(it.nombre)}" onerror="this.style.display='none'">` : KU.esc(ini);
        return `
        <div class="tarjeta-meta-asesor">
            <div class="tarjeta-meta-foto">${foto}</div>
            <div class="tarjeta-meta-info">
                <div class="tarjeta-meta-nombre">${KU.esc(it.nombre)}</div>
                <div class="tarjeta-meta-avance">S/ ${KU.money(it.av)}</div>
                <div class="tarjeta-meta-meta">Meta: S/ ${it.meta.toLocaleString("es-PE")}</div>
                <div class="tarjeta-meta-barra"><div style="width:${Math.max(0, Math.min(it.pct, 100))}%;background:${it.pct >= 100 ? "#16A34A" : "#2563EB"}"></div></div>
                <div class="tarjeta-meta-porcentaje">${it.pct.toFixed(1)}% de cumplimiento</div>
            </div>
        </div>`;
    }).join("");

    return `<div id="tarjetasMetasAsesores">${html}</div>`;
}

// Mora por asesor y total (1-8, 9+ y 31+). Una sola función para todo el módulo.
function kpiMoraPorAsesor(data) {
    const porAsesor = {}, total = { "1-8": 0, "9+": 0, "31+": 0 };
    const arr = Array.isArray(data) ? data : [];
    if (!arr.length) return { porAsesor, total };
    const kA = KU.col(arr[0], KPI_COLS.asesor), kD = KU.col(arr[0], KPI_COLS.dias), kS = KU.col(arr[0], KPI_COLS.saldo);
    if (!kA || !kD || !kS) return { porAsesor, total };
    arr.forEach(c => {
        const a = KU.asesor(c[kA]), dias = KU.num(c[kD]), saldo = KU.num(c[kS]);
        if (!a || saldo <= 0) return;
        const o = porAsesor[a] || (porAsesor[a] = { "1-8": 0, "9+": 0, "31+": 0 });
        if (dias >= 31) { o["31+"] += saldo; total["31+"] += saldo; }
        if (dias >= 9) { o["9+"] += saldo; total["9+"] += saldo; }
        else if (dias >= 1) { o["1-8"] += saldo; total["1-8"] += saldo; }
    });
    return { porAsesor, total };
}

// Actualiza las celdas de mora cuando cambia la Data General
window.addEventListener("carteraActualizadaKPI", function () {
    const cartera = KU.ls("financiero", []);
    if (!cartera.length) return;
    const { porAsesor, total } = kpiMoraPorAsesor(cartera);
    document.querySelectorAll("td[data-mora-kpi]").forEach(td => {
        const m = porAsesor[KU.asesor(td.dataset.asesorKpi)];
        td.textContent = "S/" + Math.round(m ? m[td.dataset.moraKpi] : 0).toLocaleString("es-PE");
    });
    document.querySelectorAll("td[data-mora-total-kpi]").forEach(td => {
        td.textContent = "S/" + Math.round(total[td.dataset.moraTotalKpi] || 0).toLocaleString("es-PE");
    });
});

// ------------------------------------------------------
// Generador principal del KPI gerencial
// ------------------------------------------------------
function generarKPI(jsonOriginal) {
    const jsonGeneral = Array.isArray(jsonOriginal) ? jsonOriginal : [];
    const usuarios = KU.ls("usuarios", []);
    const metas = KU.ls("metasKPI", []);
    const M = KPI_CFG.MESES;
    const rankingKPIHTML = localStorage.getItem("rankingKPIHTML") || "";
    const C = KU.campo;

    // ---- Mes de trabajo = mes de la fecha más reciente (FIX 3: parser único) ----
    const fechas = jsonGeneral.map(c => KU.fecha(c["Fecha Desembolso"]));
    let ultima = null;
    fechas.forEach(f => { if (f && (!ultima || f > ultima)) ultima = f; });
    if (!ultima) { alert("No existe ninguna fecha válida."); return; }

    const idxMes = ultima.getUTCMonth(), anio = ultima.getUTCFullYear();
    const mesActual = M[idxMes], mesAnterior = M[(idxMes + 11) % 12];
    const json = jsonGeneral.filter((_, i) => fechas[i] && fechas[i].getUTCMonth() === idxMes && fechas[i].getUTCFullYear() === anio);

    // ---- Clientes únicos acumulados por asesor (FIX 1: se calcula ANTES del resumen) ----
    const f0 = jsonGeneral[0] || {};
    const kCod = KU.col(f0, ["Cod Cliente", "COD CLIENTE"]);
    const kDni = KU.col(f0, ["DNI", "Documento", "N° Documento", "Nº Documento", "DNI Cliente"]);
    const clientesAcum = {};
    jsonGeneral.forEach(c => {
        const a = KU.asesor(c["Asesor(a)"]);
        const cod = KU.norm((kCod && c[kCod]) || (kDni && c[kDni]) || "");
        if (a && cod) (clientesAcum[a] || (clientesAcum[a] = new Set())).add(cod);
    });
    const totalClientesActual = Object.values(clientesAcum).reduce((t, s) => t + s.size, 0);

    // ---- Mes histórico de clientes detectado desde METAS ----
    const cfgCli = kpiDetectarMesClientes(metas);
    const mesHist = cfgCli ? cfgCli.mes : mesAnterior;
    const mesProd = cfgCli ? M[(cfgCli.indice + 1) % 12] : mesActual;

    // ---- Producción del mes por asesor ----
    const rank = {}, oper = {}, temL = {};
    let temSuma = 0;
    json.forEach(c => {
        const a = KU.asesor(c["Asesor(a)"] || "SIN ASESOR");
        const tem = KU.num(c["TEM"]);
        rank[a] = (rank[a] || 0) + KU.num(c["Monto Otorgado"]);
        oper[a] = (oper[a] || 0) + 1;
        (temL[a] || (temL[a] = [])).push(tem);
        temSuma += tem;
    });
    const montoTotal = Object.values(rank).reduce((t, v) => t + v, 0);
    const metaEmpresa = metas.reduce((t, m) => t + KU.num(m["COLOCACION"] ?? m["COLOC."] ?? 0), 0);
    const avanceEmpresa = metaEmpresa > 0 ? (montoTotal / metaEmpresa * 100) : 0;
    const temGeneral = json.length ? temSuma / json.length : 0;

    const estado = avanceEmpresa >= 100 ? ["CUMPLIDO", "#159447"] : avanceEmpresa >= 80 ? ["EN RIESGO", "#D99A1A"] : ["CRÍTICO", "#D64545"];
    const [estadoMeta, colorMeta] = estado;
    const stamp = KU.esc(localStorage.getItem("fechaProduccionKPI") || new Date().toLocaleString("es-PE"));

    const card = (color, ico, lab, val, nota) => `
        <div class="kr-card" style="--c:${color}">
            <div class="kr-ico">${ico}</div><div class="kr-lab">${lab}</div>
            <div class="kr-val"${nota && nota.color ? ` style="color:${nota.color}"` : ""}>${val}</div>
            ${nota ? `<div class="kr-nota"${nota.color ? ` style="color:${nota.color};font-weight:700"` : ""}>${nota.txt}</div>` : ""}
        </div>`;

    let resumen = `
    <div class="kpi-resumen-gerencial" style="margin-bottom:18px">
        <div class="kr-head">
            <div class="kr-titulo">🎯 GESTIÓN Y CUMPLIMIENTO DE METAS</div>
            <div class="kr-sub">${mesActual} ${anio} &nbsp;•&nbsp; Actualizado: ${stamp}</div>
        </div>
        <div class="kr-grid">
            ${card("#123F63", "👥", "CLIENTES EN CARTERA", totalClientesActual)}
            ${card("#159447", "💰", "COLOCACIÓN", "S/" + Math.round(montoTotal).toLocaleString("es-PE"), { txt: "Meta: S/" + Math.round(metaEmpresa).toLocaleString("es-PE") })}
            ${card("#2F6FDB", "📋", "OPERACIONES", json.length)}
            ${card("#6653B8", "📈", "TEM PROMEDIO", temGeneral.toFixed(2) + "%")}
            ${card(colorMeta, "🎯", "CUMPLIMIENTO", avanceEmpresa.toFixed(1) + "%", { txt: estadoMeta, color: colorMeta })}
        </div>
        <div class="kr-barra-wrap">
            <div class="kr-barra-top"><span>🎯 Avance de colocación</span><span style="color:${colorMeta}">${avanceEmpresa.toFixed(1)}%</span></div>
            <div class="kr-barra"><div style="width:${Math.min(avanceEmpresa, 100)}%;background:${colorMeta}"></div></div>
            <div class="kr-barra-pie"><span>Real: S/${Math.round(montoTotal).toLocaleString("es-PE")}</span><span>Meta: S/${Math.round(metaEmpresa).toLocaleString("es-PE")}</span></div>
        </div>
    </div>`;

    // ---- Líder del mes (excluye cuentas administrativas) ----
    const top = Object.entries(rank).filter(([a]) => !KPI_CFG.EXCLUIDOS.includes(a)).sort((a, b) => b[1] - a[1]);
    if (top.length && top[0][1] > 0) {
        resumen += `
        <div class="kr-lider">
            <div style="font-size:14px;font-weight:600;color:#667783">🏆 Líder del Mes</div>
            <div style="font-size:20px;font-weight:700;margin-top:5px">${KU.esc(top[0][0])}</div>
            <div style="font-size:18px;margin-top:4px">💰 S/${Math.round(top[0][1]).toLocaleString("es-PE")}</div>
        </div>`;
    }

    resumen += generarTarjetasAsesores(json);

    // ---- Tabla KPI por asesor ----
    const finData = KU.ls("financiero", []);
    const mora = kpiMoraPorAsesor(finData.length ? finData : jsonGeneral);

    resumen += `
    <div class="card kpi-asesor-card">
        <div class="kpi-asesor-head">
            <h4 class="kpi-asesor-titulo">🎯 KPI POR ASESOR</h4>
            <div class="kpi-solo-admin">
                <button type="button" class="kpi-btn" onclick="cerrarKPIHistorico()">🔒 Cerrar y guardar mes</button>
                <select id="selectorHistoricoKPI" class="kpi-select" onchange="consultarKPIHistorico(this.value)">
                    <option value="">Consultar histórico mensual</option>
                </select>
                <button type="button" class="kpi-btn sec" onclick="volverKPIActual()">↩ KPI actual</button>
            </div>
        </div>
        <div class="kpi-asesor-scroll">
        <table class="kpi-asesor-table">
        <thead><tr>
            <th>ASESOR</th><th style="min-width:70px">META<br>COLOCACIÓN</th><th>AVANCE</th><th>%<br>AVANCE</th>
            <th style="min-width:75px">META<br>OPERACIONES</th><th>AVANCE</th><th>% AVANCE OPER</th><th>META<br>CLIENTES</th>
            <th>CLIENTES ${mesHist}</th><th>CLIENTES ${mesProd}</th><th>VARIACIÓN</th>
            <th>TEM ${mesHist}</th><th>TEM ${mesActual}</th><th>VARIACIÓN TEM</th>
            <th>MORA ${mesAnterior}</th><th>MORA ${mesActual} 9+</th><th>MORA ${mesActual} 1-8</th><th>🚦</th>
        </tr></thead><tbody>`;

    const activos = usuarios.map(u => KU.asesor(u.user || u.usuario || u.nombre || "")).filter(k => k && !KPI_CFG.EXCLUIDOS.includes(k));
    const metasValidas = metas.filter(m => activos.includes(KU.asesor(m["Asesor (A)"] || m["ASESOR"] || "")));
    const colVar = v => v > 0 ? "#159447" : v < 0 ? "#D64545" : "#657789";
    const signo = v => (v > 0 ? "+" : "");
    const tdMora = (k, tramo, val, color) =>
        `<td class="kpi-mora" data-mora-kpi="${tramo}" data-asesor-kpi="${KU.esc(k)}" style="color:${color}" title="Ver clientes con mora ${tramo === "9+" ? "de 9 días a más" : "de 1 a 8 días"}">S/${Math.round(val).toLocaleString("es-PE")}</td>`;

    const T = { metaCol: 0, avCol: 0, metaOp: 0, avOp: 0, metaCli: 0, cliHist: 0, cliAct: 0, mAnt: 0, m9: 0, m18: 0, temA: 0, temN: 0, nA: 0, nN: 0 };

    metasValidas.forEach(meta => {
        const k = KU.asesor(meta["Asesor (A)"] || meta["ASESOR"] || "");
        const colocacion = rank[k] || 0, op = oper[k] || 0;
        const tl = temL[k] || [];
        const tem = tl.length ? tl.reduce((a, b) => a + b, 0) / tl.length : 0;

        const cliHist = cfgCli ? KU.num(meta[cfgCli.columna]) : 0;
        const cliAct = clientesAcum[k] ? clientesAcum[k].size : 0;
        const metaCli = KU.num(meta["META CLIENTES"]);
        const varCli = cliAct - cliHist;

        const colTem = cfgCli ? kpiColMes(meta, "TEM", cfgCli.mes) : null;
        const temAnt = colTem ? KU.num(meta[colTem]) : 0;
        const varTem = tem - temAnt;

        const colMora = kpiColMes(meta, "MORA", mesAnterior);
        const moraAnt = colMora ? KU.num(meta[colMora]) : 0;
        const mo = mora.porAsesor[k] || { "1-8": 0, "9+": 0 };

        const metaCol = KU.num(meta["COLOCACION"] ?? meta["COLOC."] ?? 0);
        const metaOp = KU.num(meta["OPERACIONES"]);
        const pctCol = metaCol > 0 ? colocacion / metaCol * 100 : 0;
        const pctOp = metaOp > 0 ? op / metaOp * 100 : 0;
        const semaforo = pctCol >= 100 ? "🟢" : pctCol >= 80 ? "🟡" : "🔴";

        resumen += `<tr>
            <td><b>${KU.esc(k)}</b></td>
            <td>S/${Math.round(metaCol).toLocaleString("es-PE")}</td>
            <td>S/${Math.round(colocacion).toLocaleString("es-PE")}</td>
            <td style="background:${pctCol >= 100 ? "#22B55A" : "#FFFFFF"};color:${pctCol >= 100 ? "#fff" : "#000"};font-weight:700">${pctCol.toFixed(1)}%</td>
            <td>${metaOp}</td><td>${op}</td>
            <td style="background:${pctOp >= 100 ? "#22B55A" : pctOp >= 80 ? "#E0AA24" : "#D64545"};color:#fff;font-weight:700">${pctOp.toFixed(1)}%</td>
            <td><b>${metaCli}</b></td><td><b>${cliHist}</b></td><td><b>${cliAct}</b></td>
            <td style="font-weight:700;color:${colVar(varCli)}">${signo(varCli)}${varCli}</td>
            <td>${temAnt.toFixed(1)}%</td><td>${tem.toFixed(2)}%</td>
            <td style="color:${colVar(varTem)};font-weight:800">${signo(varTem)}${varTem.toFixed(1)}</td>
            <td>S/${Math.round(moraAnt).toLocaleString("es-PE")}</td>
            ${tdMora(k, "9+", mo["9+"], "#C43D3D")}${tdMora(k, "1-8", mo["1-8"], "#D97706")}
            <td>${semaforo}</td></tr>`;

        T.metaCol += metaCol; T.avCol += colocacion; T.metaOp += metaOp; T.avOp += op;
        T.metaCli += metaCli; T.cliHist += cliHist; T.cliAct += cliAct;
        T.mAnt += moraAnt; T.m9 += mo["9+"]; T.m18 += mo["1-8"];
        if (temAnt > 0) { T.temA += temAnt; T.nA++; }
        if (tem > 0) { T.temN += tem; T.nN++; }
    });

    const tVarCli = T.cliAct - T.cliHist;
    const tTemA = T.nA ? T.temA / T.nA : 0, tTemN = T.nN ? T.temN / T.nN : 0, tVarTem = tTemN - tTemA;
    resumen += `<tr class="kpi-total-row">
        <td>TOTAL<br>EMPRESA</td>
        <td>S/${Math.round(T.metaCol).toLocaleString("es-PE")}</td>
        <td>S/${Math.round(T.avCol).toLocaleString("es-PE")}</td>
        <td>${(T.metaCol > 0 ? T.avCol / T.metaCol * 100 : 0).toFixed(1)}%</td>
        <td>${T.metaOp}</td><td>${T.avOp}</td>
        <td>${(T.metaOp > 0 ? T.avOp / T.metaOp * 100 : 0).toFixed(1)}%</td>
        <td>${T.metaCli}</td><td>${T.cliHist}</td><td>${T.cliAct}</td>
        <td style="color:${colVar(tVarCli)}">${signo(tVarCli)}${tVarCli}</td>
        <td>${tTemA.toFixed(1)}%</td><td>${tTemN.toFixed(1)}%</td>
        <td style="color:${colVar(tVarTem)}">${signo(tVarTem)}${tVarTem.toFixed(1)}</td>
        <td>S/${Math.round(T.mAnt).toLocaleString("es-PE")}</td>
        <td data-mora-total-kpi="9+">S/${Math.round(T.m9).toLocaleString("es-PE")}</td>
        <td data-mora-total-kpi="1-8">S/${Math.round(T.m18).toLocaleString("es-PE")}</td>
        <td>🏢</td></tr>
        </tbody></table></div></div>`;

    resumen += generarCuadroDesembolsosAsesor(jsonGeneral);
    resumen += `<div id="kpiCobranzaWrapper">${generarKpiCobranza()}</div>`;
    resumen += `<div id="kpiReduccionMora31Wrapper">${generarKpiReduccionMora31(window.__kpiMora31Hist || KU.ls("historialMora31Cache", {}), kpiSaldoMora31Actual())}</div>`;

    const cont = document.getElementById("kpiResumen");
    if (cont) cont.innerHTML = resumen;
    const rk = document.getElementById("rankingKPI");
    if (rk) rk.innerHTML = rankingKPIHTML;

    KU.lsSet("resumenKPI", resumen);
    guardarGerencialFirebase(resumen, rankingKPIHTML);
    kpiAplicarPermisos();
    cargarSelectorHistoricoKPI();
    kpiRefrescarMora31(false);
}

// ======================================================
// 5. CUADRO DE DESEMBOLSOS + BONOS (lunes a sábado)
// FIX 5: la semana se calcula con la fecha MÁS RECIENTE de la data,
// no con la fecha de hoy.
// ======================================================
function generarCuadroDesembolsosAsesor(produccion) {
    const filas = Array.isArray(produccion) ? produccion : [];
    const aviso = msg => `<section id="cuadroDesembolsosAsesor"><h3>DESEMBOLSOS POR ASESOR · LUNES A SÁBADO</h3><p>${KU.esc(msg)}</p></section>`;
    if (!filas.length) return aviso("No se recibieron registros. Verifica que Cargar Producción haya cargado la data.");

    const f0 = filas.find(f => f && typeof f === "object") || {};
    const kF = KU.col(f0, ["Fecha Desembolso", "Fecha de Desembolso"]);
    const kM = KU.col(f0, ["Monto Otorgado", "Monto Desembolsado", "Total Desembolsado", "Monto"]);
    const kA = KU.col(f0, ["Asesor(a)", "Asesor"]);
    const kN = KU.col(f0, ["Cliente", "Apellidos y Nombres", "Nombre Cliente"]);
    const kC = KU.col(f0, ["Cod Cliente", "Código Cliente", "Codigo Cliente", "DNI", "Documento"]);
    if (!kF || !kM || !kA) return aviso("No se reconocieron las columnas de fecha de desembolso, monto y asesor. Revisa los encabezados del Excel.");

    const registros = [];
    filas.forEach(f => {
        const fecha = KU.fecha(f[kF]);
        const k = KU.asesor(f[kA]);
        const llaveCli = KU.norm((kC && f[kC]) || (kN && f[kN]) || "");
        if (fecha && k && llaveCli) registros.push({ fecha, k, nombre: String(f[kA] ?? "").trim() || "SIN ASESOR", cli: llaveCli, monto: KU.num(f[kM]) });
    });
    if (!registros.length) return aviso("No se encontraron registros con fecha, asesor y cliente válidos.");

    // Semana lunes-sábado que contiene la fecha más reciente de la data
    const maxF = registros.reduce((m, r) => r.fecha > m ? r.fecha : m, registros[0].fecha);
    const inicio = new Date(Date.UTC(maxF.getUTCFullYear(), maxF.getUTCMonth(), maxF.getUTCDate()));
    const ds = inicio.getUTCDay();
    inicio.setUTCDate(inicio.getUTCDate() - (ds === 0 ? 6 : ds - 1));
    const dias = Array.from({ length: 6 }, (_, i) => new Date(inicio.getTime() + i * 864e5));
    const fin = dias[5];
    const NOM = ["LUNES", "MARTES", "MIÉRCOLES", "JUEVES", "VIERNES", "SÁBADO"];
    const corta = d => String(d.getUTCDate()).padStart(2, "0") + "/" + String(d.getUTCMonth() + 1).padStart(2, "0");

    const usuarios = KU.ls("usuarios", []);
    const grupos = new Map();
    const nuevo = (k, nombre) => ({ asesor: nombre, clientes: new Set(), operaciones: 0, dias: [0, 0, 0, 0, 0, 0], opDias: [0, 0, 0, 0, 0, 0] });

    // Se incluyen asesores activos aunque aún no tengan desembolsos
    usuarios.forEach(u => {
        const nombre = String(u.user || u.usuario || u.nombre || "").trim();
        const k = KU.asesor(nombre);
        if (k && !KPI_CFG.EXCLUIDOS.includes(k)) grupos.set(k, nuevo(k, nombre));
    });

    registros.forEach(r => {
        const idx = Math.round((r.fecha - inicio) / 864e5);
        if (idx < 0 || idx > 5) return;
        if (!grupos.has(r.k)) grupos.set(r.k, nuevo(r.k, r.nombre));
        const g = grupos.get(r.k);
        g.clientes.add(r.cli); g.operaciones++; g.dias[idx] += r.monto; g.opDias[idx]++;
    });

    const lista = [...grupos.values()].sort((a, b) => a.asesor.localeCompare(b.asesor, "es"));
    const totDias = [0, 0, 0, 0, 0, 0];
    let totCli = 0, totOp = 0, totBC = 0, totBP = 0, totB = 0;
    const tarjetas = [];
    let filasHTML = "";

    lista.forEach(g => {
        const suma = g.dias.reduce((s, n) => s + n, 0);
        const diasOk = g.opDias.filter(n => n > 0).length;
        const bonoC = diasOk === 6 ? 50 : 0;                    // Constancia: 6/6 días
        const bonoP = Math.floor(suma / 10000) * 30;            // Producción: S/30 por cada S/10,000
        const bonoT = bonoC + bonoP;
        const msg = bonoT > 0 ? `🏆 ¡GANASTE S/ ${bonoT}!` : diasOk === 5 ? "🔥 ¡A UN DÍA DE GANAR S/50!"
            : diasOk === 4 ? "💪 ¡SOLO FALTAN 2 DÍAS!" : diasOk >= 3 ? "🚀 ¡VAS POR BUEN CAMINO!"
            : diasOk >= 1 ? "⚡ ¡CADA DÍA CUENTA!" : "📈 ¡EMPIEZA TU RACHA!";

        tarjetas.push({ nombre: g.asesor, bonoT });
        totCli += g.clientes.size; totOp += g.operaciones; totBC += bonoC; totBP += bonoP; totB += bonoT;
        g.dias.forEach((n, i) => { totDias[i] += n; });

        filasHTML += `<tr>
            <td class="asesor">${KU.esc(g.asesor)}</td>
            <td class="clientes">${String(g.clientes.size).padStart(2, "0")}</td>
            ${g.dias.map(n => `<td class="monto">${KU.money(n)}</td>`).join("")}
            <td class="monto total-semana">${KU.money(suma)}</td>
            <td class="operaciones">${g.operaciones}</td><td class="operaciones">${diasOk}/6</td>
            <td class="monto">S/ ${KU.money(bonoC)}</td><td class="monto">S/ ${KU.money(bonoP)}</td>
            <td class="monto total-semana">S/ ${KU.money(bonoT)}</td>
            <td style="text-align:center;font-weight:800;color:#123B63;white-space:nowrap">${msg}</td></tr>`;
    });

    const fotos = {};
    usuarios.forEach(u => { fotos[KU.asesor(u.user || u.usuario || u.nombre || "")] = u.foto || ""; });

    const tarjetasHTML = tarjetas.sort((a, b) => b.bonoT - a.bonoT).map(t => {
        const ini = t.nombre.split(/\s+/).map(p => p.charAt(0)).join("").substring(0, 2).toUpperCase();
        const foto = fotos[KU.asesor(t.nombre)];
        return `<div class="bono-card-compacta ${t.bonoT > 0 ? "ganado" : ""}">
            <div class="bono-avatar">${foto ? `<img src="${KU.esc(foto)}" alt="${KU.esc(t.nombre)}" onerror="this.style.display='none'">` : KU.esc(ini)}</div>
            <div class="bono-info"><div class="bono-nombre">${KU.esc(t.nombre)}</div>
            <div class="bono-monto">S/ ${KU.money(t.bonoT)}</div>
            <div class="bono-etiqueta">${t.bonoT > 0 ? "🏆 BONO GANADO" : "BONO EN PROGRESO"}</div></div></div>`;
    }).join("");

    const totalGeneral = totDias.reduce((s, n) => s + n, 0);
    return `
    <section id="cuadroDesembolsosAsesor">
        <h3>CUADRO DE DESEMBOLSOS POR ASESOR · LUNES A SÁBADO</h3>
        <p class="meta">Semana: <b>${corta(inicio)} al ${corta(fin)}/${fin.getUTCFullYear()}</b> · Asesores: ${lista.length}</p>
        <div id="bonosTarjetasCompactas">${tarjetasHTML}</div>
        <div class="scroll"><table>
            <thead><tr><th>ASESOR</th><th>CLIENTES</th>
                ${dias.map((d, i) => `<th>${NOM[i]}<br>${corta(d)}</th>`).join("")}
                <th>TOTAL SEMANAL</th><th>OPERACIONES</th><th>DÍAS</th><th>BONO CONSTANCIA</th><th>BONO PRODUCCIÓN</th><th>TOTAL BONO</th><th>MENSAJE</th></tr></thead>
            <tbody>${filasHTML}</tbody>
            <tfoot><tr><td class="asesor">TOTAL GENERAL</td><td class="clientes">${String(totCli).padStart(2, "0")}</td>
                ${totDias.map(n => `<td class="monto">${KU.money(n)}</td>`).join("")}
                <td class="monto">${KU.money(totalGeneral)}</td><td class="operaciones">${totOp}</td><td class="operaciones">—</td>
                <td class="monto">S/ ${KU.money(totBC)}</td><td class="monto">S/ ${KU.money(totBP)}</td>
                <td class="monto total-semana">S/ ${KU.money(totB)}</td><td class="operaciones">🏆 BONOS</td></tr></tfoot>
        </table></div>
    </section>`;
}

// ======================================================
// 6. KPI DE COBRANZA (SLOPEZ · cartera 31+ días)
// ======================================================
function generarKpiCobranza() {
    const USER = KPI_CFG.COBRANZA_USER, D = KPI_CFG.COBRANZA_DEFAULT;
    const mu = KU.ls("metasCobranza", []).find(m => KU.asesor(m["Usuario"]) === USER);
    const metaSaldo = KU.num(mu && mu["Meta Reduccion Saldo"]) || D.metaSaldo;
    const metaOper = KU.num(mu && mu["Meta Reduccion Operaciones"]) || D.metaOper;
    const saldoIni = KU.num(mu && mu["Saldo Inicial"]) || D.saldoIni;
    const operIni = KU.num(mu && mu["Operaciones Iniciales"]) || D.operIni;

    const data = KU.ls("financiero", []);
    if (!data.length) {
        return `<div class="aviso-kpi"><h3 style="margin:0 0 8px;font-size:17px">📉 KPI DE COBRANZA - ${USER}</h3>
            <p style="margin:0">Cargue la Data General para actualizar los indicadores de cobranza.</p></div>`;
    }

    const f0 = data[0];
    const kA = KU.col(f0, KPI_COLS.asesor), kD = KU.col(f0, KPI_COLS.dias), kS = KU.col(f0, KPI_COLS.saldo);
    const kP = KU.col(f0, ["Prestamo", "Préstamo"]);
    let saldoActual = 0;
    const ops = new Set();
    data.forEach(c => {
        if (KU.asesor(c[kA]) !== USER || KU.num(c[kD]) < 31) return;
        saldoActual += KU.num(c[kS]);
        const p = String((kP && c[kP]) || "").trim();
        if (p) ops.add(p);
    });

    const opActuales = ops.size;
    const redSaldo = saldoIni - saldoActual, redOper = operIni - opActuales;
    const cumS = metaSaldo > 0 ? Math.max(0, redSaldo / metaSaldo * 100) : 0;
    const cumO = metaOper > 0 ? Math.max(0, redOper / metaOper * 100) : 0;
    const col = v => v >= 100 ? "#16A34A" : v >= 80 ? "#F59E0B" : "#DC2626";
    const m = v => "S/ " + KU.money(v);

    const card = (bg, bd, lab, val, color) => `
        <div class="cob-card" style="background:${bg};border-color:${bd}">
            <div class="cob-label">${lab}</div><div class="cob-value" style="color:${color}">${val}</div></div>`;
    const prog = (tit, pct) => `
        <div class="cob-prog"><div class="cob-prog-t"><span>${tit}</span><span style="color:${col(pct)}">${pct.toFixed(1)}%</span></div>
        <div class="cob-barra"><div style="width:${Math.min(100, pct)}%;background:${col(pct)}"></div></div></div>`;

    return `
    <div class="cob-box">
        <div class="cob-header">
            <div><h2 class="cob-titulo">📉 KPI DE COBRANZA</h2>
            <div class="cob-subtitulo">Usuario: <b>${USER}</b> · Cartera de 31 días a más</div></div>
            <div class="cob-badge">🔴 COBRANZA PESADA</div>
        </div>
        <div class="cob-grid">
            ${card("#EFF6FF", "#DBEAFE", "🎯 Meta reducción saldo", m(metaSaldo), "#1D4ED8")}
            ${card("#F0FDF4", "#DCFCE7", "📉 Reducción saldo", m(redSaldo), col(cumS))}
            ${card("#FFF7ED", "#FED7AA", "🔴 Saldo actual 31+", m(saldoActual), "#C2410C")}
            ${card("#F5F3FF", "#DDD6FE", "🎯 Meta reducción operaciones", metaOper, "#6D28D9")}
            ${card("#F0FDF4", "#DCFCE7", "✅ Reducción operaciones", redOper, col(cumO))}
            ${card("#FEF2F2", "#FECACA", "📋 Operaciones actuales", opActuales, "#B91C1C")}
        </div>
        ${prog("📉 Cumplimiento reducción saldo", cumS)}
        ${prog("🎯 Cumplimiento reducción operaciones", cumO)}
        <div class="cob-base"><b>📌 Base inicial</b><br>Saldo inicial: ${m(saldoIni)}<br>Operaciones iniciales: ${operIni}<br><br>
        <b>📌 Filtro aplicado:</b><br>Usuario ${USER} · 31 días de atraso a más</div>
    </div>`;
}

// ======================================================
// 7. KPI REDUCCIÓN DE MORA 31+
// FIX 6: el historial vive en Firebase (compartido entre equipos),
// con caché local solo como respaldo.
// ======================================================
function kpiSaldoMora31Actual() {
    const data = KU.ls("financiero", []);
    if (!data.length) return null;
    const f0 = data[0];
    const kA = KU.col(f0, KPI_COLS.asesor), kD = KU.col(f0, KPI_COLS.dias), kS = KU.col(f0, KPI_COLS.saldo);
    if (!kA || !kD || !kS) return null;
    let s = 0;
    data.forEach(c => { if (KU.asesor(c[kA]) === KPI_CFG.COBRANZA_USER && KU.num(c[kD]) >= 31) s += KU.num(c[kS]); });
    return s;
}

function generarKpiReduccionMora31(hist, saldoActual) {
    const CF = KPI_CFG.MORA31, USER = KPI_CFG.COBRANZA_USER;
    hist = hist && typeof hist === "object" ? hist : {};
    const reg = Object.keys(hist).sort().map(f => ({ f, s: KU.num(hist[f]) }));
    if (saldoActual === null || saldoActual === undefined) saldoActual = reg.length ? reg[reg.length - 1].s : 0;

    const loc = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    const hoy = KU.hoy();
    const lun = new Date(); lun.setHours(0, 0, 0, 0);
    lun.setDate(lun.getDate() - (lun.getDay() === 0 ? 6 : lun.getDay() - 1));
    const fLunes = loc(lun);
    const fMes = hoy.slice(0, 8) + "01";

    // Saldo base: último cierre previo al período; si no hay, el primer registro del período
    const saldoBase = desde => {
        const prev = reg.filter(r => r.f < desde);
        if (prev.length) return prev[prev.length - 1].s;
        const act = reg.find(r => r.f >= desde && r.f <= hoy);
        return act ? act.s : saldoActual;
    };

    const baseSem = saldoBase(fLunes), redSem = baseSem - saldoActual;
    const baseMes = saldoBase(fMes), redMes = baseMes - saldoActual;
    const cumSem = CF.META_SEMANAL > 0 ? Math.max(0, redSem / CF.META_SEMANAL * 100) : 0;
    const bonoSem = redSem >= CF.META_SEMANAL ? CF.BONO_SEMANAL : 0;
    const bonoMes = redMes >= CF.META_MENSUAL ? CF.BONO_MENSUAL : 0;
    const colSem = cumSem >= 100 ? "#16A34A" : "#DC2626";

    const nombres = ["LUNES", "MARTES", "MIÉRCOLES", "JUEVES", "VIERNES", "SÁBADO"], cortos = ["L", "M", "MI", "J", "V", "S"];
    const fmt = v => v === null || v === undefined ? "—" : Math.round(v).toLocaleString("es-PE");

    const celdas = Array.from({ length: 6 }, (_, i) => {
        const d = new Date(lun); d.setDate(lun.getDate() + i);
        const f = loc(d);
        const saldoDia = hist[f] !== undefined ? KU.num(hist[f]) : (f === hoy ? saldoActual : undefined);
        if (saldoDia === undefined) return `<td style="color:#64748B">—</td>`;
        const prev = reg.filter(r => r.f < f);
        const red = prev.length ? prev[prev.length - 1].s - saldoDia : 0;
        return `<td style="font-weight:700;color:${red >= 0 ? "#15803D" : "#DC2626"}">${fmt(red)}</td>`;
    }).join("");

    return `
    <div class="m31">
        <div class="m31-head"><div class="m31-t">📉 REDUCCIÓN DE MORA 31+</div><div class="m31-s">${USER} · CARTERA ASIGNADA</div></div>
        <div class="m31-scroll"><table>
            <thead><tr><th>ASESOR</th><th>SALDO INICIAL</th>
                ${nombres.map((n, i) => `<th><span class="dl">${n}</span><span class="dc">${cortos[i]}</span></th>`).join("")}
                <th style="background:#1D466A">TOTAL</th></tr></thead>
            <tbody><tr>
                <td style="font-weight:800">${USER}</td><td style="font-weight:700">${fmt(baseSem)}</td>${celdas}
                <td style="font-weight:800;background:#E8F0FA;color:${redSem >= 0 ? "#15803D" : "#DC2626"}">${fmt(redSem)}</td>
            </tr></tbody>
        </table></div>
        <div class="m31-pie">
            <div><small>META</small><strong style="color:#1D4ED8">${fmt(CF.META_SEMANAL)}</strong></div>
            <div><small>REDUCCIÓN</small><strong style="color:${colSem}">${fmt(redSem)}</strong></div>
            <div><small>CUMPLIMIENTO</small><strong style="color:${colSem}">${cumSem.toFixed(0)}%</strong></div>
            <div><small>BONO</small><strong style="color:${bonoSem > 0 ? "#15803D" : "#64748B"}">S/${fmt(bonoSem)}</strong></div>
        </div>
        <div class="m31-mes">Mes: reducción S/${fmt(redMes)} de S/${fmt(CF.META_MENSUAL)} · Bono mensual S/${fmt(bonoMes)}</div>
    </div>`;
}

// guardar=true solo cuando se carga una Data General nueva (evita que cualquier visita escriba)
async function kpiRefrescarMora31(guardar) {
    const USER = KPI_CFG.COBRANZA_USER;
    const wrap = document.getElementById("kpiReduccionMora31Wrapper");
    let hist = KU.ls("historialMora31Cache", {});
    try {
        if (typeof db !== "undefined") {
            const snap = await db.ref("kpiReduccionMora31/" + USER).once("value");
            hist = snap.val() || {};
        }
    } catch (e) { console.error("❌ Historial mora 31+:", e); }

    const saldo = kpiSaldoMora31Actual();
    if (guardar && saldo !== null) {
        const hoy = KU.hoy();
        hist[hoy] = saldo;
        try { if (typeof db !== "undefined") await db.ref("kpiReduccionMora31/" + USER + "/" + hoy).set(saldo); }
        catch (e) { console.error("❌ No se pudo guardar saldo del día:", e); }
    }
    KU.lsSet("historialMora31Cache", hist);
    window.__kpiMora31Hist = hist;
    if (wrap) wrap.innerHTML = generarKpiReduccionMora31(hist, saldo);
}

function kpiRefrescarWidgets(guardar) {
    const w = document.getElementById("kpiCobranzaWrapper");
    if (w && KU.ls("financiero", []).length) w.innerHTML = generarKpiCobranza();
    kpiRefrescarMora31(!!guardar);
}

// ======================================================
// 8. MODAL DE CLIENTES MOROSOS
// 9+ = desde 9 días hasta infinito · 1-8 = solo de 1 a 8 días
// Lee la Data General ya cargada (sin reabrir el Excel).
// ======================================================
window.kpiMorososModalState = window.kpiMorososModalState || { asesor: "", rango: "9+", busqueda: "" };

function mostrarMorososKPI(asesorSel, rango) {
    const st = window.kpiMorososModalState;
    st.asesor = String(asesorSel ?? st.asesor ?? "");
    st.rango = String(rango ?? st.rango ?? "9+");

    const data = KU.ls("financiero", []);
    const f0 = data[0] || {};
    const kA = KU.col(f0, KPI_COLS.asesor), kD = KU.col(f0, KPI_COLS.dias);
    const kAp = KU.col(f0, ["Apellido Paterno", "Apellidos paterno", "Paterno"]);
    const kAm = KU.col(f0, ["Apellido Materno", "Apellidos materno", "Materno"]);
    const kNo = KU.col(f0, ["Nombre", "Nombres", "Nombre Cliente"]);
    const kCl = KU.col(f0, ["Cliente", "Nombre completo", "Nombres y apellidos"]);

    const objetivo = KU.asesor(st.asesor);
    const mapa = new Map();
    let ops = 0;
    data.forEach(f => {
        if (!kA || KU.asesor(f[kA]) !== objetivo) return;
        const dias = KU.num(f[kD]);
        const ok = st.rango === "9+" ? dias >= 9 : st.rango === "1-8" ? dias >= 1 && dias <= 8 : false;
        if (!ok) return;
        ops++;
        const n = [kAp && f[kAp], kAm && f[kAm], kNo && f[kNo]].map(x => String(x || "").trim()).filter(Boolean).join(" ").replace(/\s+/g, " ")
            || String((kCl && f[kCl]) || "").trim();
        if (n && !mapa.has(KU.norm(n))) mapa.set(KU.norm(n), n);
    });
    const nombres = [...mapa.values()].sort((a, b) => a.localeCompare(b, "es"));

    let modal = document.getElementById("modalMorososKPI");
    if (!modal) { modal = document.createElement("div"); modal.id = "modalMorososKPI"; document.body.appendChild(modal); }
    modal.style.cssText = "position:fixed;inset:0;z-index:999999;background:rgba(15,23,42,.58);display:flex;align-items:center;justify-content:center;padding:10px";
    const titulo = st.rango === "9+" ? "9 DÍAS A MÁS" : "1 A 8 DÍAS";

    function render(q) {
        st.busqueda = q;
        const nq = KU.norm(q);
        const lista = nombres.filter(n => !nq || KU.norm(n).includes(nq));
        modal.innerHTML = `
        <div style="width:100%;max-width:680px;height:min(88vh,820px);background:#fff;border-radius:14px;overflow:hidden;box-shadow:0 15px 40px rgba(0,0,0,.3);display:flex;flex-direction:column">
            <header style="background:#153F63;color:#fff;padding:14px 18px;flex-shrink:0">
                <div style="font-size:19px;font-weight:800">📋 CLIENTES MOROSOS</div>
                <div style="margin-top:5px;font-size:14px">${KU.esc(st.asesor)} · ${titulo}</div>
                <div style="font-size:11px;margin-top:4px;opacity:.85">Fuente: Data General cargada · ${data.length} registros de cartera</div>
            </header>
            <div style="padding:10px;background:#F8FAFC;border-bottom:1px solid #E2E8F0;flex-shrink:0">
                <input id="buscarClienteMorosoKPI" type="search" placeholder="🔎 Buscar cliente..." value="${KU.esc(q)}" style="width:100%;box-sizing:border-box;padding:11px;border:1px solid #CBD5E1;border-radius:8px;font-size:15px">
            </div>
            <div style="overflow:auto;flex:1;min-height:0">
                ${lista.length ? lista.map((n, i) => `<div style="padding:11px 14px;border-bottom:1px solid #E5E7EB;font-size:14px;font-weight:600;color:#1F2937">${i + 1}. ${KU.esc(n)}</div>`).join("")
                    : `<div style="padding:28px;text-align:center;color:#64748B">No hay clientes para este asesor y rango en la Data General cargada.</div>`}
            </div>
            <footer style="padding:10px 12px;background:#F1F5F9;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-shrink:0">
                <div style="font-size:13px;font-weight:700">CLIENTES: ${lista.length}
                    <div style="font-size:11px;color:#64748B;font-weight:400">Operaciones: ${ops} · Clientes únicos: ${nombres.length}</div></div>
                <button id="cerrarModalMorososKPI" style="background:#153F63;color:#fff;border:0;padding:11px 25px;border-radius:7px;font-weight:700;cursor:pointer">CERRAR</button>
            </footer>
        </div>`;
        const inp = document.getElementById("buscarClienteMorosoKPI");
        inp.oninput = () => { const pos = inp.selectionStart; render(inp.value); const n = document.getElementById("buscarClienteMorosoKPI"); n.focus(); n.setSelectionRange(pos, pos); };
        document.getElementById("cerrarModalMorososKPI").onclick = () => modal.remove();
    }
    render("");
    modal.onclick = e => { if (e.target === modal) modal.remove(); };
}

// Un solo listener para las celdas de mora (reemplaza onclick en línea)
if (!window.__kpiClickBound) {
    window.__kpiClickBound = true;
    document.addEventListener("click", e => {
        const td = e.target.closest && e.target.closest("td[data-mora-kpi]");
        if (td) { mostrarMorososKPI(td.dataset.asesorKpi, td.dataset.moraKpi); return; }
        const prod = e.target.closest && e.target.closest("[data-producto]");
        if (prod) mostrarDetalleProducto(prod.dataset.producto);
    });
}
window.addEventListener("carteraActualizadaKPI", () => {
    const modal = document.getElementById("modalMorososKPI"), st = window.kpiMorososModalState;
    if (modal && st.asesor && st.rango) mostrarMorososKPI(st.asesor, st.rango);
});

// ======================================================
// 9. HISTÓRICO MENSUAL
// ======================================================
function cerrarKPIHistorico() {
    const resumen = document.getElementById("kpiResumen");
    if (!resumen) { alert("No se encontró el cuadro KPI."); return; }
    if (typeof db === "undefined") { alert("Firebase no está disponible."); return; }

    const periodo = localStorage.getItem("periodoProduccionKPI");
    if (!periodo || !/^\d{4}-\d{2}$/.test(periodo)) {
        alert("No se encontró un periodo válido de producción. Vuelve a cargar el Excel.");
        return;
    }
    if (!confirm(`¿Deseas guardar el cierre KPI del periodo ${periodo}?`)) return;

    const tabla = resumen.querySelector(".kpi-asesor-card");
    if (!tabla) { alert("No se encontró la tabla KPI por asesor."); return; }

    const datos = { periodo, fechaCierre: new Date().toISOString(), html: tabla.outerHTML };

    // Transacción: nunca sobrescribe un cierre existente
    db.ref("kpiHistoricoMensual/" + periodo).transaction(
        actual => actual === null ? datos : undefined,
        (error, committed) => {
            if (error) { console.error("ERROR HISTÓRICO KPI:", error); alert("No se pudo guardar el histórico. Revisa Firebase."); return; }
            if (!committed) {
                alert("ATENCIÓN: El periodo " + periodo + " ya tiene un cierre registrado.\n\nNo se permitirá modificar el histórico existente.");
                return;
            }
            alert("Cierre KPI guardado correctamente.");
            cargarSelectorHistoricoKPI();
        },
        false
    );
}

function cargarSelectorHistoricoKPI() {
    const selector = document.getElementById("selectorHistoricoKPI");
    if (!selector || typeof db === "undefined") return;
    db.ref("kpiHistoricoMensual").once("value").then(snap => {
        const h = snap.val() || {};
        selector.innerHTML = '<option value="">Consultar histórico mensual</option>' +
            Object.keys(h).sort().reverse().map(p => `<option value="${KU.esc(p)}">${KU.esc(p)}</option>`).join("");
    }).catch(e => console.error("ERROR CARGANDO HISTÓRICO:", e));
}

function consultarKPIHistorico(periodo) {
    if (!periodo || typeof db === "undefined") return;
    db.ref("kpiHistoricoMensual/" + periodo).once("value").then(snap => {
        const d = snap.val();
        const resumen = document.getElementById("kpiResumen");
        if (!d || !d.html) { alert("No se encontró información de ese periodo."); return; }
        if (!resumen) return;
        resumen.innerHTML = d.html;
        kpiAplicarPermisos();
        cargarSelectorHistoricoKPI();
        setTimeout(() => { const s = document.getElementById("selectorHistoricoKPI"); if (s) s.value = periodo; }, 400);
    }).catch(e => { console.error("ERROR CONSULTANDO HISTÓRICO:", e); alert("No se pudo consultar el histórico."); });
}

function volverKPIActual() {
    const s = document.getElementById("selectorHistoricoKPI");
    if (s) s.value = "";
    cargarGerencialFirebase();
}

// ======================================================
// 10. FIREBASE · KPI GERENCIAL Y FINANCIERO
// ======================================================
function guardarGerencialFirebase(resumen, rankingKPIHTML) {
    if (typeof db === "undefined") return;
    db.ref("kpiGerencial").set({
        resumen,
        rankingKPIHTML,
        nombreMeta: localStorage.getItem("nombreMetaKPI") || "",
        fechaMeta: localStorage.getItem("fechaMetaKPI") || "",
        nombreProduccion: localStorage.getItem("nombreProduccionKPI") || "",
        fechaProduccion: localStorage.getItem("fechaProduccionKPI") || "",
        fechaActualizacion: new Date().toLocaleString()
    }).then(() => console.log("✅ KPI GERENCIAL FIREBASE"))
      .catch(e => console.error("❌ ERROR KPI GERENCIAL", e));
}

function cargarGerencialFirebase() {
    if (typeof db === "undefined") return;
    db.ref("kpiGerencial").once("value").then(snap => {
        const d = snap.val();
        if (!d) return;
        const div = document.getElementById("kpiResumen");
        if (div) div.innerHTML = d.resumen || "";
        const rk = document.getElementById("rankingKPI");
        if (d.rankingKPIHTML && rk) rk.innerHTML = d.rankingKPIHTML;
        kpiAplicarPermisos();
        cargarSelectorHistoricoKPI();
        kpiRefrescarWidgets(false);
        console.log("✅ KPI GERENCIAL DESDE FIREBASE");
    }).catch(e => console.error("❌ ERROR CARGANDO KPI GERENCIAL", e));
}

// Versión única (la validada): restaura la data solo si tiene la estructura correcta
function cargarFinancieroFirebase() {
    if (typeof db === "undefined") return;
    db.ref("kpiFinanciero").once("value").then(snap => {
        const d = snap.val();
        const div = document.getElementById("resumenFinanciero");
        if (!d) return;
        if (Array.isArray(d.datos) && d.datos.length) {
            const ok = Object.keys(d.datos[0] || {}).some(k => KU.key(k) === "FECHADESEMBOLSO");
            if (ok) {
                KU.lsSet("financiero", d.datos);
                mostrarResumenFinanciero();
                window.dispatchEvent(new Event("carteraActualizadaKPI"));
                kpiRefrescarWidgets(false);
                console.log("✅ KPI FINANCIERO RESTAURADO DESDE FIREBASE");
            } else {
                console.warn("⚠️ Firebase contiene datos financieros antiguos. No se procesarán.");
            }
        } else if (div && d.html) {
            div.innerHTML = d.html;
        }
    }).catch(e => console.error("❌ ERROR CARGANDO KPI FINANCIERO:", e));
}

function guardarDatosFinancieros(datos) {
    if (typeof db === "undefined") return;
    // Firebase no admite  . # $ / [ ]  en nombres de campo
    const limpios = datos.map(fila => {
        const nf = {};
        Object.keys(fila).forEach(k => { nf[String(k).replace(/[.#$\/\[\]]/g, "").trim()] = fila[k]; });
        return nf;
    });
    db.ref("kpiFinanciero/datos").set(limpios)
        .then(() => console.log("✅ Datos financieros guardados:", limpios.length))
        .catch(e => console.error("❌ Error guardando datos financieros:", e));
}

// ======================================================
// 11. KPI FINANCIERO
// ======================================================
function toggleKPI(asesor) {
    const d = document.getElementById("detalle_" + asesor);
    if (d) d.style.display = d.style.display === "none" ? "block" : "none";
}

function mostrarPanel(panel) {
    ["resumen", "asesores", "rentabilidad", "clientes"].forEach(p => {
        const el = document.getElementById("panel" + p.charAt(0).toUpperCase() + p.slice(1));
        if (el) el.style.display = p === panel ? "block" : "none";
    });
}

function mostrarResumenFinanciero() {
    const cont = document.getElementById("resumenFinanciero");
    const data = KU.ls("financiero", []);
    if (!cont) return;
    if (!data.length) { cont.innerHTML = ""; return; }

    const f0 = data[0];
    const kF = KU.col(f0, ["Fecha Desembolso"]), kS = KU.col(f0, KPI_COLS.saldo.slice(0, 1)), kD = KU.col(f0, KPI_COLS.dias);
    const kA = KU.col(f0, KPI_COLS.asesor), kPr = KU.col(f0, ["Producto"]), kDni = KU.col(f0, ["DNI"]);
    const kInt = KU.col(f0, ["Interes Devengado", "Interés Devengado"]), kCo = KU.col(f0, ["Costo por Desembolso"]);
    const kMo = KU.col(f0, ["Monto Otorgado"]), kCP = KU.col(f0, ["CP"]), kCC = KU.col(f0, ["CC"]);
    const kAp = KU.col(f0, ["Apellido Paterno"]), kAm = KU.col(f0, ["Apellido Materno"]), kNo = KU.col(f0, ["Nombre"]);

    // Fecha más reciente = mes de consulta
    const fechas = data.map(c => KU.fecha(kF ? c[kF] : null));
    let ultima = null;
    fechas.forEach(f => { if (f && (!ultima || f > ultima)) ultima = f; });
    if (!ultima) { alert("No se encontró ninguna fecha de desembolso válida"); return; }
    const mesC = ultima.getUTCMonth(), anioC = ultima.getUTCFullYear();
    KU.lsSet("periodoProduccionKPI", anioC + "-" + String(mesC + 1).padStart(2, "0"));

    let carteraTotal = 0, capitalVencido = 0, moraTotal = 0, carteraSana = 0, rentab = 0, costoDes = 0, criticos = 0;
    const rankAs = {}, cliAs = {}, rentAs = {}, vencAs = {}, cartProd = {}, vencProd = {}, cliProd = {};

    data.forEach((c, i) => {
        const saldo = KU.num(c[kS]), atraso = KU.num(c[kD]);
        const as = KU.norm((kA && c[kA]) || "SIN ASESOR");
        const pr = KU.norm((kPr && c[kPr]) || "SIN PRODUCTO");
        const dni = String((kDni && c[kDni]) || "").trim();
        const interes = KU.num(kInt && c[kInt]);

        if (atraso >= 1) moraTotal += saldo;
        (cliAs[as] || (cliAs[as] = new Set()));
        (cliProd[pr] || (cliProd[pr] = new Set()));
        if (dni) { cliAs[as].add(dni); cliProd[pr].add(dni); }
        cartProd[pr] = (cartProd[pr] || 0) + saldo;
        rankAs[as] = (rankAs[as] || 0) + saldo;
        if (atraso > 0) vencProd[pr] = (vencProd[pr] || 0) + saldo;
        if (atraso > 30) vencAs[as] = (vencAs[as] || 0) + saldo;
        rentab += interes;
        rentAs[as] = (rentAs[as] || 0) + interes;

        const f = fechas[i];
        if (f && f.getUTCMonth() === mesC && f.getUTCFullYear() === anioC) costoDes += KU.num(kCo && c[kCo]);

        carteraTotal += saldo;
        if (atraso > 30) { capitalVencido += saldo; criticos++; } else carteraSana += saldo;
    });

    const pct = (a, b) => b > 0 ? (a / b * 100) : 0;
    const moraPct = pct(capitalVencido, carteraTotal).toFixed(2);
    const S = v => "S/" + Number(v || 0).toLocaleString("es-PE");
    const esAdmin = as => KU.asesor(as) === "ADMIN";
    const medalla = i => i === 0 ? "🥇" : i === 1 ? "🥈" : "🥉";

    const rankingHTML = Object.entries(rankAs).filter(([a]) => !esAdmin(a)).sort((a, b) => b[1] - a[1]).slice(0, 7).map(([a, v], i) => {
        const n = cliAs[a] ? cliAs[a].size : 0;
        return `<div class="fin-fila"><span>${medalla(i)} <b>${KU.esc(a)}</b></span><span>👥 ${n}</span><span>💰 ${Math.round(v / 1000)}K</span><span>🎯 ${Math.round(n > 0 ? v / n : 0)}</span></div>`;
    }).join("");

    const productos = Object.entries(cartProd).sort((a, b) => b[1] - a[1]);
    const rankingProductoHTML = productos.map(([p, v]) =>
        `<div class="fin-fila"><span>💰 <b>${KU.esc(p)}</b></span><span>👥 ${cliProd[p].size}</span><span>💵 ${Math.round(v / 1000)}K</span><span>📈 ${pct(v, carteraTotal).toFixed(1)}%</span></div>`).join("");

    const moraProductoHTML = productos.map(([p, v]) => {
        const venc = vencProd[p] || 0, mora = pct(venc, v);
        const [color, fondo, borde] = mora <= 5 ? ["#159447", "#F2FAF4", "#22C55E"] : mora <= 10 ? ["#D99A1A", "#FFF9EF", "#D99A1A"] : ["#D64545", "#FFF3F3", "#EF4444"];
        return `<div class="fin-prod" data-producto="${KU.esc(p)}" style="background:${fondo};border-left-color:${borde}">
            <div style="font-size:18px;font-weight:700;margin-bottom:8px">${KU.esc(p)}</div>
            👥 Clientes: <b>${cliProd[p].size}</b><br>💰 Cartera: <b>${S(v)}</b><br>📍 Vencido: <b>${S(venc)}</b><br>📉 Mora: <b style="color:${color}">${mora.toFixed(1)}%</b></div>`;
    }).join("");

    const nombreDe = c => [kAp && c[kAp], kAm && c[kAm], kNo && c[kNo]].map(x => String(x || "").trim()).filter(Boolean).join(" ");
    const topClientesHTML = [...data].sort((a, b) => KU.num(b[kS]) - KU.num(a[kS])).slice(0, 30).map((c, i) => `
        <div class="fin-fila" style="font-size:13px;border-radius:10px">
            <div style="display:flex;flex-direction:column">
                <span style="font-weight:700">${i + 1}. ${KU.esc(nombreDe(c))}</span>
                <span style="font-size:11px;color:#667783">👤 ${KU.esc((kA && c[kA]) || "SIN ASESOR")}</span>
                <span style="font-size:11px;color:#667783">📦 ${KU.esc((kPr && c[kPr]) || "")}</span>
            </div>
            <div style="text-align:right;font-weight:700;color:#159447">💰 ${S(KU.num(c[kS]))}</div>
        </div>`).join("");

    const rentabilidadHTML = Object.entries(rentAs).sort((a, b) => b[1] - a[1]).map(([a, v], i) =>
        `<div class="fin-fila" style="border-radius:10px"><span>${i < 3 ? medalla(i) : "🏅"} ${KU.esc(a)}</span><span>💰 ${S(Math.round(v))}</span></div>`).join("");

    // FIX 2: mora del asesor = vencido (>30 días) ÷ CARTERA TOTAL del asesor
    const moraAsesorHTML = Object.keys(rankAs).map(a =>
        `<div class="fin-fila" style="border-radius:10px"><span>👨‍💼 ${KU.esc(a)}</span><span>📉 ${pct(vencAs[a] || 0, rankAs[a]).toFixed(1)}%</span></div>`).join("");

    const fc = (ico, lab, val, cls) => `<div class="fin-card ${cls || ""}"><div class="fin-ico">${ico}</div><div>${lab}</div><div class="fin-val">${val}</div></div>`;
    const nav = (ico, txt, panel) => `<div class="card-resumen" onclick="mostrarPanel('${panel}')">${ico}<br>${txt}</div>`;

    cont.innerHTML = `
    <div class="fin-nav">
        ${nav("📊", "Resumen", "resumen")}${nav("👨‍💼", "Asesores", "asesores")}${nav("💰", "Rentabilidad", "rentabilidad")}
        ${nav("📦", "Productos", "resumen")}${nav("📉", "Mora", "resumen")}${nav("🏆", "Clientes", "clientes")}
    </div>

    <div id="panelResumen" style="display:block">
        <div class="fin-grid">
            ${fc("💰", "Cartera Total", S(carteraTotal))}${fc("💵", "Capital Vencido", S(capitalVencido))}
            ${fc("💸", "Costo Desembolso", S(costoDes))}${fc("📉", "% Mora", moraPct + "%")}
            ${fc("🚨", "Clientes +30", criticos)}${fc("🔴", "Mora Total (+1)", S(moraTotal), "rojo")}
            ${fc("📈", "Rentabilidad", S(rentab))}
        </div>
        <div class="fin-duo">
            <div style="background:#159447"><div style="font-size:24px">🟢</div><div>Cartera Sana</div><div class="fin-val">${S(carteraSana)}</div></div>
            <div style="background:#D64545"><div style="font-size:24px">🔴</div><div>Cartera Vencida</div><div class="fin-val">${S(capitalVencido)}</div></div>
        </div>
        <div class="fin-fila" style="justify-content:center;font-weight:700;margin-top:10px">
            🟢 ${pct(carteraSana, carteraTotal).toFixed(1)}% &nbsp;|&nbsp; 🔴 ${pct(capitalVencido, carteraTotal).toFixed(1)}%
        </div>
    </div>

    <div id="panelAsesores" style="display:none"><h3 class="fin-h3">👨‍💼 Ranking Asesores</h3>${rankingHTML}</div>

    <hr style="margin:15px 0">
    <h3 class="fin-h3">📊 Cartera por Producto</h3>${rankingProductoHTML}
    <hr style="margin:15px 0">
    <h3 class="fin-h3">📉 Mora por Producto</h3>
    <div id="listaProductos">${moraProductoHTML}</div>
    <div id="detalleProducto" style="display:none"></div>
    <hr style="margin:15px 0">

    <div id="panelRentabilidad" style="display:none">
        <h3 class="fin-h3">💰 RENTABILIDAD POR ASESOR</h3>${rentabilidadHTML}
        <hr style="margin:15px 0">
        <h3 class="fin-h3">📉 MORA POR ASESOR</h3>${moraAsesorHTML}
    </div>

    <div id="panelClientes" style="display:none"><h3 class="fin-h3">🏆 TOP 30 CLIENTES</h3>${topClientesHTML}</div>`;

    // Guarda columnas usadas por el detalle de producto
    window.__kpiColsDetalle = { kPr, kD, kMo, kCP, kCC, kAp, kAm, kNo };
}

function mostrarDetalleProducto(producto) {
    const data = KU.ls("financiero", []);
    const k = window.__kpiColsDetalle || {};
    const objetivo = KU.norm(producto);
    const clientes = data.filter(c => KU.norm((k.kPr && c[k.kPr]) || "") === objetivo)
        .sort((a, b) => KU.num(b[k.kD]) - KU.num(a[k.kD]));
    const nombre = c => [k.kAp && c[k.kAp], k.kAm && c[k.kAm], k.kNo && c[k.kNo]].map(x => String(x || "").trim()).filter(Boolean).join(" ");
    const S = v => "S/" + KU.num(v).toLocaleString("es-PE");

    const filasPC = clientes.map((c, i) => `<tr><td>${i + 1}</td><td>${KU.esc(nombre(c))}</td><td>${S(c[k.kMo])}</td><td>${KU.num(c[k.kD])}</td><td>${S(c[k.kCP])}</td><td>${S(c[k.kCC])}</td></tr>`).join("");
    const filasMov = clientes.map(c => `
        <div class="cardDetalle"><div class="nombre">👤 ${KU.esc(nombre(c))}</div>
        <div class="fila"><span>💰 ${S(c[k.kMo])}</span><span>⏳ ${KU.num(c[k.kD])} días</span></div>
        <div class="fila"><span>CP</span><b>${S(c[k.kCP])}</b></div><div class="fila"><span>CC</span><b>${S(c[k.kCC])}</b></div></div>`).join("");

    const det = document.getElementById("detalleProducto"), lista = document.getElementById("listaProductos");
    if (!det || !lista) return;
    det.innerHTML = `
        <div style="margin-bottom:15px"><button onclick="volverProductos()" style="width:100%;padding:14px;border:none;border-radius:12px;background:#123F63;color:#fff;font-weight:700;cursor:pointer">← Volver a Productos</button></div>
        <div style="background:#fff;border-radius:16px;padding:16px;border:1px solid #DEE4EA">
            <h2 style="margin:0;text-align:center;color:#123F63">${KU.esc(producto)}</h2>
            <p style="text-align:center">👥 ${clientes.length} Clientes</p>
            <div class="detallePC"><table style="width:100%;border-collapse:collapse">
                <thead><tr><th>#</th><th>Nombre y Apellido</th><th>Monto</th><th>Días</th><th>CP</th><th>CC</th></tr></thead>
                <tbody>${filasPC}</tbody></table></div>
            <div class="detalleMobile">${filasMov}</div>
        </div>`;
    lista.style.display = "none";
    det.style.display = "block";
    det.scrollIntoView({ behavior: "smooth", block: "start" });
}

function volverProductos() {
    const det = document.getElementById("detalleProducto"), lista = document.getElementById("listaProductos");
    if (det) det.style.display = "none";
    if (lista) { lista.style.display = "block"; lista.scrollIntoView({ behavior: "smooth", block: "start" }); }
}

// ======================================================
// 12. CARGAS DE EXCEL
// ======================================================

// Busca la fila de encabezados que contiene una columna dada
function kpiFilaEncabezado(matriz, nombreColumna, maxFilas = 40) {
    const buscado = KU.key(nombreColumna);
    for (let i = 0; i < Math.min(matriz.length, maxFilas); i++) {
        if ((matriz[i] || []).some(c => KU.key(c) === buscado)) return i;
    }
    return -1;
}

function cargarExcelFinanciero() {
    const input = document.getElementById("excelFinanciero");
    if (!input || !input.files.length) { alert("Seleccione el archivo financiero."); return; }
    const archivo = input.files[0];
    const lector = new FileReader();

    lector.onload = e => {
        try {
            const wb = XLSX.read(new Uint8Array(e.target.result), { type: "array" });
            const hoja = wb.Sheets[wb.SheetNames[0]];
            const matriz = XLSX.utils.sheet_to_json(hoja, { header: 1, defval: "" });
            const fe = kpiFilaEncabezado(matriz, "Fecha Desembolso");
            if (fe === -1) { alert("❌ No se encontró la columna 'Fecha Desembolso' en el Excel."); console.log("Primeras filas:", matriz.slice(0, 10)); return; }

            const json = XLSX.utils.sheet_to_json(hoja, { range: fe, defval: "" });
            if (!json.length) { alert("❌ El Excel no contiene registros."); return; }

            // Normaliza el nombre de la columna de fecha
            const kF = Object.keys(json[0]).find(x => KU.key(x) === "FECHADESEMBOLSO");
            if (kF && kF !== "Fecha Desembolso") json.forEach(f => { f["Fecha Desembolso"] = f[kF]; delete f[kF]; });

            const validas = json.reduce((n, c) => n + (KU.fecha(c["Fecha Desembolso"]) ? 1 : 0), 0);
            if (!validas) { alert("❌ El Excel tiene la columna Fecha Desembolso, pero no contiene fechas válidas."); return; }

            if (!KU.lsSet("financiero", json)) { alert("❌ La data es muy grande para guardarla en este navegador."); return; }
            KU.lsSet("nombreFinanciero", archivo.name);
            KU.lsSet("fechaFinanciero", new Date().toLocaleString());

            const act = document.getElementById("archivoFinancieroActivo");
            if (act) act.textContent = "📂 Archivo vigente: " + archivo.name;

            mostrarResumenFinanciero();
            window.dispatchEvent(new Event("carteraActualizadaKPI"));
            kpiRefrescarWidgets(true);                 // guarda el saldo del día en Firebase
            guardarDatosFinancieros(json);
            setTimeout(() => { if (typeof guardarFinancieroFirebase === "function") guardarFinancieroFirebase(); }, 1000);

            alert("✅ Excel financiero cargado y actualizado correctamente.");
        } catch (err) {
            console.error("❌ ERROR CARGANDO EXCEL FINANCIERO:", err);
            alert("❌ Error al cargar el Excel financiero. Revise la consola.");
        }
    };
    lector.readAsArrayBuffer(archivo);
}

function cargarMetasKPI() {
    const archivo = document.getElementById("excelMetas").files[0];
    if (!archivo) { alert("Seleccione el archivo de metas."); return; }
    const lector = new FileReader();

    lector.onload = e => {
        try {
            const wb = XLSX.read(new Uint8Array(e.target.result), { type: "array" });
            const hoja = wb.Sheets[wb.SheetNames[0]];
            const matriz = XLSX.utils.sheet_to_json(hoja, { header: 1, defval: "", raw: true });

            let fe = -1;
            for (let i = 0; i < Math.min(matriz.length, 30); i++) {
                const fila = matriz[i].map(v => KU.norm(v));
                if (fila.some(v => v.includes("ASESOR")) && fila.some(v => v.includes("COLOCACION")) && fila.some(v => v.includes("OPERACIONES"))) { fe = i; break; }
            }
            if (fe === -1) { alert("❌ No se encontraron los encabezados ASESOR, COLOCACIÓN y OPERACIONES en el archivo de metas."); return; }

            const json = XLSX.utils.sheet_to_json(hoja, { range: fe, defval: "", raw: true }).map(fila => {
                const claves = Object.keys(fila);
                const buscar = pats => claves.find(c => pats.some(p => KU.norm(c).includes(p)));
                const cA = buscar(["ASESOR"]), cC = buscar(["COLOCACION"]), cO = buscar(["OPERACIONES"]);
                const cCli = claves.find(c => KU.norm(c) === "CLIENTES");
                const s = { ...fila };
                if (cA) s["Asesor (A)"] = String(fila[cA] || "").trim();
                if (cC) s["COLOCACION"] = fila[cC];
                if (cO) s["OPERACIONES"] = fila[cO];
                if (cCli) s["META CLIENTES"] = KU.num(fila[cCli]);
                return s;
            }).filter(f => String(f["Asesor (A)"] || "").trim() !== "");

            if (!json.length) { alert("❌ Se encontró la estructura del Excel, pero no se encontraron asesores con datos."); return; }

            KU.lsSet("metasKPI", json);
            KU.lsSet("nombreMetaKPI", archivo.name);
            KU.lsSet("fechaMetaKPI", new Date().toLocaleString());

            const prod = KU.ls("produccionKPI", []);
            if (prod.length) generarKPI(prod);

            const ma = document.getElementById("metaActivaKPI");
            if (ma) { ma.style.display = "block"; ma.textContent = "🎯 Metas activas: " + archivo.name + " • " + json.length + " asesores"; }
            alert("✅ Metas cargadas correctamente. " + json.length + " asesores detectados.");
        } catch (err) {
            console.error("❌ ERROR CARGANDO METAS:", err);
            alert("❌ Error al leer el archivo de metas.");
        }
    };
    lector.readAsArrayBuffer(archivo);
}

// Índice de la columna "<palabra> <MES>" con el mes más reciente
function kpiIdxUltimoMes(fila, palabra) {
    let mejor = -1, mejorMes = -1;
    fila.forEach((v, i) => {
        if (!v.includes(palabra)) return;
        KPI_CFG.MESES.forEach((m, mi) => { if (kpiMesCoincide(v, m) && mi > mejorMes) { mejorMes = mi; mejor = i; } });
    });
    return mejor;
}

function cargarMetasCobranza() {
    const input = document.getElementById("excelMetasCobranza");
    const archivo = input.files[0];
    if (!archivo) { alert("Seleccione el archivo de metas de cobranza."); return; }
    const lector = new FileReader();

    lector.onload = e => {
        try {
            const wb = XLSX.read(new Uint8Array(e.target.result), { type: "array" });
            const matriz = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: "", raw: true });

            let fe = -1, cols = {};
            for (let i = 0; i < Math.min(matriz.length, 30); i++) {
                const fila = matriz[i].map(KU.norm);
                const iU = fila.findIndex(v => v.includes("COBRADOR") || v === "USUARIO" || v === "ASESOR");
                const iMS = fila.findIndex(v => v.includes("REDUCCION SALDO VENCIDO") || v.includes("META REDUCCION SALDO"));
                const iMO = fila.findIndex(v => v.includes("REDUCCION OPERACIONES VENCIDAS") || v.includes("META REDUCCION OPERACIONES"));
                let iSI = fila.findIndex(v => v.includes("SALDO INICIAL")); if (iSI === -1) iSI = kpiIdxUltimoMes(fila, "MORA");
                let iOI = fila.findIndex(v => v.includes("OPERACIONES INICIALES")); if (iOI === -1) iOI = kpiIdxUltimoMes(fila, "CLIENTES");
                if ([iU, iMS, iMO, iSI, iOI].every(x => x !== -1)) { fe = i; cols = { u: iU, ms: iMS, mo: iMO, si: iSI, oi: iOI }; break; }
            }
            if (fe === -1) { alert("❌ No se reconocieron los encabezados del Excel de metas de cobranza."); console.error("ENCABEZADOS:", matriz); return; }

            const metas = [];
            for (let i = fe + 1; i < matriz.length; i++) {
                const f = matriz[i];
                const usuario = String(f[cols.u] || "").trim().toUpperCase();
                if (!usuario) continue;
                metas.push({
                    "Usuario": usuario,
                    "Meta Reduccion Saldo": KU.num(f[cols.ms]),
                    "Meta Reduccion Operaciones": KU.num(f[cols.mo]),
                    "Saldo Inicial": KU.num(f[cols.si]),
                    "Operaciones Iniciales": KU.num(f[cols.oi])
                });
            }

            const m = metas.find(x => KU.asesor(x["Usuario"]) === KPI_CFG.COBRANZA_USER);
            if (!m) { alert("❌ El archivo no contiene metas para " + KPI_CFG.COBRANZA_USER + "."); return; }

            KU.lsSet("metasCobranza", metas);
            KU.lsSet("nombreMetaCobranza", archivo.name);
            KU.lsSet("fechaMetaCobranza", new Date().toLocaleString("es-PE"));

            const w = document.getElementById("kpiCobranzaWrapper");
            if (w) w.innerHTML = generarKpiCobranza();

            alert("✅ METAS DE COBRANZA CARGADAS\n\nUsuario: " + m["Usuario"] +
                "\nMeta reducción saldo: S/ " + m["Meta Reduccion Saldo"].toLocaleString("es-PE") +
                "\nMeta reducción operaciones: " + m["Meta Reduccion Operaciones"] +
                "\nSaldo inicial: S/ " + m["Saldo Inicial"].toLocaleString("es-PE") +
                "\nOperaciones iniciales: " + m["Operaciones Iniciales"] +
                "\n\n📉 Solo se actualizó el KPI de Cobranza.");
            input.value = "";
        } catch (err) {
            console.error("❌ ERROR METAS COBRANZA:", err);
            alert("❌ Error al procesar las metas de cobranza.\n\n" + err.message);
        }
    };
    lector.readAsArrayBuffer(archivo);
}

function cargarExcelKPI() {
    const archivo = document.getElementById("excelKPI").files[0];
    if (!archivo) { alert("Seleccione el archivo de producción."); return; }
    const lector = new FileReader();

    lector.onload = e => {
        try {
            const wb = XLSX.read(new Uint8Array(e.target.result), { type: "array" });
            const hoja = wb.Sheets[wb.SheetNames[0]];
            const matriz = XLSX.utils.sheet_to_json(hoja, { header: 1, defval: "" });
            let fe = kpiFilaEncabezado(matriz, "Fecha Desembolso", 30);
            if (fe === -1) fe = 6;                       // respaldo: formato histórico (fila 7)
            const json = XLSX.utils.sheet_to_json(hoja, { range: fe, defval: "" });
            if (!json.length) { alert("❌ El Excel de producción no contiene registros."); return; }

            if (!KU.lsSet("produccionKPI", json)) { alert("❌ La data es muy grande para guardarla en este navegador."); return; }
            KU.lsSet("nombreProduccionKPI", archivo.name);
            KU.lsSet("fechaProduccionKPI", new Date().toLocaleString());

            alert("✅ Producción cargada correctamente.");
            generarKPI(json);
        } catch (err) {
            console.error("❌ ERROR CARGANDO PRODUCCIÓN:", err);
            alert("❌ Error al leer el archivo de producción.");
        }
    };
    lector.readAsArrayBuffer(archivo);
}

// ======================================================
// ARCHIVOS ACTIVOS E INICIALIZACIÓN
// ======================================================
function mostrarArchivosActivos() {
    const div = document.getElementById("metaActivaKPI");
    const nM = localStorage.getItem("nombreMetaKPI"), fM = localStorage.getItem("fechaMetaKPI");
    const nP = localStorage.getItem("nombreProduccionKPI"), fP = localStorage.getItem("fechaProduccionKPI");
    if (div) {
        let h = "";
        if (nM) h += `📅 Meta vigente: ${KU.esc(nM)}<br>🕒 Cargada: ${KU.esc(fM)}`;
        if (nP) h += `${h ? "<br><br>" : ""}📂 Producción vigente: ${KU.esc(nP)}<br>🕒 Cargada: ${KU.esc(fP)}`;
        if (h) div.innerHTML = h;
    }
    const arch = document.getElementById("archivoFinancieroActivo");
    if (arch) arch.textContent = "📂 Archivo vigente: " + (localStorage.getItem("nombreFinanciero") || "Sin archivo");
}

function iniciarKPI() {
    kpiInyectarEstilos();
    mostrarArchivosActivos();
    cargarGerencialFirebase();
    try { cargarFinancieroFirebase(); } catch (e) { console.error("❌ ERROR INICIANDO KPI FINANCIERO:", e); }
    kpiAplicarPermisos();
}

kpiInyectarEstilos();
window.addEventListener("load", iniciarKPI);

// ======================================================
// FUNCIONES EXPUESTAS AL HTML
// ======================================================
Object.assign(window, {
    generarKPI, cargarMetasKPI, cargarExcelKPI, cargarMetasCobranza, cargarExcelFinanciero,
    mostrarResumenFinanciero, mostrarDetalleProducto, volverProductos, mostrarPanel, toggleKPI,
    mostrarMorososKPI, cerrarKPIHistorico, consultarKPIHistorico, volverKPIActual,
    cargarGerencialFirebase, cargarFinancieroFirebase
});

console.log("✅ KPI CREDICOMPANY listo");
