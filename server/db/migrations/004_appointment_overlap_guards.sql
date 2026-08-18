CREATE EXTENSION IF NOT EXISTS btree_gist WITH SCHEMA public;

DO $migration$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'appointments_accepted_teacher_time_excl'
      AND conrelid = 'appointments'::regclass
  ) THEN
    ALTER TABLE appointments
      ADD CONSTRAINT appointments_accepted_teacher_time_excl
      EXCLUDE USING gist (
        teacher_id WITH =,
        tstzrange(scheduled_start, scheduled_end, '[)') WITH &&
      )
      WHERE (status = 'accepted');
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'appointments_accepted_student_time_excl'
      AND conrelid = 'appointments'::regclass
  ) THEN
    ALTER TABLE appointments
      ADD CONSTRAINT appointments_accepted_student_time_excl
      EXCLUDE USING gist (
        student_id WITH =,
        tstzrange(scheduled_start, scheduled_end, '[)') WITH &&
      )
      WHERE (status = 'accepted');
  END IF;
END
$migration$;