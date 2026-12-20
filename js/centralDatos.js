/* ============================================================
   CREDICOMPANY - CENTRO ÚNICO DE CARGA
   Distribuye una selección de archivo a los procesadores actuales.
   IMPORTANTE: No interviene en #excelFile ni en cargarExcel()
   del módulo Gestión de Cobranzas.
   ============================================================ */
(function(){
  "use strict";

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
    const input = asignarArchivo(id, archivo);
    input.dispatchEvent(new Event("change", {bubbles:true}));
  }

  function estado(id, archivo){
    const el = document.getElementById(id);
    if(el) el.textContent = "Cargado: " + archivo.name + " · " + new Date().toLocaleString("es-PE");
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

  function iniciar(){
    const data = document.getElementById("ccuDataGeneral");
    const ingresos = document.getElementById("ccuIngresos");
    const egresos = document.getElementById("ccuEgresos");
    if(!data || !ingresos || !egresos) return;

    data.addEventListener("change", function(){
      const archivo = this.files && this.files[0];
      if(!validarArchivo(archivo)){ aviso("Seleccione un archivo Excel válido para DATA GENERAL.", true); return; }
      try{
        // Tres módulos reutilizan sus validadores y transformaciones existentes.
        dispararCambio("excelCarteraCrecimiento", archivo);
        dispararCambio("excelDataGeneralResultado", archivo);
        dispararCambio("excelFinanciero", archivo);
        estado("ccuEstadoDataGeneral", archivo);
        aviso("DATA GENERAL distribuida a Crecimiento de Cartera, Resultado Mensual y KPI Financiero. Revise los avisos de validación de cada módulo.", false);
        localStorage.setItem("ccuFechaDataGeneral", new Date().toISOString());
        localStorage.setItem("ccuNombreDataGeneral", archivo.name);
      }catch(error){ console.error("Centro de carga - DATA GENERAL:", error); aviso("No se pudo distribuir DATA GENERAL: " + error.message, true); }
    });

    ingresos.addEventListener("change", function(){
      const archivo = this.files && this.files[0];
      if(!validarArchivo(archivo)){ aviso("Seleccione un archivo Excel válido para INGRESOS.", true); return; }
      try{
        // Resultado Mensual y Crecimiento de Cartera reciben el mismo archivo.
        dispararCambio("excelIngresos", archivo);
        dispararCambio("excelAmortizaciones", archivo);
        estado("ccuEstadoIngresos", archivo);
        aviso("INGRESOS distribuido a Resultado Mensual y Crecimiento de Cartera. Revise los avisos de validación.", false);
        localStorage.setItem("ccuFechaIngresos", new Date().toISOString());
        localStorage.setItem("ccuNombreIngresos", archivo.name);
      }catch(error){ console.error("Centro de carga - INGRESOS:", error); aviso("No se pudo distribuir INGRESOS: " + error.message, true); }
    });

    egresos.addEventListener("change", function(){
      const archivo = this.files && this.files[0];
      if(!validarArchivo(archivo)){ aviso("Seleccione un archivo Excel válido para EGRESOS.", true); return; }
      try{
        dispararCambio("excelGastos", archivo);
        estado("ccuEstadoEgresos", archivo);
        aviso("EGRESOS distribuido a Resultado Mensual. Revise el aviso de validación.", false);
        localStorage.setItem("ccuFechaEgresos", new Date().toISOString());
        localStorage.setItem("ccuNombreEgresos", archivo.name);
      }catch(error){ console.error("Centro de carga - EGRESOS:", error); aviso("No se pudo distribuir EGRESOS: " + error.message, true); }
    });
  }

  if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar);
  else iniciar();
})();
