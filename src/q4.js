/**
 * Q4 helper: basic two-sample t-test (Welch) for A/B experiment discussion.
 * We keep it tiny and dependency-free; enough for interview reasoning & unit tests.
 *
 * NOTE: For real analytics, you'd use a stats package and handle non-normality,
 * outliers, CUPED, sequential testing, etc.
 */

/**
 * @param {number} n
 * @param {number} sd
 * @returns {number} variance
 */
function varianceFromSd(sd) {
  return sd * sd;
}

/**
 * Welch's t statistic and degrees of freedom.
 * Why Welch's t-test?
   The two groups have different standard deviations (SD=4 vs SD=3 vs SD=6)
   Welch's test doesn't assume equal variance (unlike Student's t-test)
   It calculates standard error (SE) accounting for both sample sizes and variances
   Large N means we can use normal approximation
 * @param {Object} a
 * @param {number} a.n
 * @param {number} a.mean
 * @param {number} a.sd
 * @param {Object} b
 * @param {number} b.n
 * @param {number} b.mean
 * @param {number} b.sd
 * @returns {{ t: number, df: number, se: number, diff: number }}
 */
function welchT(a, b) {
  const va = varianceFromSd(a.sd) / a.n;
  const vb = varianceFromSd(b.sd) / b.n;
  const se = Math.sqrt(va + vb);
  const diff = b.mean - a.mean;
  const t = diff / se;

  // Welch–Satterthwaite equation
  const num = (va + vb) * (va + vb);
  const den = (va * va) / (a.n - 1) + (vb * vb) / (b.n - 1);
  const df = num / den;

  return { t, df, se, diff };
}

/**
 * 95% CI for mean difference using normal approx (n is large here).
 * Computes Confidence Interval around the difference.
 * @param {{diff:number, se:number}} stats
 * @param {number} [z] default 1.96
 * @returns {{low:number, high:number}}
 */
function ciDiff(stats, z) {
  const zz = typeof z === "number" ? z : 1.96;
  return { low: stats.diff - zz * stats.se, high: stats.diff + zz * stats.se };
}

module.exports = { welchT, ciDiff };
