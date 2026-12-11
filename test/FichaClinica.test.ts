import { expect } from "chai";
import { ethers } from "hardhat";
import { FichaClinica } from "../typechain-types";
import { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";

describe("FichaClinica - Pruebas Automatizadas", function () {
  let fichaClinica: FichaClinica;
  let pacienteA: HardhatEthersSigner;
  let pacienteB: HardhatEthersSigner;
  let pacienteC: HardhatEthersSigner;

  beforeEach(async function () {
    [pacienteA, pacienteB, pacienteC] = await ethers.getSigners();
    const FichaClinicaFactory = await ethers.getContractFactory("FichaClinica");
    fichaClinica = await FichaClinicaFactory.deploy();
    await fichaClinica.waitForDeployment();
  });

  it("1. Despliegue correcto del contrato (dirección válida)", async function () {
    const address = await fichaClinica.getAddress();
    expect(address).to.be.properAddress;
    expect(address).to.not.equal(ethers.ZeroAddress);
  });

  it("2. Creación exitosa de ficha para una cuenta", async function () {
    const condiciones = "Hipertensión arterial Grado 1, Rinitis alérgica";
    const tratamientos = "Losartán 50mg cada 24h, Loratadina 10mg según necesidad";

    await expect(fichaClinica.connect(pacienteA).crearFicha(condiciones, tratamientos))
      .to.not.be.reverted;

    const ficha = await fichaClinica.connect(pacienteA).obtenerMiFicha();
    expect(ficha.condicionesMedicas).to.equal(condiciones);
    expect(ficha.tratamientos).to.equal(tratamientos);
    expect(ficha.fechaActualizacion).to.be.gt(0);
  });

  it("3. Rechazo de creación duplicada (mismo address) — verificar revert y mensaje", async function () {
    await fichaClinica
      .connect(pacienteA)
      .crearFicha("Alergia a la penicilina", "Paracetamol 500mg");

    await expect(
      fichaClinica
        .connect(pacienteA)
        .crearFicha("Nueva condición", "Nuevo tratamiento")
    ).to.be.revertedWith("Ya existe ficha para este paciente");
  });

  it("4. Recuperación exitosa de la ficha propia (coinciden los strings guardados)", async function () {
    const condiciones = "Asma bronquial leve persistente";
    const tratamientos = "Salbutamol inhalador 100mcg según rescate";

    await fichaClinica.connect(pacienteA).crearFicha(condiciones, tratamientos);

    const ficha = await fichaClinica.connect(pacienteA).obtenerMiFicha();
    expect(ficha.condicionesMedicas).to.equal(condiciones);
    expect(ficha.tratamientos).to.equal(tratamientos);
  });

  it("5. Rechazo al consultar ficha inexistente (revert seguro)", async function () {
    await expect(
      fichaClinica.connect(pacienteB).obtenerMiFicha()
    ).to.be.revertedWith("No existe ficha para este paciente");
  });

  it("6. Modificación exitosa de la ficha propia (los campos cambian)", async function () {
    await fichaClinica
      .connect(pacienteA)
      .crearFicha("Diabetes Mellitus Tipo 2", "Metformina 850mg");

    const nuevasCondiciones = "Diabetes Mellitus Tipo 2 compensada, Dislipidemia";
    const nuevosTratamientos = "Metformina 850mg + Atorvastatina 20mg";

    await fichaClinica
      .connect(pacienteA)
      .actualizarFicha(nuevasCondiciones, nuevosTratamientos);

    const fichaActualizada = await fichaClinica.connect(pacienteA).obtenerMiFicha();
    expect(fichaActualizada.condicionesMedicas).to.equal(nuevasCondiciones);
    expect(fichaActualizada.tratamientos).to.equal(nuevosTratamientos);
  });

  it("7. Rechazo al modificar ficha inexistente", async function () {
    await expect(
      fichaClinica
        .connect(pacienteB)
        .actualizarFicha("Condición no registrada", "Tratamiento no registrado")
    ).to.be.revertedWith("No existe ficha para modificar");
  });

  it("8. Emisión del evento FichaActualizada al modificar correctamente", async function () {
    await fichaClinica
      .connect(pacienteA)
      .crearFicha("Gastritis crónica", "Omeprazol 20mg");

    const tx = await fichaClinica
      .connect(pacienteA)
      .actualizarFicha("Gastritis en remisión", "Dieta balanceada");

    await expect(tx)
      .to.emit(fichaClinica, "FichaActualizada")
      .withArgs(pacienteA.address, (await ethers.provider.getBlock("latest"))!.timestamp);
  });

  it("9. Independencia entre DOS cuentas: datos aislados y control de acceso por msg.sender", async function () {
    const condicionesA = "Paciente A: Hipotiroidismo";
    const tratamientosA = "Levotiroxina 75mcg";

    const condicionesB = "Paciente B: Cefalea tensional";
    const tratamientosB = "Ibuprofeno 400mg";

    // Paciente A crea su ficha
    await fichaClinica.connect(pacienteA).crearFicha(condicionesA, tratamientosA);
    // Paciente B crea su ficha
    await fichaClinica.connect(pacienteB).crearFicha(condicionesB, tratamientosB);

    // Consulta aislada
    const fichaA = await fichaClinica.connect(pacienteA).obtenerMiFicha();
    const fichaB = await fichaClinica.connect(pacienteB).obtenerMiFicha();

    expect(fichaA.condicionesMedicas).to.equal(condicionesA);
    expect(fichaB.condicionesMedicas).to.equal(condicionesB);
    expect(fichaA.condicionesMedicas).to.not.equal(fichaB.condicionesMedicas);

    // Paciente B modifica SU propia ficha
    const nuevoTratamientoB = "Paracetamol 1g";
    await fichaClinica
      .connect(pacienteB)
      .actualizarFicha(condicionesB, nuevoTratamientoB);

    // La ficha de Paciente A sigue inalterada
    const fichaADespues = await fichaClinica.connect(pacienteA).obtenerMiFicha();
    expect(fichaADespues.condicionesMedicas).to.equal(condicionesA);
    expect(fichaADespues.tratamientos).to.equal(tratamientosA);

    // La ficha de Paciente B refleja el cambio
    const fichaBDespues = await fichaClinica.connect(pacienteB).obtenerMiFicha();
    expect(fichaBDespues.tratamientos).to.equal(nuevoTratamientoB);
  });

  it("10. Caso extra de seguridad: cuenta B sin ficha intenta actualizarFicha y revierte", async function () {
    // Paciente A tiene ficha, paciente C no tiene ficha
    await fichaClinica
      .connect(pacienteA)
      .crearFicha("Paciente A Registrado", "Tratamiento A");

    await expect(
      fichaClinica
        .connect(pacienteC)
        .actualizarFicha("Intento de ataque/modificación", "Tratamiento no autorizado")
    ).to.be.revertedWith("No existe ficha para modificar");
  });
});
