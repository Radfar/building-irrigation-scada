-- Separate the independent Water Tank Modbus testbed from numbered irrigation zones.
-- Rename the seven legacy Water Tank observations in place. Updating tags.tag_name
-- preserves tag IDs and all existing tag_values history.
BEGIN;

DO $$
DECLARE
    conflicting_targets INTEGER;
BEGIN
    SELECT COUNT(*)
    INTO conflicting_targets
    FROM (VALUES
        ('P01_RUN_FEEDBACK', 'WT_PUMP_RUN_FEEDBACK'),
        ('P01_FREQUENCY', 'WT_PUMP_FREQUENCY'),
        ('P01_SPEED', 'WT_PUMP_SPEED'),
        ('P01_FLOW', 'WT_FLOW'),
        ('P01_FAULT', 'WT_PUMP_FAULT'),
        ('T01_LEVEL', 'WT_TANK_LEVEL'),
        ('V01_POSITION', 'WT_VALVE_POSITION')
    ) AS rename_map(old_name, new_name)
    JOIN tags AS old_tag ON old_tag.tag_name = rename_map.old_name
    JOIN tags AS new_tag ON new_tag.tag_name = rename_map.new_name;

    IF conflicting_targets > 0 THEN
        RAISE EXCEPTION
            'Water Tank tag namespace migration aborted: one or more WT_ target tags already exist alongside legacy tags';
    END IF;
END $$;

UPDATE tags AS t
SET
    tag_name = rename_map.new_name,
    description = rename_map.description
FROM (VALUES
    ('P01_RUN_FEEDBACK', 'WT_PUMP_RUN_FEEDBACK', 'Water Tank testbed pump running feedback'),
    ('P01_FREQUENCY', 'WT_PUMP_FREQUENCY', 'Water Tank testbed pump output frequency'),
    ('P01_SPEED', 'WT_PUMP_SPEED', 'Water Tank testbed pump speed'),
    ('P01_FLOW', 'WT_FLOW', 'Water Tank testbed process flow'),
    ('P01_FAULT', 'WT_PUMP_FAULT', 'Water Tank testbed pump fault status'),
    ('T01_LEVEL', 'WT_TANK_LEVEL', 'Water Tank testbed tank level'),
    ('V01_POSITION', 'WT_VALVE_POSITION', 'Water Tank testbed valve position')
) AS rename_map(old_name, new_name, description)
WHERE t.tag_name = rename_map.old_name;

COMMIT;
