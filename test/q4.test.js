const { welchT, ciDiff } = require("../src/q4");

describe("Q4 stats helpers", () => {
  test("computes Welch t and CI directionally for given sample sizes", () => {
    const control = { n: 12000, mean: 7.0, sd: 4 };
    const varA = { n: 12000, mean: 6.7, sd: 3 };
    const varB = { n: 12000, mean: 7.1, sd: 6 };

    const a = welchT(control, varA);
    const b = welchT(control, varB);

    // A is worse than control => negative diff (variant - control)
    expect(a.diff).toBeCloseTo(-0.3, 10);
    // B slightly better => positive diff
    expect(b.diff).toBeCloseTo(0.1, 10);

    const aCI = ciDiff(a);
    const bCI = ciDiff(b);

    // With these large n, A should be clearly < 0 (CI likely negative).
    expect(aCI.high).toBeLessThan(0);

    // B is tiny lift; depending on variance, CI may include 0.
    expect(bCI.low).toBeLessThanOrEqual(0);
    expect(bCI.high).toBeGreaterThanOrEqual(0);
  });
});
