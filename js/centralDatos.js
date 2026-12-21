/* ============================================================
   CREDICOMPANY - CENTRO ÚNICO DE CARGA
   Distribuye una selección de archivo a los procesadores actuales.

   CONTROL DE ACCESO:
   - Solo permite distribuir archivos cuando el login establece:
       window.esAdmin === true
       window.usuarioAutenticado === "admin"
   - Operaciones y asesores no pueden ejecutar la distribución.
   - No interviene en #excelFile ni en cargarExcel()
/* ============================================================
   CREDICOMPANY - CENTRO ÚNICO DE CARGA
   PERSISTENCIA PERMANENTE EN FIREBASE
   ============================================================ */

(function(){
  "use strict";

  const RUTA_FIREBASE = "centroUnicoCarga/estado";

  const MODULOS = {
    dataGeneral: {
      input: "ccuDataGeneral",
      estado: "ccuEstadoDataGeneral",
      nombre: "ccuNombreDataGeneral",
      fecha: "ccuFechaDataGeneral"
    },
    ingresos: {
      input: "ccuIngresos",
      estado: "ccuEstadoIngresos",
      nombre: "ccuNombreIngresos",
      fecha: "ccuFechaIngresos"
    },
    egresos: {
      input: "ccuEgresos",
      estado: "ccuEstadoEgresos",
      nombre: "ccuNombreEgresos",
      fecha: "ccuFechaEgresos"
    }
  };

  let iniciado = false;

  // ------------------------------------------------------------
  // PERMISOS
  // ------------------------------------------------------------

  function esAdministradorAutorizado(){
    return window.esAdmin === true &&
      String(window.usuarioAutenticado || "")
        .trim().toLowerCase() === "admin";
  }

  function bloquearSiNoEsAdministrador(){
    if(esAdministradorAutorizado()) return false;

    aviso(
      "Acceso denegado. Centro exclusivo del administrador.",
      true
    );

    console.warn("Centro de carga: acceso no autorizado.");

    Object.values(MODULOS).forEach(function(m){
      const input = document.getElementById(m.input);
      if(input) input.value = "";
    });

    return true;
  }

  // ------------------------------------------------------------
  // AVISOS
  // ------------------------------------------------------------

  function aviso(mensaje, error){
    const el = document.getElementById("ccuAviso");

    if(!el) return;

    el.textContent = mensaje;
    el.style.color = error ? "#B91C1C" : "#166534";
  }

  function formatearFecha(fecha){
    if(!fecha) return "";

    const d = new Date(fecha);

    if(isNaN(d.getTime())) return "";

    return d.toLocaleString("es-PE", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true
    });
  }

  // ------------------------------------------------------------
  // FIREBASE
  // ------------------------------------------------------------

  function obtenerReferenciaFirebase(){
    if(
      typeof firebase === "undefined" ||
      !firebase.database
    ){
      throw new Error("Firebase Database no está disponible.");
    }

    return firebase.database().ref(RUTA_FIREBASE);
  }

  // ------------------------------------------------------------
  // GUARDAR ESTADO LOCAL Y FIREBASE
  // ------------------------------------------------------------

  function guardarEstadoLocal(tipo, registro){
    const m = MODULOS[tipo];

    localStorage.setItem(m.nombre, registro.nombre);
    localStorage.setItem(m.fecha, registro.fecha);
  }

  function guardarEstadoFirebase(tipo, registro){
    const datos = {};

    datos[tipo] = registro;

    return obtenerReferenciaFirebase().update(datos);
  }

  async function registrarCarga(tipo, archivo){

    const registro = {
      nombre: archivo.name,
      fecha: new Date().toISOString(),
      usuario: String(
        window.usuarioAutenticado || "admin"
      ),
      estado: "DISTRIBUIDO"
    };

    // Respaldo local inmediato.
    guardarEstadoLocal(tipo, registro);

    // Mostrar estado mientras se confirma Firebase.
    pintarEstado(tipo, registro);

    try{

      await guardarEstadoFirebase(tipo, registro);

      console.log(
        "Centro de carga: registro guardado en Firebase.",
        tipo,
        registro
      );

      return true;

    }catch(error){

      console.error(
        "Error guardando estado en Firebase:",
        error
      );

      aviso(
        "El archivo fue distribuido, pero no se confirmó su registro permanente en Firebase. Revise la conexión o permisos.",
        true
      );

      return false;
    }
  }

  // ------------------------------------------------------------
  // MOSTRAR ESTADO
  // ------------------------------------------------------------

  function pintarEstado(tipo, registro){

    const m = MODULOS[tipo];

    const el = document.getElementById(m.estado);

    if(!el || !registro) return;

    el.textContent =
      "Cargado: " + registro.nombre +
      " · " + formatearFecha(registro.fecha);

    el.style.color = "#166534";
  }

  function mostrarSinCarga(tipo){

    const m = MODULOS[tipo];

    const el = document.getElementById(m.estado);

    if(el){
      el.textContent = "Sin actualización registrada";
      el.style.color = "#64748B";
    }
  }

  // ------------------------------------------------------------
  // RECUPERAR REGISTROS AL ABRIR LA APP
  // ------------------------------------------------------------

  function recuperarEstadoLocal(){

    const resultado = {};

    Object.keys(MODULOS).forEach(function(tipo){

      const m = MODULOS[tipo];

      const nombre = localStorage.getItem(m.nombre);
      const fecha = localStorage.getItem(m.fecha);

      if(nombre && fecha){
        resultado[tipo] = {
          nombre: nombre,
          fecha: fecha,
          estado: "DISTRIBUIDO"
        };
      }
    });

    return resultado;
  }

  async function recuperarEstados(){

    const local = recuperarEstadoLocal();

    try{

      const snapshot = await obtenerReferenciaFirebase()
        .once("value");

      const remoto = snapshot.val() || {};

      Object.keys(MODULOS).forEach(function(tipo){

        const registro = remoto[tipo] || local[tipo];

        if(registro && registro.nombre && registro.fecha){

          pintarEstado(tipo, registro);

          // Sincronizar respaldo local con Firebase.
          guardarEstadoLocal(tipo, registro);

        }else{

          mostrarSinCarga(tipo);
        }
      });

      console.log(
        "Centro de carga: estados recuperados desde Firebase."
      );

    }catch(error){

      console.error(
        "No se pudo recuperar el estado desde Firebase:",
        error
      );

      // Si Firebase no responde, usar el respaldo local.
      Object.keys(MODULOS).forEach(function(tipo){

        if(local[tipo]){
          pintarEstado(tipo, local[tipo]);
        }else{
          mostrarSinCarga(tipo);
        }
      });

      aviso(
        "No se pudo sincronizar con Firebase. Se muestran los registros locales disponibles.",
        true
      );
    }
  }

  // ------------------------------------------------------------
  // DISTRIBUIR ARCHIVOS
  // ------------------------------------------------------------

  function asignarArchivo(id, archivo){

    const input = document.getElementById(id);

    if(!input){
      throw new Error(
        "No se encontró el campo interno: " + id
      );
    }

    if(typeof DataTransfer === "undefined"){
      throw new Error(
        "El navegador no permite distribuir archivos."
      );
    }

    const transferencia = new DataTransfer();

    transferencia.items.add(archivo);

    input.files = transferencia.files;

    return input;
  }

  function dispararCambio(id, archivo){

    if(bloquearSiNoEsAdministrador()){
      throw new Error("Acceso denegado.");
    }

    const input = asignarArchivo(id, archivo);

    input.dispatchEvent(
      new Event("change", {bubbles:true})
    );
  }

  function validarArchivo(archivo){

    if(!archivo) return false;

    return /\.(xlsx|xls)$/i.test(archivo.name);
  }

  // ------------------------------------------------------------
  // PROCESAR DATA GENERAL
  // ------------------------------------------------------------

  async function procesarDataGeneral(archivo){

    try{

      dispararCambio("excelCarteraCrecimiento", archivo);
      dispararCambio("excelDataGeneralResultado", archivo);
      dispararCambio("excelFinanciero", archivo);

      const guardado = await registrarCarga(
        "dataGeneral",
        archivo
      );

      aviso(
        guardado
          ? "DATA GENERAL distribuida. Registro permanente confirmado en Firebase."
          : "DATA GENERAL distribuida. No se confirmó su registro permanente.",
        !guardado
      );

    }catch(error){

      console.error("DATA GENERAL:", error);

      aviso(
        "No se pudo distribuir DATA GENERAL: " + error.message,
        true
      );
    }
  }

  // ------------------------------------------------------------
  // PROCESAR INGRESOS
  // ------------------------------------------------------------

  async function procesarIngresos(archivo){

    try{

      dispararCambio("excelIngresos", archivo);
      dispararCambio("excelAmortizaciones", archivo);

      const guardado = await registrarCarga(
        "ingresos",
        archivo
      );

      aviso(
        guardado
          ? "INGRESOS distribuido. Registro permanente confirmado en Firebase."
          : "INGRESOS distribuido. No se confirmó su registro permanente.",
        !guardado
      );

    }catch(error){

      console.error("INGRESOS:", error);

      aviso(
        "No se pudo distribuir INGRESOS: " + error.message,
        true
      );
    }
  }

  // ------------------------------------------------------------
  // PROCESAR EGRESOS
  // ------------------------------------------------------------

  async function procesarEgresos(archivo){

    try{

      dispararCambio("excelGastos", archivo);

      const guardado = await registrarCarga(
        "egresos",
        archivo
      );

      aviso(
        guardado
          ? "EGRESOS distribuido. Registro permanente confirmado en Firebase."
          : "EGRESOS distribuido. No se confirmó su registro permanente.",
        !guardado
      );

    }catch(error){

      console.error("EGRESOS:", error);

      aviso(
        "No se pudo distribuir EGRESOS: " + error.message,
        true
      );
    }
  }

  // ------------------------------------------------------------
  // INICIALIZACIÓN
  // ------------------------------------------------------------

  function iniciar(){

    if(iniciado) return;

    const data = document.getElementById("ccuDataGeneral");
    const ingresos = document.getElementById("ccuIngresos");
    const egresos = document.getElementById("ccuEgresos");

    if(!data || !ingresos || !egresos){
      console.warn(
        "Centro de carga: no se encontraron los selectores."
      );
      return;
    }

    iniciado = true;

    const centro = document.getElementById(
      "centroCargaDatos"
    );

    if(centro){
      centro.style.display = "none";
    }

    // Recuperar registros anteriores.
    recuperarEstados();

    // DATA GENERAL
    data.addEventListener("change", function(){

      if(bloquearSiNoEsAdministrador()) return;

      const archivo = this.files && this.files[0];

      if(!validarArchivo(archivo)){
        aviso(
          "Seleccione un Excel válido para DATA GENERAL.",
          true
        );
        return;
      }

      procesarDataGeneral(archivo);
    });

    // INGRESOS
    ingresos.addEventListener("change", function(){

      if(bloquearSiNoEsAdministrador()) return;

      const archivo = this.files && this.files[0];

      if(!validarArchivo(archivo)){
        aviso(
          "Seleccione un Excel válido para INGRESOS.",
          true
        );
        return;
      }

      procesarIngresos(archivo);
    });

    // EGRESOS
    egresos.addEventListener("change", function(){

      if(bloquearSiNoEsAdministrador()) return;

      const archivo = this.files && this.files[0];

      if(!validarArchivo(archivo)){
        aviso(
          "Seleccione un Excel válido para EGRESOS.",
          true
        );
        return;
      }

      procesarEgresos(archivo);
    });

    console.log(
      "Centro Único de Carga inicializado correctamente."
    );
  }

  if(document.readyState === "loading"){

    document.addEventListener(
      "DOMContentLoaded",
      iniciar
    );

  }else{

    iniciar();
  }

})();

     del módulo Gestión de Cobranzas.
   ============================================================ */
