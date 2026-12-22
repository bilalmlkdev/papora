import React from "react";
import { useTheme } from "./useTheme.js";
import { computeTotals } from "../../shared/totals.js";

const TotalsBlock = ({ product }) => {
  const t = useTheme();
  const { subtotal, discountAmount, taxAmount, taxRate, total } = computeTotals(
    product.items,
    product
  );
  const money = (value) => `${product.symbol} ${value.toFixed(2)}`;
  const rowClass = `flex justify-between items-center gap-x-10 py-2 border-b border-dashed ${t.borderSoft}`;

  return (
    <div className="flex justify-end items-center w-full mb-4">
      <div className="w-[40%]">
        <div className={rowClass}>
          <span className={`text-xs ${t.body}`}>Subtotal</span>
          <span className={`text-xs pr-2 ${t.body}`}>{money(subtotal)}</span>
        </div>
        {discountAmount > 0 && (
          <div className={rowClass}>
            <span className={`text-xs ${t.body}`}>Discount</span>
            <span className={`text-xs pr-2 ${t.body}`}>
              - {money(discountAmount)}
            </span>
          </div>
        )}
        <div className={rowClass}>
          <span className={`text-xs ${t.body}`}>
            Tax{taxRate > 0 ? ` (${taxRate}%)` : ""}
          </span>
          <span className={`text-xs pr-2 ${t.body}`}>{money(taxAmount)}</span>
        </div>
        <div className={rowClass}>
          <span className={`text-sm font-medium ${t.heading}`}>Total</span>
          <span className={`text-sm font-medium pr-2 ${t.heading}`}>
            {money(total)}
          </span>
        </div>
      </div>
    </div>
  );
};

export default TotalsBlock;
