// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title FichaClinica
 * @author Andrés Luna - Universidad Católica del Maule
 * @notice Contrato inteligente para la gestión descentralizada y simplificada de fichas clínicas.
 * @dev Permite a cada paciente (identificado por su dirección Ethereum, msg.sender) crear,
 * consultar y actualizar de forma autónoma su propia ficha médica.
 * 
 * ADVERTENCIA DE SEGURIDAD Y PRIVACIDAD EN BLOCKCHAIN:
 * La visibilidad `private` en Solidity previene únicamente que otros contratos inteligentes
 * lean las variables de almacenamiento mediante llamadas directas. NO garantiza confidencialidad
 * ni privacidad en la blockchain, ya que todo el estado y el historial de transacciones son públicos
 * y pueden ser leídos inspeccionando el almacenamiento del nodo.
 * Este contrato está diseñado con fines académicos y SOLO debe ser utilizado con datos ficticios.
 */
contract FichaClinica {
    /**
     * @notice Estructura que almacena los datos médicos de un paciente.
     * @dev Los datos almacenados son ficticios para fines de prueba académica.
     * @param condicionesMedicas Diagnósticos, alergias o condiciones del paciente.
     * @param tratamientos Terapias o prescripciones médicas asignadas.
     * @param fechaActualizacion Marca de tiempo (timestamp Unix) del último cambio o registro.
     */
    struct Ficha {
        string condicionesMedicas;
        string tratamientos;
        uint256 fechaActualizacion;
    }

    /// @dev Mapeo privado que asocia cada dirección de paciente con su estructura de ficha médica.
    /// NOTA: 'private' no oculta datos fuera de la cadena (off-chain).
    mapping(address => Ficha) private fichas;

    /// @dev Mapeo privado para registrar la existencia previa de la ficha de un paciente.
    mapping(address => bool) private existeFicha;

    /**
     * @notice Evento emitido exclusivamente cuando la modificación de una ficha clínica es exitosa.
     * @param paciente Dirección del paciente que actualizó su ficha clínica.
     * @param fecha Marca de tiempo (timestamp Unix) en la que se efectuó la actualización.
     */
    event FichaActualizada(address indexed paciente, uint256 fecha);

    /**
     * @notice Crea una nueva ficha médica asociada exclusivamente a la dirección de quien ejecuta la llamada (msg.sender).
     * @dev Valida que el remitente no posea una ficha previa antes de registrarla.
     * @param _condiciones Cadena de texto con las condiciones médicas o diagnósticos ficticios.
     * @param _tratamientos Cadena de texto con los tratamientos o medicamentos ficticios.
     */
    function crearFicha(string memory _condiciones, string memory _tratamientos) external {
        require(!existeFicha[msg.sender], "Ya existe ficha para este paciente");

        fichas[msg.sender] = Ficha({
            condicionesMedicas: _condiciones,
            tratamientos: _tratamientos,
            fechaActualizacion: block.timestamp
        });

        existeFicha[msg.sender] = true;
    }

    /**
     * @notice Devuelve la ficha médica correspondiente al remitente de la transacción (msg.sender).
     * @dev COMPORTAMIENTO ANTE FICHA INEXISTENTE (Opción elegida):
     * Se opta por revertir explícitamente con el mensaje "No existe ficha para este paciente".
     * Esta alternativa es más segura y robusta que retornar una estructura vacía con valores por defecto,
     * ya que evita ambigüedades en clientes e interfaces que consumen el contrato inteligente.
     * @return Ficha Estructura con las condiciones, tratamientos y fecha de la última actualización del paciente.
     */
    function obtenerMiFicha() external view returns (Ficha memory) {
        require(existeFicha[msg.sender], "No existe ficha para este paciente");
        return fichas[msg.sender];
    }

    /**
     * @notice Modifica los datos de la ficha médica perteneciente al remitente (msg.sender).
     * @dev Control de acceso implícito: solo el dueño de la cuenta puede modificar su registro ya que se opera
     * exclusivamente sobre `msg.sender`. Emite el evento `FichaActualizada` al completarse con éxito.
     * @param _nuevasCondiciones Nuevas condiciones médicas o diagnósticos actualizados.
     * @param _nuevosTratamientos Nuevos tratamientos médicos actualizados.
     */
    function actualizarFicha(string memory _nuevasCondiciones, string memory _nuevosTratamientos) external {
        require(existeFicha[msg.sender], "No existe ficha para modificar");

        fichas[msg.sender].condicionesMedicas = _nuevasCondiciones;
        fichas[msg.sender].tratamientos = _nuevosTratamientos;
        fichas[msg.sender].fechaActualizacion = block.timestamp;

        emit FichaActualizada(msg.sender, block.timestamp);
    }
}
