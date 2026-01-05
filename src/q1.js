/**
 * Q1: Transform dpList (Result rows) into a rectangular table for the UI.
 *
 * We treat dpList as in-memory data returned from MongoDB.
 * Shape: [{ clinic_id, patient_id, field_nm, field_value }, ...]
 *
 * Requirements:
 * - output is an array of length = expectedPatientIds.length (bounded demo: 5)
 * - each row has keys: ["patient_id", ...fieldNames] in that exact order
 * - missing (patient_id, field_nm) => default value
 *
/**
 * @typedef {Object} ResultRow
 * @property {any} clinic_id
 * @property {number} patient_id
 * @property {string} field_nm
 * @property {string} field_value
 */

/**
 * Builds a rectangular table from dpList.
 *
 * @param {ResultRow[]} dpList
 * @param {Object} opts
 * @param {number[]} opts.expectedPatientIds - the list (and order) of patient_ids to return
 * @param {string[]} opts.fieldNames - the list (and order) of fields to include (e.g. ["a","b","c"])
 * @param {(fieldName: string, patientId: number) => any} [opts.defaultValue] - default value provider
 * @returns {Array<Object>} array of rows: {patient_id, a, b, c}
 */
function buildRectangularTable(dpList, opts) {
  const expectedPatientIds = opts.expectedPatientIds || [];
  const fieldNames = opts.fieldNames || [];
  const defaultValue = opts.defaultValue || (() => null);

  // Pre-initialize rows in the desired order so output is stable and predictable.
  const rowByPatient = new Map();
  for (const pid of expectedPatientIds) {
    const row = {};
    // Guarantee key order: patient_id first, then each field in order.
    row.patient_id = pid;
    for (const fn of fieldNames) row[fn] = defaultValue(fn, pid);
    rowByPatient.set(pid, row);
  }

  // Fill with actual values; dpList may be unsorted, contain duplicates, or contain unexpected patient_id.
  for (const dp of dpList) {
    const row = rowByPatient.get(dp.patient_id);
    if (!row) continue; // ignore patients not in expected list (bounded demo)
    if (!Object.prototype.hasOwnProperty.call(row, dp.field_nm)) continue; // ignore unknown field_nm
    // If duplicates exist, last-write-wins (deterministic if dpList is stable).
    row[dp.field_nm] = dp.field_value;
  }

  return expectedPatientIds.map((pid) => rowByPatient.get(pid));
}

/**
 * A "JS-friendly" version that also reports completeness and duplicates,
 * useful for debugging data quality.
 *
 * @param {ResultRow[]} dpList
 * @param {Object} opts
 * @param {number[]} opts.expectedPatientIds
 * @param {string[]} opts.fieldNames
 * @param {(fieldName: string, patientId: number) => any} [opts.defaultValue]
 * @returns {{ rows: Array<Object>, stats: {missingCells: number, duplicateCells: number} }}
 */
function buildRectangularTableWithStats(dpList, opts) {
  const keySeen = new Set();
  let duplicateCells = 0;

  // Track which cells get filled vs remain default
  const filledCells = new Set();

  // Build the base table with defaults
  const rows = buildRectangularTable([], opts);
  
  // Index rows by patientId for fast assignment , Converts array of rows into a Map for O(1) lookup
  const rowByPatient = new Map(rows.map((r) => [r.patient_id, r]));

  // Fill with actual data and track stats
  for (const dp of dpList) {
    const row = rowByPatient.get(dp.patient_id);
    if (!row) continue;  //skip unexpected patient_id
    if (!Object.prototype.hasOwnProperty.call(row, dp.field_nm)) continue; // skip unknown field_nm

    const cellKey = `${dp.patient_id}::${dp.field_nm}`;
    if (keySeen.has(cellKey)) {
      duplicateCells++;
    } else {
      filledCells.add(cellKey); //count duplicate
    }
    keySeen.add(cellKey);  // Track first time we fill this cell

    row[dp.field_nm] = dp.field_value; // update the row
  }

  // Compute missing cells: expected grid size minus filled cells
  const expectedPatientIds = opts.expectedPatientIds || [];
  const fieldNames = opts.fieldNames || [];
  const totalExpectedCells = expectedPatientIds.length * fieldNames.length;
  const missingCells = totalExpectedCells - filledCells.size;

  return { rows, stats: { missingCells, duplicateCells } };
}

module.exports = {
  buildRectangularTable,
  buildRectangularTableWithStats,
};


//Sample usage in an Express route::
// GET /api/clinics/123/patients/table
// GET /api/clinics/123/patients/table?patientIds=1,2,3&fields=a,b,c&stats=true
// GET /api/clinics/123/patients/table/paginated?page=2&pageSize=50
// GET /api/clinics/123/patients/42

/**{
  "clinicId": "123",
  "rows": [
    { "patient_id": 1, "a": "value1", "b": "value2", "c": "value3" },
    { "patient_id": 2, "a": "value4", "b": null, "c": "value5" }
  ],
  "metadata": {
    "totalRows": 2,
    "fields": ["a", "b", "c"]
  },
  "stats": {
    "missingCells": 1,
    "duplicateCells": 0
  }
} 
**/

/*
async function getTableData(clinicId, expectedPatientIds, fieldNames) {
  // Q1a: Efficient query with index, projection, lean
  const dpList = await ResultModel.find({ clinic_id: clinicId })
    .select('patient_id field_nm field_value')  // Q1a: projection
    .lean()  // Q1a: plain objects
    .exec();  // Uses compound index on (clinic_id, patient_id)

  // Q1b: Transform to rectangular table
  const { rows, stats } = buildRectangularTableWithStats(dpList, {
    expectedPatientIds,
    fieldNames,
    defaultValue: () => null
  });

  return { clinic_id: clinicId, rows, stats };
}

*/