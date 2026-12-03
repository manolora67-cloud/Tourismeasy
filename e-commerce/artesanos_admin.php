<?php
/**
 * api/artesanos_admin.php
 * GET  → lista artesanos (todos o filtrados por estado), vía fn_listar_artesanos()
 * POST → aprueba o rechaza un artesano { "id": "...", "accion": "aprobar"|"rechazar" },
 *        vía fn_actualizar_estado_artesano() (que ahora registra la auditoría internamente)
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

// ── GET: listar artesanos ──
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $estado = $_GET['estado'] ?? 'PENDIENTE'; // por defecto pendientes
    $estados_validos = ['PENDIENTE', 'ACTIVO', 'INACTIVO', 'TODOS'];
    if (!in_array($estado, $estados_validos)) $estado = 'PENDIENTE';

    try {
        $stmt = $pdo->prepare("SELECT * FROM fn_listar_artesanos(:estado)");
        $stmt->execute([':estado' => $estado]);
        $artesanos = $stmt->fetchAll();

        echo json_encode(["ok" => true, "artesanos" => $artesanos]);

    } catch (PDOException $e) {
        error_log('[TourismEasy] artesanos_admin.php GET - ' . $e->getMessage());
        http_response_code(500);
        echo json_encode(["ok" => false, "error" => "No se pudo cargar la lista de artesanos. Intenta de nuevo más tarde."]);
    }
    exit;
}

// ── POST: aprobar o rechazar ──
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $idAdmin = $_SESSION['id_persona'];

    $input  = json_decode(file_get_contents('php://input'), true);
    $id     = trim($input['id']     ?? '');
    $accion = trim($input['accion'] ?? '');

    if (!$id || !in_array($accion, ['aprobar', 'rechazar'])) {
        http_response_code(400);
        echo json_encode(["ok" => false, "error" => "id y accion requeridos."]);
        exit;
    }

    $nuevo_estado = $accion === 'aprobar' ? 'ACTIVO' : 'INACTIVO';

    try {
        $pdo->beginTransaction();
        $stmtSolicitante = $pdo->prepare("
            SELECT u.EMAIL_LOGIN AS email,
                   u.ESTADO AS estado,
                   p.NOM_PERSONA_ECOMMERCE AS nombre,
                   p.APE_PERSONA_ECOMMERCE AS apellido
            FROM USUARIOS_ECOMMERCE u
            JOIN PERSONAS_ECOMMERCE p
              ON p.ID_PERSONA_ECOMMERCE = u.ID_PERSONA_ECOMMERCE
            WHERE u.ID_PERSONA_ECOMMERCE = :id
            FOR UPDATE OF u
        ");
        $stmtSolicitante->execute([':id' => $id]);
        $solicitante = $stmtSolicitante->fetch(PDO::FETCH_ASSOC);

        if (!$solicitante) {
            $pdo->rollBack();
            http_response_code(404);
            echo json_encode(["ok" => false, "error" => "Artesano no encontrado."]);
            exit;
        }
        if ($solicitante['estado'] !== 'PENDIENTE') {
            $pdo->rollBack();
            http_response_code(409);
            echo json_encode(["ok" => false, "error" => "La solicitud ya fue procesada."]);
            exit;
        }

        $stmt = $pdo->prepare("SELECT fn_actualizar_estado_artesano(:id, :estado, :admin)");
        $stmt->execute([':id' => $id, ':estado' => $nuevo_estado, ':admin' => $idAdmin]);

        if (!$stmt->fetchColumn()) {
            $pdo->rollBack();
            http_response_code(404);
            echo json_encode(["ok" => false, "error" => "Artesano no encontrado."]);
            exit;
        }

        $pdo->commit();

        require_once __DIR__ . '/../recuperacion/servicio_correo.php';
        $correoEnviado = true;
        try {
            enviarCorreoResultadoSolicitud(
                'artesano',
                (string)$solicitante['email'],
                trim((string)$solicitante['nombre'] . ' ' . (string)$solicitante['apellido']),
                $accion === 'aprobar' ? 'aprobada' : 'rechazada'
            );
        } catch (\PHPMailer\PHPMailer\Exception $e) {
            $correoEnviado = false;
            error_log('[TourismEasy] artesanos_admin.php - No se pudo enviar el resultado de la solicitud: ' . $e->getMessage());
        } catch (RuntimeException $e) {
            $correoEnviado = false;
            error_log('[TourismEasy] artesanos_admin.php - No se pudo configurar el correo del resultado: ' . $e->getMessage());
        } catch (InvalidArgumentException $e) {
            $correoEnviado = false;
            error_log('[TourismEasy] artesanos_admin.php - No se pudo validar el destinatario del resultado: ' . $e->getMessage());
        }

        echo json_encode([
            "ok" => true,
            "estado" => $nuevo_estado,
            "correo_enviado" => $correoEnviado,
            "aviso" => $correoEnviado ? null : "El estado se actualizó, pero no se pudo enviar el correo.",
        ]);
    } catch (PDOException $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        error_log('[TourismEasy] artesanos_admin.php POST - ' . $e->getMessage());
        http_response_code(500);
        echo json_encode(["ok" => false, "error" => "No se pudo actualizar el estado del artesano. Intenta de nuevo más tarde."]);
    }
    exit;
}

http_response_code(405);
echo json_encode(["ok" => false, "error" => "Método no permitido."]);