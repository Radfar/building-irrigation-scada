-- Zone 01 independent irrigation-zone simulator historian registry.
-- Existing Water Tank tags and history are intentionally retained.
BEGIN;
INSERT INTO tags (equipment_id, tag_name, description, data_type, unit)
SELECT e.id,v.tag_name,v.description,v.data_type,v.unit
FROM (VALUES
 ('Z01_MOISTURE','Zone 01 soil moisture','FLOAT','%'),
 ('Z01_FLOW','Zone 01 irrigation flow','FLOAT','L/min'),
 ('Z01_VALVE','Zone 01 irrigation valve position','FLOAT','%'),
 ('Z01_AUTO','Zone 01 automatic mode selected','BOOLEAN',NULL),
 ('Z01_AUTO_DEMAND','Zone 01 automatic moisture demand','BOOLEAN',NULL),
 ('Z01_MANUAL','Zone 01 manual mode selected','BOOLEAN',NULL),
 ('Z01_COMMANDED','Zone 01 effective process demand','BOOLEAN',NULL),
 ('Z01_RUNNING','Zone 01 process running state','BOOLEAN',NULL),
 ('Z01_RUN_FEEDBACK','Zone 01 run feedback','BOOLEAN',NULL),
 ('Z01_OPERATOR_STOP_LATCHED','Zone 01 latched operator STOP inhibit','BOOLEAN',NULL),
 ('Z01_FAULT','Zone 01 process fault status','BOOLEAN',NULL),
 ('Z01_PERMISSIVE','Zone 01 operating permissive','BOOLEAN',NULL),
 ('Z01_FLOW_OK','Zone 01 flow status','BOOLEAN',NULL),
 ('Z01_LOW_FLOW','Zone 01 low-flow diagnostic','BOOLEAN',NULL),
 ('Z01_PROCESS_OK','Zone 01 overall process status','BOOLEAN',NULL),
 ('Z01_COMM_OK','Zone 01 simulator communication status','BOOLEAN',NULL),
 ('Z01_SIM_ACTIVE','Zone 01 process simulator active','BOOLEAN',NULL),
 ('Z01_TOTAL_RUNTIME_SEC','Zone 01 accumulated runtime','INTEGER','s')
) AS v(tag_name,description,data_type,unit)
LEFT JOIN equipment e ON e.tag_name='Z-01'
ON CONFLICT(tag_name) DO UPDATE SET equipment_id=COALESCE(EXCLUDED.equipment_id,tags.equipment_id),description=EXCLUDED.description,data_type=EXCLUDED.data_type,unit=EXCLUDED.unit;
COMMIT;
