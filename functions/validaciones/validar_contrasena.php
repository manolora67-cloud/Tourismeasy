<?php

function contrasenaCumplePolitica(string $contrasena): bool
{
    return preg_match('/\A(?=.{8,72}\z)[A-Za-z]+[0-9]+[+-]\z/', $contrasena) === 1;
}
