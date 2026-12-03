<?php

require_once __DIR__ . '/../con_db/cargar_entorno.php';

define('CLOUDINARY_CLOUD_NAME', obtenerVariableEntornoRequerida('CLOUDINARY_CLOUD_NAME'));
define('CLOUDINARY_API_KEY', obtenerVariableEntornoRequerida('CLOUDINARY_API_KEY'));
define('CLOUDINARY_API_SECRET', obtenerVariableEntornoRequerida('CLOUDINARY_API_SECRET'));
define('CLOUDINARY_FOLDER', 'tourismeasy/servicios');
define('CLOUDINARY_FOLDER_PRODUCTOS', 'tourismeasy/productos');
define('CLOUDINARY_FOLDER_PORTADA_IMAGENES', 'tourismeasy/portada/imagenes');
define('CLOUDINARY_FOLDER_PORTADA_VIDEOS', 'tourismeasy/portada/videos');