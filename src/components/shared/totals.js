// One place for the money math. The preview, the editor summary and the PDF
// all call this, so they can never disagree with each other.

export const roundMoney = (value) =>
  Math.round((value + Number.EPSILON) * 100) / 100;

export const clampNumber = (value, min, max) => {
  const parsed = typeof value === "number" ? value : parseFloat(value);
  if (Number.isNaN(parsed)) return min;
  return Math.min(max, Math.max(min, parsed));
};

/**
 * Compute every derived total for a document.
 *
 * The tax percentage applies to what is left after the discount, and the
 * discount can never exceed the subtotal, so a document can not go negative.
 */
export const computeTotals = (
  items = [],
  { taxPercent = 0, discount = 0 } = {}
) => {
  const subtotal = roundMoney(
    items.reduce(
      (sum, item) =>
        sum + (Number(item.qty) || 0) * (Number(item.price) || 0),
      0
    )
  );
  const discountAmount = roundMoney(
    Math.min(Math.max(0, Number(discount) || 0), subtotal)
  );
  const taxable = roundMoney(subtotal - discountAmount);
  const taxRate = clampNumber(taxPercent, 0, 100);
  const taxAmount = roundMoney(taxable * (taxRate / 100));
  const total = roundMoney(taxable + taxAmount);

  return { subtotal, discountAmount, taxable, taxRate, taxAmount, total };
};
