<?php
/**
 * registro_empresa.php
 * Registra una nueva empresa llamando a fn_registrar_empresa()
 * (inserta en EMPRESAS + USUARIOS_EMPRESA con estado PENDIENTE).
 * Espera JSON: {
 *   "nit": "1234567890", "nombre": "...", "email_inst": "...",
 *   "contacto": "...", "id_ciudad": "68081", "tipo_servicio": "PLANES",
 *   "email_login": "...", "password": "...", "password_confirmation": "..."
 * }
 */

require_once __DIR__ . '/../con_db/db.php';
require_once __DIR__ . '/../functions/validaciones/validar_contrasena.php';

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }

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

$nit          = is_string($input['nit'] ?? null) ? trim($input['nit']) : '';
$nombre       = is_string($input['nombre'] ?? null) ? trim($input['nombre']) : '';
$email_inst   = is_string($input['email_inst'] ?? null) ? trim($input['email_inst']) : '';
$contacto     = is_string($input['contacto'] ?? null) ? trim($input['contacto']) : '';
$id_ciudad    = is_string($input['id_ciudad'] ?? null) ? trim($input['id_ciudad']) : '';
$tipo_serv    = is_string($input['tipo_servicio'] ?? null) ? trim($input['tipo_servicio']) : '';
$email_login  = is_string($input['email_login'] ?? null) ? trim($input['email_login']) : '';
$password     = $input['password'] ?? null;
$passwordConfirmation = $input['password_confirmation'] ?? null;
$termsAccepted = ($input['terms_accepted'] ?? false) === true;

foreach ([
    'nit' => [$nit, 'Escribe el NIT.'],
    'nombre' => [$nombre, 'Escribe el nombre de la empresa.'],
    'email_inst' => [$email_inst, 'Escribe el correo institucional.'],
    'contacto' => [$contacto, 'Escribe el teléfono de contacto.'],
    'id_ciudad' => [$id_ciudad, 'Selecciona una ciudad o municipio.'],
    'tipo_servicio' => [$tipo_serv, 'Selecciona un servicio.'],
    'email_login' => [$email_login, 'Escribe el correo de acceso.'],
] as $field => [$value, $message]) {
    if ($value === '') $reportFieldError($field, $message);
}

if (!is_string($password) || $password === '') {
    $reportFieldError('password', 'Escribe una contraseña.');
}
if (!is_string($passwordConfirmation) || $passwordConfirmation === '') {
    $reportFieldError('password_confirmation', 'Confirma la contraseña.');
}
if (!$termsAccepted) {
    $reportFieldError('terms_accepted', 'Debes aceptar los términos y la política de privacidad.');
}

if (!preg_match('/\A[0-9]{10}\z/', $nit)) {
    $reportFieldError('nit', 'El NIT debe tener exactamente 10 dígitos.');
}
if (preg_match('/\A.{2,50}\z/us', $nombre) !== 1) {
    $reportFieldError('nombre', 'El nombre de la empresa debe tener entre 2 y 50 caracteres.');
}
if (
    strlen($email_inst) > 254
    || preg_match('/\A[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\z/', $email_inst) !== 1
) {
    $reportFieldError('email_inst', 'Escribe un correo institucional válido.');
}
if ($email_login !== $email_inst) {
    $reportFieldError('email_inst', 'El correo institucional y el de acceso deben coincidir.');
}
if (!preg_match('/\A\+?[0-9]{7,15}\z/', $contacto)) {
    $reportFieldError('contacto', 'Usa de 7 a 15 dígitos; puedes anteponer +.');
}
if (!preg_match('/\A[0-9]{5,6}\z/', $id_ciudad)) {
    $reportFieldError('id_ciudad', 'Selecciona una ciudad o municipio válido.');
}

if (!contrasenaCumplePolitica($password)) {
    $reportFieldError('password', 'La contraseña debe tener entre 8 y 72 caracteres: primero letras, luego números y terminar con un solo + o -.');
}

if (!hash_equals($password, $passwordConfirmation)) {
    $reportFieldError('password_confirmation', 'Las contraseñas no coinciden.');
}

$tipos_validos = ['HOSPEDAJE','PLANES','TRANSPORTE'];
if (!in_array($tipo_serv, $tipos_validos, true)) {
    $reportFieldError('tipo_servicio', 'Selecciona un servicio válido.');
}

$hash = password_hash($password, PASSWORD_DEFAULT);
if ($hash === false) {
    http_response_code(500);
    echo json_encode(["ok" => false, "error" => "No se pudo proteger la contraseña."]);
    exit;
}

try {
    $stmt = $pdo->prepare("
        SELECT * FROM fn_registrar_empresa(:nit, :nombre, :email_inst, :contacto, :ciudad, :tipo, :email_login, :hash)
    ");
    $stmt->execute([
        ':nit'         => $nit,
        ':nombre'      => $nombre,
        ':email_inst'  => $email_inst,
        ':contacto'    => $contacto,
        ':ciudad'      => $id_ciudad,
        ':tipo'        => $tipo_serv,
        ':email_login' => $email_login,
        ':hash'        => $hash,
    ]);
    $row = $stmt->fetch();
    $registroOk = in_array(
        strtolower((string) ($row['ok'] ?? '')),
        ['1', 't', 'true', 'yes', 'on'],
        true
    );

    if (!$registroOk) {
        $fieldByMessage = [
            'El NIT debe tener exactamente 10 dígitos.' => 'nit',
            'La razón social debe tener entre 2 y 50 caracteres.' => 'nombre',
            'Correo electrónico inválido.' => 'email_inst',
            'Número de contacto inválido.' => 'contacto',
            'Código de ciudad inválido.' => 'id_ciudad',
            'Este NIT ya está registrado.' => 'nit',
            'Este correo ya está registrado.' => 'email_inst',
            'Ciudad no válida.' => 'id_ciudad',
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
        enviarAvisoNuevaSolicitud($pdo, 'empresa', $nombre);
    } catch (PDOException $e) {
        error_log('[TourismEasy] registro_empresa.php - No se pudo preparar el aviso de solicitud: ' . $e->getMessage());
    }

    echo json_encode(["ok" => true, "mensaje" => $row['mensaje']]);

} catch (PDOException $e) {
    error_log('[TourismEasy] registro_empresa.php - ' . $e->getMessage());
    http_response_code(500);
    echo json_encode(["ok" => false, "error" => "Error al registrar la empresa. Intenta de nuevo."]);
}