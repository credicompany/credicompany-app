/* ============================================================
   CREDICOMPANY - CENTRO ÚNICO DE CARGA
   Distribuye una selección de archivo a los procesadores actuales.

   CONTROL DE ACCESO:
   - Solo permite distribuir archivos cuando el login establece:
       window.esAdmin === true
       window.usuarioAutenticado === "admin"
   - Operaciones y asesores no pueden ejecutar la distribución.
   - No interviene en #excelFile ni en cargarExcel()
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
