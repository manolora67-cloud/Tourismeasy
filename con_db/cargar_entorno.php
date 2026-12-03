<?php

function cargarEntornoTourismEasy(): void
{
    $archivo = dirname(__DIR__) . DIRECTORY_SEPARATOR . '.env';
    if (!is_file($archivo)) {
        return;
    }

    $lineas = file($archivo, FILE_IGNORE_NEW_LINES);
    if ($lineas === false) {
        throw new RuntimeException('No se pudo leer el archivo .env.');
    }

    foreach ($lineas as $indice => $linea) {
        if ($indice === 0) {
            $linea = preg_replace('/^\xEF\xBB\xBF/', '', $linea);
        }

        $linea = trim($linea);
        if ($linea === '' || $linea[0] === '#') {
            continue;
        }

        if (!preg_match('/^([A-Z][A-Z0-9_]*)=(.*)$/', $linea, $coincidencias)) {
            throw new UnexpectedValueException(
                'Formato inválido en .env, línea ' . ($indice + 1) . '.'
            );
        }

        $nombre = $coincidencias[1];
        $valor = trim($coincidencias[2]);
        if ($valor !== '' && $valor[0] === '"') {
            $valorDecodificado = json_decode($valor, true);
            if (!is_string($valorDecodificado)) {
                throw new UnexpectedValueException(
                    'Valor entre comillas inválido en .env, línea ' . ($indice + 1) . '.'
                );
            }
            $valor = $valorDecodificado;
        } elseif ($valor !== '' && $valor[0] === "'") {
            if (strlen($valor) < 2 || substr($valor, -1) !== "'") {
                throw new UnexpectedValueException(
                    'Valor entre comillas inválido en .env, línea ' . ($indice + 1) . '.'
                );
            }
            $valor = substr($valor, 1, -1);
        }

        $valorExistente = getenv($nombre);
        if ($valorExistente === false) {
            putenv($nombre . '=' . $valor);
            $valorExistente = $valor;
        }

        $_ENV[$nombre] = $valorExistente;
        $_SERVER[$nombre] = $valorExistente;
    }
}

function obtenerVariableEntorno(string $nombre): ?string
{
    $valor = getenv($nombre);
    if (!is_string($valor) || trim($valor) === '') {
        return null;
    }

    return trim($valor);
}

function obtenerVariableEntornoRequerida(string $nombre): string
{
    $valor = obtenerVariableEntorno($nombre);
    if ($valor === null) {
        throw new RuntimeException('Falta la variable de entorno requerida: ' . $nombre . '.');
    }

    return $valor;
}

cargarEntornoTourismEasy();
