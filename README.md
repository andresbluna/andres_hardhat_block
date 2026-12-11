# Evaluación N° 3: Ficha Clínica Digital en Blockchain

**Asignatura:** Introducción a Blockchain  
**Institución:** Universidad Católica del Maule (UCM)  
**Autor:** Andrés Luna  
**Stack Tecnológico:** Solidity `0.8.24` + Hardhat `2.22.x` + TypeScript + Ethers.js `v6` + Chai  
**Entorno:** 100% Local (Hardhat Network / Localhost). Sin frontend, sin redes externas.

---

## 1. Descripción del Proyecto

Este proyecto implementa un sistema descentralizado simplificado de **Ficha Clínica Digital** sobre Ethereum mediante un contrato inteligente en Solidity. Cada paciente se identifica de forma soberana a través de su dirección criptográfica (`msg.sender`), contando con control de acceso implícito para:

- **Crear** su propia ficha médica (una sola vez por dirección).
- **Consultar** su propia ficha médica.
- **Modificar** su propia ficha médica, emitiendo un evento auditable (`FichaActualizada`).

> **ADVERTENCIA DE PRIVACIDAD Y SEGURIDAD:**  
> La visibilidad `private` en Solidity impide que otros contratos inteligentes lean variables de almacenamiento directamente, pero **NO** garantiza privacidad frente a observadores de la red blockchain (el estado y las transacciones son públicos). Por este motivo, este proyecto es estrictamente académico y opera únicamente con **datos ficticios**.

---

## 2. Estructura del Repositorio

```text
├── contracts/
│   └── FichaClinica.sol        # Contrato inteligente con NatSpec y lógica de negocio
├── test/
│   └── FichaClinica.test.ts     # Suite completa de pruebas unitarias (10 tests)
├── scripts/
│   ├── deploy.ts               # Script de despliegue en red local
│   └── demo.ts                 # Script de demostración funcional paso a paso
├── package.json                # Configuración de dependencias y scripts npm
├── package-lock.json           # Bloqueo determinista de versiones de dependencias
├── hardhat.config.ts           # Configuración de Hardhat (Solidity 0.8.24, TypeScript, localhost)
├── tsconfig.json               # Configuración de TypeScript
├── .gitignore                  # Exclusiones de Git (node_modules, artifacts, cache, etc.)
└── README.md                   # Documentación técnica y guía de ejecución
```

> **Nota sobre variables de entorno (`.env`):**  
> No se incluye `.env.example` debido a que el proyecto opera exclusivamente en un entorno local aislado (`hardhat localhost`), utilizando las cuentas y claves privadas deterministas autogeneradas por el nodo de Hardhat, sin requerir claves privadas reales, RPCs externos (Infura/Alchemy) ni API keys de exploradores de bloques.

---

## 3. Requisitos del Sistema

- **Node.js:** Versión LTS (v18.x, v20.x, v22.x o superior).
- **npm:** Gestor de paquetes incluido con Node.js.

---

## 4. Instrucciones de Instalación y Ejecución

### 4.1 Instalación limpia de dependencias

En Linux / macOS:
```bash
npm ci
```

En Windows:
```cmd
npm.cmd ci
```

### 4.2 Compilación del contrato inteligente

```bash
npx hardhat compile
```
*Salida esperada: Generación de artefactos y tipados TypeScript en `typechain-types/`.*

### 4.3 Ejecución de pruebas unitarias automatizadas

```bash
npx hardhat test
```
*Salida esperada: 10 pruebas pasando en verde (10 passing).*

### 4.4 Despliegue y demostración funcional contra nodo local

1. **Terminal 1 (Iniciar nodo local de Hardhat):**
   ```bash
   npx hardhat node
   ```

2. **Terminal 2 (Desplegar el contrato en localhost):**
   ```bash
   npx hardhat run scripts/deploy.ts --network localhost
   ```

3. **Terminal 2 (Ejecutar script interactivo de demostración):**
   ```bash
   npx hardhat run scripts/demo.ts --network localhost
   ```

---

## 5. Casos de Prueba Cubiertos (`test/FichaClinica.test.ts`)

1. **Despliegue:** Verifica que el contrato se despliegue en una dirección Ethereum válida no nula.
2. **Creación:** Creación exitosa de una ficha clínica y almacenamiento de datos ficticios.
3. **Rechazo duplicado:** Valida que una cuenta no pueda crear más de una ficha (`Ya existe ficha para este paciente`).
4. **Recuperación propia:** Comprueba que la consulta devuelva exactamente los datos registrados.
5. **Rechazo inexistente:** Valida el revert seguro si una cuenta sin ficha intenta consultar (`No existe ficha para este paciente`).
6. **Modificación exitosa:** Actualización de condiciones médicas, tratamientos y timestamp.
7. **Rechazo modificar inexistente:** Impide modificar si la cuenta no ha creado ficha previamente (`No existe ficha para modificar`).
8. **Emisión de evento:** Comprueba la emisión de `FichaActualizada(paciente, timestamp)` con los argumentos exactos.
9. **Aislamiento entre cuentas:** Demuestra que la cuenta A y la cuenta B gestionan fichas independientes sin interferencias ni mezcla de datos.
10. **Seguridad adicional:** Comprueba que un tercero sin ficha no puede invocar modificaciones sobre otras cuentas.

---

## 6. Empaquetado para Entrega (LMS)

Para empaquetar el proyecto excluyendo dependencias, temporales y compilados:

En Linux / macOS (Bash):
```bash
zip -r evaluacion3-ficha-clinica.zip . -x "node_modules/*" "artifacts/*" "cache/*" "typechain-types/*" ".git/*" ".env*" "*.log" ".DS_Store" "deployed-address.json"
```

En Windows (PowerShell):
```powershell
Compress-Archive -Path contracts, test, scripts, package.json, package-lock.json, hardhat.config.ts, tsconfig.json, .gitignore, README.md -DestinationPath evaluacion3-ficha-clinica.zip
```
