CREATE OR REPLACE FUNCTION fn_informe_mensual_artesano(
    p_id_persona_ecommerce PERSONAS_ECOMMERCE.ID_PERSONA_ECOMMERCE%TYPE,
    p_mes DATE
)
RETURNS JSONB
AS $$
DECLARE
    v_inicio DATE := DATE_TRUNC('month', p_mes)::DATE;
    v_inicio_anterior DATE := (DATE_TRUNC('month', p_mes) - INTERVAL '1 month')::DATE;
    v_fin DATE := (DATE_TRUNC('month', p_mes) + INTERVAL '1 month')::DATE;
    v_fin_anterior DATE := DATE_TRUNC('month', p_mes)::DATE;
    v_artesano TEXT;
    v_clics_mes BIGINT;
    v_clics_mes_anterior BIGINT;
    v_publicaciones JSONB;
BEGIN
    SELECT CONCAT_WS(' ', NOM_PERSONA_ECOMMERCE, APE_PERSONA_ECOMMERCE)
    INTO v_artesano
    FROM PERSONAS_ECOMMERCE
    WHERE ID_PERSONA_ECOMMERCE = p_id_persona_ecommerce;

    IF v_artesano IS NULL THEN
        RAISE EXCEPTION 'No se encontró el artesano.'
            USING ERRCODE = '22023';
    END IF;

    IF v_inicio >= DATE_TRUNC('month', CURRENT_DATE)::DATE THEN
        RAISE EXCEPTION 'Solo se pueden generar boletines de meses completos.'
            USING ERRCODE = '22023';
    END IF;

    SELECT COUNT(*)
    INTO v_clics_mes
    FROM LOGS_CLICS_WEB_EXTERNOS
    WHERE ID_PERSONA_ECOMMERCE = p_id_persona_ecommerce
      AND TIPO_CATEGORIA = 'Artesanía'
      AND FECHA_HORA >= v_inicio
      AND FECHA_HORA < v_fin;

    SELECT COUNT(*)
    INTO v_clics_mes_anterior
    FROM LOGS_CLICS_WEB_EXTERNOS
    WHERE ID_PERSONA_ECOMMERCE = p_id_persona_ecommerce
      AND TIPO_CATEGORIA = 'Artesanía'
      AND FECHA_HORA >= v_inicio_anterior
      AND FECHA_HORA < v_fin_anterior;

    SELECT COALESCE(
        JSONB_AGG(
            JSONB_BUILD_OBJECT(
                'publicacion', ranking.publicacion,
                'categoria', 'Artesanía',
                'clics_mes', ranking.clics_mes,
                'clics_totales', ranking.clics_totales
            )
            ORDER BY ranking.clics_mes DESC, ranking.publicacion
        ),
        '[]'::JSONB
    )
    INTO v_publicaciones
    FROM (
        SELECT
            COALESCE(NULLIF(BTRIM(P.NOM_PRODUCTO), ''), 'Producto #' || L.ID_PRODUCTO) AS publicacion,
            COUNT(*) FILTER (
                WHERE L.FECHA_HORA >= v_inicio
                  AND L.FECHA_HORA < v_fin
            ) AS clics_mes,
            COUNT(*) AS clics_totales
        FROM LOGS_CLICS_WEB_EXTERNOS L
        LEFT JOIN PRODUCTOS_ARTESANALES P
            ON P.ID_PRODUCTO::VARCHAR = L.ID_PRODUCTO
           AND P.ID_PERSONA_ECOMMERCE = p_id_persona_ecommerce
        WHERE L.ID_PERSONA_ECOMMERCE = p_id_persona_ecommerce
          AND L.TIPO_CATEGORIA = 'Artesanía'
        GROUP BY L.ID_PRODUCTO, P.NOM_PRODUCTO
        HAVING COUNT(*) FILTER (
            WHERE L.FECHA_HORA >= v_inicio
              AND L.FECHA_HORA < v_fin
        ) > 0
        ORDER BY clics_mes DESC, publicacion
        LIMIT 5
    ) ranking;

    RETURN JSONB_BUILD_OBJECT(
        'artesano', v_artesano,
        'mes', TO_CHAR(v_inicio, 'YYYY-MM'),
        'mes_anterior', TO_CHAR(v_inicio_anterior, 'YYYY-MM'),
        'clics_whatsapp', JSONB_BUILD_OBJECT(
            'mes', v_clics_mes,
            'mes_anterior', v_clics_mes_anterior,
            'variacion_porcentual', CASE
                WHEN v_clics_mes_anterior = 0 THEN NULL
                ELSE ROUND(
                    ((v_clics_mes - v_clics_mes_anterior)::NUMERIC * 100)
                    / v_clics_mes_anterior,
                    1
                )
            END
        ),
        'publicaciones_mas_contactadas', v_publicaciones
    );
END;
$$ LANGUAGE plpgsql STABLE;
