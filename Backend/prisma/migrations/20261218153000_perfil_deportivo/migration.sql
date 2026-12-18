ALTER TABLE "PerfilAtleta" ADD COLUMN "foto" TEXT;
ALTER TABLE "MarcaDeportivaActual" ADD COLUMN "evento" TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS "uq_pb_actual" ON "MarcaDeportivaActual" ("atletaId","disciplinaId") WHERE "tipoMarca"='PB';
CREATE UNIQUE INDEX IF NOT EXISTS "uq_sb_por_temporada" ON "MarcaDeportivaActual" ("atletaId","disciplinaId","temporadaAnio") WHERE "tipoMarca"='SB';

-- Rangos iniciales de referencia. Respetar los catálogos ya configurados.
INSERT INTO "Categoria" ("id","nombre","edadMin","edadMax")
SELECT gen_random_uuid(), nombre, minimo, maximo FROM (VALUES
 ('U12',0,11),('U14',12,13),('U16',14,15),('U18',16,17),('U20',18,19),('U23',20,22),('Mayores',23,NULL)
) AS c(nombre,minimo,maximo) WHERE NOT EXISTS (SELECT 1 FROM "Categoria");

INSERT INTO "Disciplina" ("id","nombre","tipoMedicion","unidadPredeterminada","modalidadSalida")
SELECT gen_random_uuid(), nombre, CASE WHEN unidad='s' THEN 'TIEMPO' ELSE 'DISTANCIA' END, unidad, salida
FROM (VALUES
 ('60 m','s','CARRILES_6'),
 ('100 m','s','CARRILES_6'),
 ('200 m','s','CARRILES_6'),
 ('400 m','s','CARRILES_6'),
 ('60 m vallas','s','CARRILES_6'),
 ('100 m vallas','s','CARRILES_6'),
 ('110 m vallas','s','CARRILES_6'),
 ('400 m vallas','s','CARRILES_6'),
 ('Relevo 4x100 m','s','CARRILES_6'),
 ('Relevo 4x400 m','s','CARRILES_6'),
 ('800 m','s','GRUPO_15'),
 ('1500 m','s','GRUPO_15'),
 ('3000 m','s','GRUPO_15'),
 ('3000 m con obstáculos','s','GRUPO_15'),
 ('5000 m','s','GRUPO_15'),
 ('10.000 m','s','GRUPO_15'),
 ('Media maratón','s','GRUPO_15'),
 ('Maratón','s','GRUPO_15'),
 ('Marcha atlética','s','GRUPO_15'),
 ('Salto en largo','m','CONCURSO'),
 ('Salto en alto','m','CONCURSO'),
 ('Salto con garrocha','m','CONCURSO'),
 ('Triple salto','m','CONCURSO'),
 ('Lanzamiento de bala','m','CONCURSO'),
 ('Lanzamiento de disco','m','CONCURSO'),
 ('Lanzamiento de martillo','m','CONCURSO'),
 ('Lanzamiento de jabalina','m','CONCURSO')
) AS d(nombre,unidad,salida) ON CONFLICT ("nombre") DO NOTHING;

INSERT INTO "Ejercicio" ("id","nombre","categoria")
SELECT gen_random_uuid(), nombre, categoria FROM (VALUES
 ('Sentadilla','Piernas'),('Sentadilla frontal','Piernas'),('Peso muerto','Piernas'),
 ('Peso muerto rumano','Piernas'),('Hip thrust','Piernas'),('Prensa','Piernas'),
 ('Press de banca','Tren superior'),('Press militar','Tren superior'),('Remo con barra','Tren superior'),
 ('Arranque','Potencia'),('Cargada','Potencia'),('Envión','Potencia')
) AS e(nombre,categoria) WHERE NOT EXISTS (SELECT 1 FROM "Ejercicio" x WHERE lower(x.nombre)=lower(e.nombre));
