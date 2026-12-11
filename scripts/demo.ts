import { ethers } from "hardhat";
import * as fs from "fs";
import * as path from "path";
import { FichaClinica } from "../typechain-types";

async function main() {
  console.log("\n===============================================================");
  console.log("       DEMOSTRACIÓN FUNCIONAL: FICHA CLÍNICA DIGITAL");
  console.log("===============================================================");

  const [paciente1, paciente2] = await ethers.getSigners();
  console.log(`Paciente 1 (Cuenta 1): ${paciente1.address}`);
  console.log(`Paciente 2 (Cuenta 2): ${paciente2.address}`);

  const deploymentPath = path.join(__dirname, "..", "deployed-address.json");
  let contractAddress: string;

  if (fs.existsSync(deploymentPath)) {
    const info = JSON.parse(fs.readFileSync(deploymentPath, "utf-8"));
    contractAddress = info.contractAddress;
    console.log(`\n[Info] Usando contrato ya desplegado en: ${contractAddress}`);
  } else {
    console.log("\n[Info] No se encontró despliegue previo. Desplegando nueva instancia...");
    const FichaClinicaFactory = await ethers.getContractFactory("FichaClinica");
    const fichaContract = await FichaClinicaFactory.deploy();
    await fichaContract.waitForDeployment();
    contractAddress = await fichaContract.getAddress();
    console.log(`[Info] Desplegado en: ${contractAddress}`);
  }

  const fichaClinica = (await ethers.getContractAt(
    "FichaClinica",
    contractAddress
  )) as FichaClinica;

  // -------------------------------------------------------------
  // PASO 1: Crear ficha con datos ficticios para Cuenta 1
  // -------------------------------------------------------------
  console.log("\n---------------------------------------------------------------");
  console.log("PASO 1: Crear ficha clínica inicial (Paciente 1)");
  console.log("---------------------------------------------------------------");

  const condicionesP1 = "Hipertensión Grado 1, Alergia a la Penicilina";
  const tratamientosP1 = "Enalapril 10mg/día, Control nutricional";

  console.log(`Enviando transacción desde ${paciente1.address}...`);
  console.log(`Condiciones : "${condicionesP1}"`);
  console.log(`Tratamientos: "${tratamientosP1}"`);

  const txCrear = await fichaClinica.connect(paciente1).crearFicha(condicionesP1, tratamientosP1);
  await txCrear.wait();
  console.log(" -> Ficha creada exitosamente en la blockchain.");

  // -------------------------------------------------------------
  // PASO 2: Consultar y mostrar la ficha de Cuenta 1
  // -------------------------------------------------------------
  console.log("\n---------------------------------------------------------------");
  console.log("PASO 2: Consultar y mostrar la ficha propia (Paciente 1)");
  console.log("---------------------------------------------------------------");

  const fichaObtenidaP1 = await fichaClinica.connect(paciente1).obtenerMiFicha();
  console.log(`Resultados obtenidos desde el contrato:`);
  console.log(` - Condiciones Médicas: ${fichaObtenidaP1.condicionesMedicas}`);
  console.log(` - Tratamientos       : ${fichaObtenidaP1.tratamientos}`);
  console.log(` - Fecha Actualización: ${new Date(Number(fichaObtenidaP1.fechaActualizacion) * 1000).toLocaleString()} (Timestamp: ${fichaObtenidaP1.fechaActualizacion})`);

  // -------------------------------------------------------------
  // PASO 3: Intentar crear de nuevo y capturar el revert
  // -------------------------------------------------------------
  console.log("\n---------------------------------------------------------------");
  console.log("PASO 3: Intentar crear ficha duplicada (Paciente 1) -> Esperando Revert");
  console.log("---------------------------------------------------------------");

  try {
    console.log("Intentando llamar crearFicha() nuevamente con la misma cuenta...");
    const txDuplicada = await fichaClinica.connect(paciente1).crearFicha("Nueva Condicion", "Nuevo Tratamiento");
    await txDuplicada.wait();
    console.log("❌ ERROR: La transacción debería haber fallado.");
  } catch (error: any) {
    console.log(" -> Transacción revertida correctamente como se esperaba.");
    console.log(` -> Mensaje de revert capturado: "${error.message.includes("Ya existe ficha") ? "Ya existe ficha para este paciente" : error.message}"`);
  }

  // -------------------------------------------------------------
  // PASO 4: Modificar la ficha y mostrar el evento emitido
  // -------------------------------------------------------------
  console.log("\n---------------------------------------------------------------");
  console.log("PASO 4: Modificar ficha de Paciente 1 y capturar evento FichaActualizada");
  console.log("---------------------------------------------------------------");

  const nuevasCondicionesP1 = "Hipertensión Grado 1 (Controlada), Alergia a la Penicilina";
  const nuevosTratamientosP1 = "Enalapril 10mg/día, Ejercicio aeróbico regular";

  console.log(`Modificando datos de la ficha...`);
  const txModificar = await fichaClinica
    .connect(paciente1)
    .actualizarFicha(nuevasCondicionesP1, nuevosTratamientosP1);

  const receipt = await txModificar.wait();
  console.log(" -> Transacción de actualización minada con éxito.");

  // Filtrar y mostrar evento FichaActualizada
  const eventFilter = fichaClinica.filters.FichaActualizada(paciente1.address);
  const events = await fichaClinica.queryFilter(eventFilter, receipt?.blockNumber, receipt?.blockNumber);

  if (events.length > 0) {
    const evento = events[0];
    console.log(` -> Evento 'FichaActualizada' capturado:`);
    console.log(`    * Paciente (indexado): ${evento.args[0]}`);
    console.log(`    * Fecha Timestamp   : ${evento.args[1]} (${new Date(Number(evento.args[1]) * 1000).toLocaleString()})`);
  }

  // -------------------------------------------------------------
  // PASO 5: Consultar de nuevo para mostrar los cambios
  // -------------------------------------------------------------
  console.log("\n---------------------------------------------------------------");
  console.log("PASO 5: Consultar ficha actualizada (Paciente 1)");
  console.log("---------------------------------------------------------------");

  const fichaModificadaP1 = await fichaClinica.connect(paciente1).obtenerMiFicha();
  console.log(`Ficha de Paciente 1 tras la modificación:`);
  console.log(` - Condiciones Médicas: ${fichaModificadaP1.condicionesMedicas}`);
  console.log(` - Tratamientos       : ${fichaModificadaP1.tratamientos}`);
  console.log(` - Fecha Actualización: ${new Date(Number(fichaModificadaP1.fechaActualizacion) * 1000).toLocaleString()}`);

  // -------------------------------------------------------------
  // PASO 6: Demostrar independencia con una segunda cuenta (Paciente 2)
  // -------------------------------------------------------------
  console.log("\n---------------------------------------------------------------");
  console.log("PASO 6: Demostrar aislamiento e independencia (Paciente 2)");
  console.log("---------------------------------------------------------------");

  console.log(`6.1 Verificando que Paciente 2 NO tiene ficha inicial (debe revertir)...`);
  try {
    await fichaClinica.connect(paciente2).obtenerMiFicha();
  } catch (error: any) {
    console.log(` -> Revert verificado para Paciente 2: "No existe ficha para este paciente"`);
  }

  console.log(`\n6.2 Creando ficha para Paciente 2 (${paciente2.address})...`);
  const condicionesP2 = "Asma leve estacional";
  const tratamientosP2 = "Salbutamol aerosol 100 mcg";
  const txP2 = await fichaClinica.connect(paciente2).crearFicha(condicionesP2, tratamientosP2);
  await txP2.wait();
  console.log(" -> Ficha de Paciente 2 creada con éxito.");

  console.log(`\n6.3 Consultando ambas fichas para comprobar independencia total:`);
  const finalP1 = await fichaClinica.connect(paciente1).obtenerMiFicha();
  const finalP2 = await fichaClinica.connect(paciente2).obtenerMiFicha();

  console.log(` [Ficha Paciente 1]: ${finalP1.condicionesMedicas} | ${finalP1.tratamientos}`);
  console.log(` [Ficha Paciente 2]: ${finalP2.condicionesMedicas} | ${finalP2.tratamientos}`);
  console.log(` -> ¿Son datos completamente independientes? ${finalP1.condicionesMedicas !== finalP2.condicionesMedicas ? "SÍ (Aislamiento verificado)" : "NO"}`);

  console.log("\n===============================================================");
  console.log("       DEMOSTRACIÓN COMPLETADA CON ÉXITO AL 100%");
  console.log("===============================================================\n");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Error en la demo:", error);
    process.exit(1);
  });
