<?php
/**
 * soli_empresas/accion_solicitud.php
 * Aprueba o rechaza una solicitud de empresa, vía fn_actualizar_solicitud_empresa()
 * (que registra la auditoría internamente).
 * Espera JSON: { "nit": "1234567890", "accion": "APROBAR" | "RECHAZAR" }
 */

require_once __DIR__ . '/../con_db/sesion_persistente.php';
iniciarSesionPersistente();
require_once __DIR__ . '/../con_db/db.php';

header('Content-Type: application/json');
require_once __DIR__ . '/../cors.php';

if (empty($_SESSION['tipo']) || $_SESSION['tipo'] !== 'admin') {
    http_response_code(401);
    echo json_encode(["ok" => false, "error" => "No autorizado."]);
    exit;
}

$idAdmin = $_SESSION['id_persona'];

$input  = json_decode(file_get_contents('php://input'), true);
$nit    = trim($input['nit']    ?? '');
$accion = strtoupper(trim($input['accion'] ?? ''));

if (!$nit || !in_array($accion, ['APROBAR', 'RECHAZAR'])) {
    http_response_code(400);
    echo json_encode(["ok" => false, "error" => "Parámetros inválidos."]);
    exit;
}

try {
    $stmtSolicitante = $pdo->prepare("
        SELECT e.NOM_EMPRESA AS nombre,
               u.EMAIL_LOGIN AS email
        FROM EMPRESAS e
        JOIN USUARIOS_EMPRESA u ON u.ID_EMPRESA = e.ID_EMPRESA
        WHERE e.ID_EMPRESA = :nit
          AND u.ESTADO = 'PENDIENTE'
    ");
    $stmtSolicitante->execute([':nit' => $nit]);
    $solicitante = $stmtSolicitante->fetch(PDO::FETCH_ASSOC);

    $stmt = $pdo->prepare("SELECT * FROM fn_actualizar_solicitud_empresa(:nit, :accion, :admin)");
    $stmt->execute([':nit' => $nit, ':accion' => $accion, ':admin' => $idAdmin]);
    $row = $stmt->fetch();

    if (!$row['ok']) {
        echo json_encode(["ok" => false, "error" => $row['mensaje']]);
        exit;
    }

    require_once __DIR__ . '/../recuperacion/servicio_correo.php';
    $correoEnviado = true;
    try {
        if (!$solicitante) {
            throw new RuntimeException('No se encontró el correo de la solicitud pendiente.');
        }
        enviarCorreoResultadoSolicitud(
            'empresa',
            (string)$solicitante['email'],
            (string)$solicitante['nombre'],
            $accion === 'APROBAR' ? 'aprobada' : 'rechazada'
        );
    } catch (\PHPMailer\PHPMailer\Exception $e) {
        $correoEnviado = false;
        error_log('[TourismEasy] accion_solicitud.php - No se pudo enviar el resultado de la solicitud: ' . $e->getMessage());
    } catch (RuntimeException $e) {
        $correoEnviado = false;
        error_log('[TourismEasy] accion_solicitud.php - No se pudo configurar el correo del resultado: ' . $e->getMessage());
    } catch (InvalidArgumentException $e) {
        $correoEnviado = false;
        error_log('[TourismEasy] accion_solicitud.php - No se pudo validar el destinatario del resultado: ' . $e->getMessage());
    }

    echo json_encode([
        "ok" => true,
        "mensaje" => $row['mensaje'],
        "correo_enviado" => $correoEnviado,
        "aviso" => $correoEnviado ? null : "El estado se actualizó, pero no se pudo enviar el correo.",
    ]);

} catch (PDOException $e) {
    error_log('[TourismEasy] accion_solicitud.php - ' . $e->getMessage());
    http_response_code(500);
    echo json_encode(["ok" => false, "error" => "Error al procesar la solicitud."]);
}
