
-- Limpar títulos com referências ao Pornhub ou XVideos
UPDATE "Video" SET "title" = REPLACE("title", 'PornHub', 'Noirvé') WHERE "title" LIKE '%PornHub%';
UPDATE "Video" SET "title" = REPLACE("title", 'pornhub', 'noirve') WHERE "title" LIKE '%pornhub%';
UPDATE "Video" SET "title" = REPLACE("title", 'XVideos', 'Noirvé') WHERE "title" LIKE '%XVideos%';
UPDATE "Video" SET "title" = REPLACE("title", 'xvideos', 'noirve') WHERE "title" LIKE '%xvideos%';

-- Limpar descrições
UPDATE "Video" SET "description" = 'Produção exclusiva em alta definição Full HD. Conteúdo licenciado para assinantes Noirvé.'
WHERE "description" LIKE '%Pornhub%' OR "description" LIKE '%XVideos%' OR "description" LIKE '%xvideos%';

-- Limpar tagsJson
UPDATE "Video" SET "tagsJson" = REPLACE(REPLACE("tagsJson", '"pornhub",', ''), '"xvideos",', '')
WHERE "tagsJson" LIKE '%pornhub%' OR "tagsJson" LIKE '%xvideos%';

-- Normalizar nomes de produtores
UPDATE "Video" SET "producerName" = 'Noirvé Cinema Original'
WHERE "producerName" LIKE '%Pornhub%' OR "producerName" LIKE '%XVideos%' OR "producerName" = 'Licensed Webmaster Network';
