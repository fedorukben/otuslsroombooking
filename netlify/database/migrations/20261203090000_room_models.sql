-- Optional 3D model for a room ('' = none). Adding the column changes nothing about existing rooms.
ALTER TABLE rooms ADD COLUMN IF NOT EXISTS model_3d TEXT NOT NULL DEFAULT '';

-- Attach the Learning Lab model to the room it was built from (SHA 223), if it's already set up.
UPDATE rooms SET model_3d = 'learning-lab'
WHERE model_3d = ''
  AND (code || ' ' || name) LIKE '%223%'
  AND (name ILIKE '%learning lab%' OR code ILIKE '%SHA%');
