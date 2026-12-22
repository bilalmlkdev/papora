import React from "react";
import { useTheme } from "../invoice/pdf/useTheme.js";
import { computeTotals } from "../shared/totals.js";

const ReceiptTotalsBlock = ({ product }) => {
  const t = useTheme();
  const { discountAmount, taxAmount, taxRate, total } = computeTotals(
    product.items,
    product
  );
  const received = product.receivedAmount ?? total;
  const money = (value) => `${product.symbol} ${value.toFixed(2)}`;
  const rowClass = `flex justify-between items-center gap-x-10 py-2 border-b border-dashed ${t.borderSoft}`;

  return (
    <div className="flex justify-end items-center w-full mb-4">
      <div className="w-[40%]">
        {discountAmount > 0 && (
          <div className={rowClass}>
            <span className={`text-xs ${t.body}`}>Discount</span>
            <span className={`text-xs pr-2 ${t.body}`}>
              - {money(discountAmount)}
            </span>
          </div>
        )}
        {taxRate > 0 && (
          <div className={rowClass}>
            <span className={`text-xs ${t.body}`}>Tax ({taxRate}%)</span>
            <span className={`text-xs pr-2 ${t.body}`}>{money(taxAmount)}</span>
          </div>
        )}
        <div className={rowClass}>
          <span className={`text-xs ${t.body}`}>Total Due</span>
          <span className={`text-xs pr-2 ${t.body}`}>{money(total)}</span>
        </div>
        <div className={rowClass}>
          <span className={`text-sm font-medium ${t.heading}`}>
            Payment Received
          </span>
          <span className={`text-sm font-medium pr-2 ${t.heading}`}>
            {money(received)}
          </span>
        </div>
      </div>
    </div>
  );
};

export default ReceiptTotalsBlock;
