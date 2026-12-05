<?php

require_once __DIR__ . '/../con_db/cargar_entorno.php';

return [
    'groq_key' => obtenerVariableEntorno('GROQ_API_KEY'),
];
