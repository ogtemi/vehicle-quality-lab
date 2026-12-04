CREATE TABLE survey_facts (
    id uuid PRIMARY KEY,
    vehicle text NOT NULL,
    score integer NOT NULL CHECK (score BETWEEN 1 AND 5),
    submitted_at timestamptz NOT NULL,
    loaded_at timestamptz NOT NULL
);

CREATE VIEW vehicle_quality AS
SELECT vehicle, count(*)::integer AS submissions, avg(score)::float8 AS average_score
FROM survey_facts
GROUP BY vehicle;
