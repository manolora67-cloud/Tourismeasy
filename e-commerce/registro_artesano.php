<?php
/**
 * e-commerce/registro_artesano.php
 * Registra un nuevo artesano llamando a fn_registrar_artesano()
 * (inserta en PERSONAS_ECOMMERCE + USUARIOS_ECOMMERCE con estado PENDIENTE).
 * Espera JSON: {
 *   "documento": "...", "tipo_doc": 1, "nombre": "...", "apellido": "...",
 *   "celular": "...", "email": "...", "password": "...",
 *   "password_confirmation": "..."
 * }
 */

require_once __DIR__ . '/../con_db/db.php';
require_once __DIR__ . '/../functions/validaciones/validar_contrasena.php';

header('Content-Type: application/json');
require_once __DIR__ . '/../cors.php';

$input = json_decode(file_get_contents('php://input'), true);
$reportFieldError = static function (string $field, string $message): void {
    http_response_code(400);
    echo json_encode(["ok" => false, "field" => $field, "error" => $message]);
    exit;
};

if (!is_array($input)) {
    http_response_code(400);
    echo json_encode(["ok" => false, "error" => "La solicitud no tiene un formato válido."]);
    exit;
}

$documento = is_string($input['documento'] ?? null) ? trim($input['documento']) : '';
$tipoDocInput = $input['tipo_doc'] ?? null;
$tipo_doc = filter_var($tipoDocInput, FILTER_VALIDATE_INT);
$nombre    = is_string($input['nombre'] ?? null) ? trim($input['nombre']) : '';
$apellido  = is_string($input['apellido'] ?? null) ? trim($input['apellido']) : '';
$celular   = is_string($input['celular'] ?? null) ? trim($input['celular']) : '';
$email     = is_string($input['email'] ?? null) ? trim($input['email']) : '';
$password  = $input['password'] ?? null;
$passwordConfirmation = $input['password_confirmation'] ?? null;

if (!is_int($tipo_doc) || $tipo_doc < 1) {
    $reportFieldError('tipo_doc', 'Selecciona un tipo de documento válido.');
}
foreach ([
    'documento' => [$documento, 'Escribe el número de documento.'],
    'nombre' => [$nombre, 'Escribe tu nombre.'],
    'apellido' => [$apellido, 'Escribe tu apellido.'],
    'celular' => [$celular, 'Escribe tu número de celular.'],
    'email' => [$email, 'Escribe tu correo electrónico.'],
] as $field => [$value, $message]) {
    if ($value === '') $reportFieldError($field, $message);
}
if (!is_string($password) || $password === '') {
    $reportFieldError('password', 'Escribe una contraseña.');
}
if (!is_string($passwordConfirmation) || $passwordConfirmation === '') {
    $reportFieldError('password_confirmation', 'Confirma la contraseña.');
}

if (!preg_match('/\A[0-9]{6,10}\z/', $documento)) {
    $reportFieldError('documento', 'El documento debe tener entre 6 y 10 dígitos.');
}
if (preg_match('/\A.{2,50}\z/us', $nombre) !== 1) {
    $reportFieldError('nombre', 'El nombre debe tener entre 2 y 50 caracteres.');
}
if (preg_match('/\A.{2,50}\z/us', $apellido) !== 1) {
    $reportFieldError('apellido', 'El apellido debe tener entre 2 y 50 caracteres.');
}
if (!preg_match('/\A\+?[0-9]{7,15}\z/', $celular)) {
    $reportFieldError('celular', 'Usa de 7 a 15 dígitos; puedes anteponer +.');
}
if (
    strlen($email) > 254
    || preg_match('/\A[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\z/', $email) !== 1
) {
    $reportFieldError('email', 'Escribe un correo electrónico válido.');
}

if (!contrasenaCumplePolitica($password)) {
    $reportFieldError('password', 'La contraseña debe tener entre 8 y 72 caracteres: primero letras, luego números y terminar con un solo + o -.');
}

if (!hash_equals($password, $passwordConfirmation)) {
    $reportFieldError('password_confirmation', 'Las contraseñas no coinciden.');
}

$hash = password_hash($password, PASSWORD_DEFAULT);
if ($hash === false) {
    http_response_code(500);
    echo json_encode(["ok" => false, "error" => "No se pudo proteger la contraseña."]);
    exit;
}

try {
    $stmt = $pdo->prepare("
        SELECT * FROM fn_registrar_artesano(:doc, :tipo_doc, :nombre, :apellido, :celular, :email, :hash)
    ");
    $stmt->execute([
        ':doc'      => $documento,
        ':tipo_doc' => $tipo_doc,
        ':nombre'   => $nombre,
        ':apellido' => $apellido,
        ':celular'  => $celular,
        ':email'    => $email,
        ':hash'     => $hash,
    ]);
    $row = $stmt->fetch();
    $registroOk = in_array(
        strtolower((string) ($row['ok'] ?? '')),
        ['1', 't', 'true', 'yes', 'on'],
        true
    );

    if (!$registroOk) {
        $fieldByMessage = [
            'El documento debe tener entre 6 y 10 dígitos.' => 'documento',
            'El nombre y el apellido deben tener entre 2 y 50 caracteres.' => 'nombre',
            'Número de celular inválido.' => 'celular',
            'Correo electrónico inválido.' => 'email',
            'Este documento ya está registrado.' => 'documento',
            'Este correo ya está registrado.' => 'email',
            'Tipo de documento inválido.' => 'tipo_doc',
        ];
        $mensaje = (string) $row['mensaje'];
        echo json_encode([
            "ok" => false,
            "field" => $fieldByMessage[$mensaje] ?? null,
            "error" => $mensaje,
        ]);
        exit;
    }

    try {
        require_once __DIR__ . '/../recuperacion/servicio_correo.php';
        enviarAvisoNuevaSolicitud($pdo, 'artesano', trim($nombre . ' ' . $apellido));
    } catch (PDOException $e) {
        error_log('[TourismEasy] registro_artesano.php - No se pudo preparar el aviso de solicitud: ' . $e->getMessage());
    }

    echo json_encode(["ok" => true, "mensaje" => $row['mensaje']]);

} catch (PDOException $e) {
    error_log('[TourismEasy] registro_artesano.php - ' . $e->getMessage());
    http_response_code(500);
    echo json_encode(["ok" => false, "error" => "Error al registrar. Intenta de nuevo."]);
}