import { ethers } from "hardhat";
import * as fs from "fs";
import * as path from "path";

export async function main() {
  console.log("===============================================================");
  console.log("  INICIANDO DESPLIEGUE DEL CONTRATO: FichaClinica");
  console.log("===============================================================");

  const [deployer] = await ethers.getSigners();
  console.log(`Desplegando con la cuenta: ${deployer.address}`);

  const balance = await ethers.provider.getBalance(deployer.address);
  console.log(`Balance de la cuenta: ${ethers.formatEther(balance)} ETH`);

  const FichaClinicaFactory = await ethers.getContractFactory("FichaClinica");
  const fichaClinica = await FichaClinicaFactory.deploy();
  await fichaClinica.waitForDeployment();

  const contractAddress = await fichaClinica.getAddress();
  console.log("---------------------------------------------------------------");
  console.log(`¡Contrato FichaClinica desplegado con éxito!`);
  console.log(`Dirección del contrato: ${contractAddress}`);
  console.log("===============================================================");

  // Guardar la dirección para facilitar la ejecución del script demo
  const deploymentInfo = {
    contractAddress,
    network: (await ethers.provider.getNetwork()).name,
    chainId: (await ethers.provider.getNetwork()).chainId.toString(),
    deployer: deployer.address,
    timestamp: new Date().toISOString(),
  };

  const deploymentPath = path.join(__dirname, "..", "deployed-address.json");
  fs.writeFileSync(deploymentPath, JSON.stringify(deploymentInfo, null, 2));
  console.log(`Información de despliegue guardada en: ${deploymentPath}`);

  return contractAddress;
}

if (require.main === module) {
  main()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error("Error en el despliegue:", error);
      process.exit(1);
    });
}
