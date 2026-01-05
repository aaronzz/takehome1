const { buildRectangularTable, buildRectangularTableWithStats } = require("../src/q1");

describe("Q1 rectangular table builder", () => {
  test("builds 5x4 rectangular matrix with defaults and stable key order", () => {
    const dpList = [
      { patient_id: 1, field_nm: "a", field_value: "1" },
      { patient_id: 1, field_nm: "b", field_value: "2" },
      { patient_id: 3, field_nm: "a", field_value: "3" },
    ];

    const rows = buildRectangularTable(dpList, {
      expectedPatientIds: [1, 2, 3, 4, 5],
      fieldNames: ["a", "b", "c"],
      defaultValue: () => "",
    });

    expect(rows).toHaveLength(5);

    for (const r of rows) {
      expect(Object.keys(r)).toEqual(["patient_id", "a", "b", "c"]);
    }

    expect(rows[0]).toEqual({ patient_id: 1, a: "1", b: "2", c: "" });
    expect(rows[1]).toEqual({ patient_id: 2, a: "", b: "", c: "" });
    expect(rows[2]).toEqual({ patient_id: 3, a: "3", b: "", c: "" });
  });

  test("does not assume dpList is sorted by patient_id (fixes original bug)", () => {
    // patient 1 appears, then patient 2, then patient 1 again (unsorted)
    const dpList = [
      { patient_id: 1, field_nm: "a", field_value: "1" },
      { patient_id: 2, field_nm: "a", field_value: "2" },
      { patient_id: 1, field_nm: "b", field_value: "9" },
    ];

    const { rows, stats } = buildRectangularTableWithStats(dpList, {
      expectedPatientIds: [1, 2, 3, 4, 5],
      fieldNames: ["a", "b", "c"],
      defaultValue: () => null,
    });

    expect(rows[0]).toEqual({ patient_id: 1, a: "1", b: "9", c: null });
    expect(rows[1]).toEqual({ patient_id: 2, a: "2", b: null, c: null });

    // no duplicate cells here (patient 1 has a and b)
    expect(stats.duplicateCells).toBe(0);
  });

  test("counts duplicate cells", () => {
    const dpList = [
      { patient_id: 1, field_nm: "a", field_value: "1" },
      { patient_id: 1, field_nm: "a", field_value: "2" }, // duplicate cell
    ];

    const { rows, stats } = buildRectangularTableWithStats(dpList, {
      expectedPatientIds: [1, 2, 3, 4, 5],
      fieldNames: ["a", "b", "c"],
      defaultValue: () => "",
    });

    expect(rows[0].a).toBe("2"); // last-write-wins
    expect(stats.duplicateCells).toBe(1);
  });
});