(function(){
  "use strict";

  // ------------------------------------------------------------
  // VALIDACIÓN DE PERMISOS
  // ------------------------------------------------------------
  function esAdministradorAutorizado(){
    return window.esAdmin === true &&
      String(window.usuarioAutenticado || "").trim().toLowerCase() === "admin";
  }

  function bloquearSiNoEsAdministrador(){
    if(esAdministradorAutorizado()) return false;

    const aviso = document.getElementById("ccuAviso");
    if(aviso){
      aviso.textContent = "Acceso denegado. El Centro Único de Carga es exclusivo del administrador.";
      aviso.style.color = "#B91C1C";
    }

    console.warn("Centro Único de Carga: intento de uso sin permisos de administrador.");

    // Limpia los selectores si un usuario no autorizado intenta utilizarlos.
    ["ccuDataGeneral", "ccuIngresos", "ccuEgresos"].forEach(function(id){
      const input = document.getElementById(id);
      if(input) input.value = "";
    });

    return true;
  }

  // ------------------------------------------------------------
  // DISTRIBUCIÓN DE ARCHIVOS
  // ------------------------------------------------------------
  function asignarArchivo(id, archivo){
    const input = document.getElementById(id);
    if(!input) throw new Error("No se encontró el campo interno: " + id);

    if(typeof DataTransfer === "undefined"){
      throw new Error("Este navegador no permite distribuir el archivo seleccionado. Actualice Chrome o Edge.");
    }

    const transferencia = new DataTransfer();
    transferencia.items.add(archivo);
    input.files = transferencia.files;
    return input;
  }

  function dispararCambio(id, archivo){
    // Revalidar permisos antes de entregar el archivo a cada procesador.
    if(bloquearSiNoEsAdministrador()){
      throw new Error("Acceso denegado: se requiere una sesión de administrador.");
    }

    const input = asignarArchivo(id, archivo);
    input.dispatchEvent(new Event("change", {bubbles:true}));
  }

  function estado(id, archivo){
    const el = document.getElementById(id);
    if(el){
      el.textContent = "Cargado: " + archivo.name + " · " +
        new Date().toLocaleString("es-PE");
    }
  }

  function aviso(mensaje, error){
    const el = document.getElementById("ccuAviso");
    if(el){
      el.textContent = mensaje;
      el.style.color = error ? "#B91C1C" : "#166534";
    }
  }

  function validarArchivo(archivo){
    if(!archivo) return false;
    return /\.(xlsx|xls)$/i.test(archivo.name);
  }

  // ------------------------------------------------------------
  // INICIALIZACIÓN
  // Los eventos se registran aunque aún no haya iniciado sesión.
  // La autorización se verifica dentro de cada evento, después
  // de que el administrador haya iniciado sesión.
  // ------------------------------------------------------------
  function iniciar(){
    const data = document.getElementById("ccuDataGeneral");
    const ingresos = document.getElementById("ccuIngresos");
    const egresos = document.getElementById("ccuEgresos");

    if(!data || !ingresos || !egresos){
      console.warn("Centro Único de Carga: no se encontraron todos los selectores.");
      return;
    }

    // Ocultar desde el inicio. login.js lo mostrará únicamente al ADMIN.
    const centro = document.getElementById("centroCargaDatos");
    if(centro) centro.style.display = "none";

    // DATA GENERAL
    data.addEventListener("change", function(){
      if(bloquearSiNoEsAdministrador()) return;

      const archivo = this.files && this.files[0];
      if(!validarArchivo(archivo)){
        aviso("Seleccione un archivo Excel válido para DATA GENERAL.", true);
        return;
      }

      try{
        // Tres módulos reutilizan sus validadores y transformaciones existentes.
        dispararCambio("excelCarteraCrecimiento", archivo);
        dispararCambio("excelDataGeneralResultado", archivo);
        dispararCambio("excelFinanciero", archivo);

        estado("ccuEstadoDataGeneral", archivo);
        aviso(
          "DATA GENERAL distribuida a Crecimiento de Cartera, Resultado Mensual y KPI Financiero. Revise los avisos de validación de cada módulo.",
          false
        );

        localStorage.setItem("ccuFechaDataGeneral", new Date().toISOString());
        localStorage.setItem("ccuNombreDataGeneral", archivo.name);
      }catch(error){
        console.error("Centro de carga - DATA GENERAL:", error);
        aviso("No se pudo distribuir DATA GENERAL: " + error.message, true);
      }
    });

    // INGRESOS
    ingresos.addEventListener("change", function(){
      if(bloquearSiNoEsAdministrador()) return;

      const archivo = this.files && this.files[0];
      if(!validarArchivo(archivo)){
        aviso("Seleccione un archivo Excel válido para INGRESOS.", true);
        return;
      }

      try{
        // Resultado Mensual y Crecimiento de Cartera reciben el mismo archivo.
        dispararCambio("excelIngresos", archivo);
        dispararCambio("excelAmortizaciones", archivo);

        estado("ccuEstadoIngresos", archivo);
        aviso(
          "INGRESOS distribuido a Resultado Mensual y Crecimiento de Cartera. Revise los avisos de validación.",
          false
        );

        localStorage.setItem("ccuFechaIngresos", new Date().toISOString());
        localStorage.setItem("ccuNombreIngresos", archivo.name);
      }catch(error){
        console.error("Centro de carga - INGRESOS:", error);
        aviso("No se pudo distribuir INGRESOS: " + error.message, true);
      }
    });

    // EGRESOS
    egresos.addEventListener("change", function(){
      if(bloquearSiNoEsAdministrador()) return;

      const archivo = this.files && this.files[0];
      if(!validarArchivo(archivo)){
        aviso("Seleccione un archivo Excel válido para EGRESOS.", true);
        return;
      }

      try{
        dispararCambio("excelGastos", archivo);

        estado("ccuEstadoEgresos", archivo);
        aviso(
          "EGRESOS distribuido a Resultado Mensual. Revise el aviso de validación.",
          false
        );

        localStorage.setItem("ccuFechaEgresos", new Date().toISOString());
        localStorage.setItem("ccuNombreEgresos", archivo.name);
      }catch(error){
        console.error("Centro de carga - EGRESOS:", error);
        aviso("No se pudo distribuir EGRESOS: " + error.message, true);
      }
    });
  }

  if(document.readyState === "loading"){
    document.addEventListener("DOMContentLoaded", iniciar);
  }else{
    iniciar();
  }
})();
