ALTER TABLE courses
  ADD COLUMN cover_file_id uuid,
  ADD CONSTRAINT courses_cover_file_id_fkey
    FOREIGN KEY (cover_file_id)
    REFERENCES files(id)
    ON UPDATE CASCADE
    ON DELETE RESTRICT;

CREATE INDEX courses_cover_file_id_idx
  ON courses (cover_file_id)
  WHERE cover_file_id IS NOT NULL;
