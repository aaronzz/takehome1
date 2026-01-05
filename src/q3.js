/**
 * Q3: Async logger ordering.
 *
 * The original implementation:
 *   formatter(message).then(v => console.log(v))
 * can print out of order because formatter resolves in nondeterministic order.
 *
 * Fix: enforce in-order draining with an internal Promise chain (a FIFO).
 *
 * Keep same public API:
 *   const log = skibidi(formatter);
 *   log.lowKey("msg");
 */

/**
 * @template T
 * @typedef {(msg: string) => Promise<T>} Yap
 */

/**
 * @typedef {{ lowKey(message: string): void }} Logger
 */

/**
 * Ordered version: preserves call order for outputs.
 *
 * Key idea:
 * - Maintain a promise chain `tail`.
 * - Each log call appends work to the chain.
 * - Even if formatter resolves early, we don't emit until its turn in the chain.
 *
 * Public API: skibidi(formatter, output?)
 * - Original usage: skibidi(formatter) - uses console.log
 * - Testable usage: skibidi(formatter, customOutput) - injects output for testing
 *
 * @template T
 * @param {Yap<T>} formatter
 * @param {(v: T) => void} [output] - optional output handler (defaults to console.log)
 * @returns {Logger}
 */
function skibidi(formatter, output) {
  const out = output || ((v) => console.log(v));

  /** @type {Promise<void>} */
  let tail = Promise.resolve();

  return {
    lowKey(message) {
      // Attach to the chain. We intentionally swallow errors so logging doesn't crash app;
      tail = tail
        .then(() => formatter(message))
        .then((v) => out(v))
        .catch((err) => {
          // In production you'd emit to stderr and/or a metrics counter.
          // We keep it simple and non-throwing.
          console.error("logger error", err);
        });
    },
  };
}

module.exports = {
  skibidi,
};
