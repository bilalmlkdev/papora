import { nextSerial, padSerial } from "../shared/documentVault.js";
import { todayIso } from "../shared/calendarHelpers.js";

export const defaultReceiptData = {
  receiptNumber: "RCPT-0001",
  receiptDate: todayIso(),
  currency: "USD",
  symbol: "$",
  theme: "light",
  billedBy: {
    name: "Bilal Malik",
    contact: "bilalmlkdev@gmail.com",
    address: "Pakistan",
  },
  billedTo: {
    name: "Your Client",
    contact: "client@example.com",
    address: "Client address",
  },
  items: [
    { name: "Service", description: "Consulting", qty: 1, price: 100.0 },
  ],
  taxPercent: 0,
  discount: 0,
  receivedAmount: 100.0,
  payment: [
    { label: "Payment Method", value: "Bank transfer" },
    { label: "Transaction Id", value: "TXN-123456" },
  ],
  termsSection: { title: "Notes", text: "Payment received in full." },
  thankyouSection: { title: "Thank you!", text: "We appreciate your payment." },
  signatureText: "Authorized Signature",
  customFields: { basic: [], company: [], client: [] },
};

// Receipt numbering and data migration, mirroring the invoice side.

export const withNextReceiptNumber = (data, docs = []) => {
  const padded = padSerial(
    nextSerial(docs.map((doc) => doc.data?.receiptNumber))
  );
  return { ...data, receiptNumber: `RCPT-${padded}` };
};

export const migrateReceiptData = (data = {}) => {
  const merged = {
    ...defaultReceiptData,
    ...data,
    billedBy: { ...defaultReceiptData.billedBy, ...(data.billedBy || {}) },
    billedTo: { ...defaultReceiptData.billedTo, ...(data.billedTo || {}) },
    termsSection: {
      ...defaultReceiptData.termsSection,
      ...(data.termsSection || {}),
    },
    thankyouSection: {
      ...defaultReceiptData.thankyouSection,
      ...(data.thankyouSection || {}),
    },
    customFields: {
      ...defaultReceiptData.customFields,
      ...(data.customFields || {}),
    },
  };

  if (!Array.isArray(merged.items)) merged.items = defaultReceiptData.items;

  if (data.taxPercent === undefined) {
    const subtotal = merged.items.reduce(
      (sum, item) =>
        sum + (Number(item.qty) || 0) * (Number(item.price) || 0),
      0
    );
    const legacyTax = Number(data.tax) || 0;
    merged.taxPercent =
      subtotal > 0 && legacyTax > 0
        ? Math.round((legacyTax / subtotal) * 10000) / 100
        : 0;
  }

  if (typeof merged.discount !== "number") merged.discount = 0;
  delete merged.tax;
  return merged;
};

export const freshReceiptData = (docs = []) => ({
  ...withNextReceiptNumber(migrateReceiptData({}), docs),
  receiptDate: todayIso(),
});
