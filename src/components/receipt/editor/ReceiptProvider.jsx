import React, { useCallback, useEffect, useRef, useState } from "react";
import { currency, themes } from "../../invoice/data/defaults.js";
import { normalizeTheme } from "../../invoice/data/themePresets.js";
import { defaultReceiptData, freshReceiptData, migrateReceiptData, withNextReceiptNumber } from "../defaults.js";
import { idbSet, idbGet, idbDelete } from "../../invoice/utils/imageVault.js";
import { ReceiptContext } from "./receiptState.js";
import { DocumentsContext } from "../../shared/documentsContext.js";
import {
  createDocId,
  deleteDocument,
  duplicateDocument,
  getDocument,
  listDocuments,
  saveDocument,
} from "../../shared/documentVault.js";
import { computeTotals } from "../../shared/totals.js";

const KIND = "receipt";
const ACTIVE_DOC_KEY = "papora_active_receipt";
const LEGACY_DATA_KEY = "receiptData";
const AUTOSAVE_MS = 500;

export const ReceiptProvider = ({ children }) => {
  const [receiptData, setReceiptData] = useState(defaultReceiptData);
  const [logoImage, setLogoImage] = useState(null);
  const [signatureImage, setSignatureImage] = useState(null);
  const [currentDocumentId, setCurrentDocumentId] = useState(null);
  const [documents, setDocuments] = useState([]);
  const hydratedRef = useRef(false);
  const latestRef = useRef({ id: null, data: null });

  useEffect(() => {
    let cancelled = false;

    (async () => {
      let docs = [];
      try {
        docs = await listDocuments(KIND);
      } catch {
        docs = [];
      }

      let doc = null;
      const activeId = localStorage.getItem(ACTIVE_DOC_KEY);
      if (activeId) {
        try {
          doc = await getDocument(activeId);
        } catch {
          doc = null;
        }
      }
      if (!doc && docs.length > 0) {
        try {
          doc = await getDocument(docs[0].id);
        } catch {
          doc = null;
        }
      }

      let data;
      if (doc) {
        data = migrateReceiptData(doc.data);
        try {
          doc = await saveDocument({ ...doc, data });
        } catch {
          // Keep the in-memory copy even if the write fails.
        }
      } else {
        let legacy = null;
        try {
          legacy = JSON.parse(localStorage.getItem(LEGACY_DATA_KEY) || "null");
        } catch {
          legacy = null;
        }
        data = legacy ? migrateReceiptData(legacy) : freshReceiptData(docs);
        try {
          // A stable id for the very first document: React StrictMode runs the
          // init effect twice, and a random id would create two documents.
          doc = await saveDocument({ id: `${KIND}-boot`, kind: KIND, data });
          docs = await listDocuments(KIND);
        } catch {
          doc = { id: `${KIND}-boot`, kind: KIND, data };
        }
      }

      if (cancelled) return;
      setReceiptData(data);
      setCurrentDocumentId(doc.id);
      localStorage.setItem(ACTIVE_DOC_KEY, doc.id);
      localStorage.removeItem(LEGACY_DATA_KEY);
      setDocuments(docs);
      latestRef.current = { id: doc.id, data };
      hydratedRef.current = true;
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    latestRef.current = { id: currentDocumentId, data: receiptData };
  }, [receiptData, currentDocumentId]);

  useEffect(() => {
    if (!hydratedRef.current || !currentDocumentId) return;
    const payload = { id: currentDocumentId, kind: KIND, data: receiptData };
    const timeout = setTimeout(() => {
      saveDocument(payload)
        .then(() => listDocuments(KIND))
        .then(setDocuments)
        .catch(() => {});
    }, AUTOSAVE_MS);
    return () => clearTimeout(timeout);
  }, [receiptData, currentDocumentId]);

  useEffect(
    () => () => {
      const { id, data } = latestRef.current;
      if (hydratedRef.current && id && data) {
        saveDocument({ id, kind: KIND, data }).catch(() => {});
      }
    },
    []
  );

  const persistCurrent = useCallback(async () => {
    const { id, data } = latestRef.current;
    if (id && data) {
      try {
        await saveDocument({ id, kind: KIND, data });
      } catch {
        // Best effort.
      }
    }
  }, []);

  const openDocument = useCallback(
    async (id) => {
      await persistCurrent();
      const doc = await getDocument(id);
      if (!doc) return;
      const data = migrateReceiptData(doc.data);
      setReceiptData(data);
      setCurrentDocumentId(doc.id);
      localStorage.setItem(ACTIVE_DOC_KEY, doc.id);
      setDocuments(await listDocuments(KIND));
    },
    [persistCurrent]
  );

  const createFreshDocument = useCallback(async () => {
    const docs = await listDocuments(KIND);
    const data = freshReceiptData(docs);
    const doc = await saveDocument({ id: createDocId(), kind: KIND, data });
    setReceiptData(data);
    setCurrentDocumentId(doc.id);
    localStorage.setItem(ACTIVE_DOC_KEY, doc.id);
    setDocuments(await listDocuments(KIND));
  }, []);

  const newDocument = useCallback(async () => {
    await persistCurrent();
    await createFreshDocument();
  }, [persistCurrent, createFreshDocument]);

  const duplicateCurrentDocument = useCallback(
    async (id) => {
      await persistCurrent();
      const docs = await listDocuments(KIND);
      const copy = await duplicateDocument(id, (data) =>
        withNextReceiptNumber(migrateReceiptData(data), docs)
      );
      if (!copy) return;
      setReceiptData(copy.data);
      setCurrentDocumentId(copy.id);
      localStorage.setItem(ACTIVE_DOC_KEY, copy.id);
      setDocuments(await listDocuments(KIND));
    },
    [persistCurrent]
  );

  const removeDocument = useCallback(
    async (id) => {
      const all = await listDocuments(KIND);
      // The last document stays: deleting it would only recreate a blank one.
      if (all.length <= 1) return;

      await deleteDocument(id);
      const docs = await listDocuments(KIND);
      setDocuments(docs);
      if (id !== currentDocumentId) return;

      const doc = docs[0] ? await getDocument(docs[0].id) : null;
      if (doc) {
        setReceiptData(migrateReceiptData(doc.data));
        setCurrentDocumentId(doc.id);
        localStorage.setItem(ACTIVE_DOC_KEY, doc.id);
      }
    },
    [currentDocumentId]
  );

  useEffect(() => {
    (async () => {
      const [logo, sig] = await Promise.all([
        idbGet("receipt_logo"),
        idbGet("receipt_signature"),
      ]);
      if (logo) setLogoImage(logo);
      if (sig) setSignatureImage(sig);
    })();
  }, []);

  const updateBasicInfo = (field, value) => {
    setReceiptData((prev) => ({ ...prev, [field]: value }));
  };

  const updateCurrency = (currencyCode) => {
    const selectedCurrency = currency.countries.find((c) => c.code === currencyCode);
    if (selectedCurrency) {
      setReceiptData((prev) => ({
        ...prev,
        currency: selectedCurrency.code,
        symbol: selectedCurrency.symbol,
      }));
    }
  };

  const updateTheme = (theme) => {
    setReceiptData((prev) => ({ ...prev, theme: normalizeTheme(theme) }));
  };

  const updateBilledBy = (field, value) => {
    setReceiptData((prev) => ({
      ...prev,
      billedBy: { ...prev.billedBy, [field]: value },
    }));
  };

  const updateBilledTo = (field, value) => {
    setReceiptData((prev) => ({
      ...prev,
      billedTo: { ...prev.billedTo, [field]: value },
    }));
  };

  const addCustomField = (section, field) => {
    if (!field.label.trim() || !field.value.trim()) return;
    setReceiptData((prev) => ({
      ...prev,
      customFields: {
        ...prev.customFields,
        [section]: [...prev.customFields[section], { ...field, id: Date.now() }],
      },
    }));
  };

  const updateCustomField = (section, index, field, value) => {
    setReceiptData((prev) => {
      const newCustomFields = { ...prev.customFields };
      if (newCustomFields[section][index]) {
        newCustomFields[section][index] = {
          ...newCustomFields[section][index],
          [field]: value,
        };
      }
      return { ...prev, customFields: newCustomFields };
    });
  };

  const removeCustomField = (section, index) => {
    setReceiptData((prev) => ({
      ...prev,
      customFields: {
        ...prev.customFields,
        [section]: prev.customFields[section].filter((_, i) => i !== index),
      },
    }));
  };

  const updateItem = (index, field, value) => {
    const parsed =
      field === "price" || field === "qty"
        ? typeof value === "number"
          ? value
          : parseFloat(value) || 0
        : value;
    // Functional update: the edit dialog patches several fields in a row,
    // and each patch must see the previous one.
    setReceiptData((prev) => {
      const items = [...prev.items];
      items[index] = { ...items[index], [field]: parsed };
      return { ...prev, items };
    });
  };

  const addItem = (item = { name: "", description: "", qty: 1, price: 0 }) => {
    setReceiptData((prev) => ({ ...prev, items: [...prev.items, item] }));
  };

  const removeItem = (index) => {
    setReceiptData((prev) => {
      if (prev.items.length <= 1) return prev;
      return { ...prev, items: prev.items.filter((_, i) => i !== index) };
    });
  };

  const updatePayment = (index, field, value) => {
    const newPayment = [...receiptData.payment];
    newPayment[index] = { ...newPayment[index], [field]: value };
    setReceiptData((prev) => ({ ...prev, payment: newPayment }));
  };

  const addPaymentField = () => {
    setReceiptData((prev) => ({ ...prev, payment: [...prev.payment, { label: "", value: "" }] }));
  };

  const removePaymentField = (index) => {
    if (receiptData.payment.length > 1) {
      const newPayment = receiptData.payment.filter((_, i) => i !== index);
      setReceiptData((prev) => ({ ...prev, payment: newPayment }));
    }
  };

  const updateTermsSection = (field, value) => {
    setReceiptData((prev) => ({ ...prev, termsSection: { ...prev.termsSection, [field]: value } }));
  };

  const updateThankyouSection = (field, value) => {
    setReceiptData((prev) => ({ ...prev, thankyouSection: { ...prev.thankyouSection, [field]: value } }));
  };

  const updateSignatureText = (value) => {
    setReceiptData((prev) => ({ ...prev, signatureText: value }));
  };

  const updateTaxPercent = (value) => {
    const taxPercent = typeof value === "number" ? value : parseFloat(value) || 0;
    setReceiptData((prev) => ({
      ...prev,
      taxPercent: Math.min(100, Math.max(0, taxPercent)),
    }));
  };

  const updateDiscount = (value) => {
    const discount = typeof value === "number" ? value : parseFloat(value) || 0;
    setReceiptData((prev) => ({ ...prev, discount: Math.max(0, discount) }));
  };

  const updateReceivedAmount = (value) => {
    const receivedAmount = typeof value === "number" ? value : parseFloat(value) || 0;
    setReceiptData((prev) => ({ ...prev, receivedAmount: Math.max(0, receivedAmount) }));
  };

  const uploadLogo = (file) => {
    try {
      if (file.size > 500 * 1024) {
        throw new Error("Logo must be <= 500KB");
      }
      const reader = new FileReader();
      reader.onload = (e) => {
        const dataUrl = e.target.result;
        setLogoImage(dataUrl);
        idbSet("receipt_logo", dataUrl);
      };
      reader.readAsDataURL(file);
    } catch (error) {
      console.error("Error uploading logo:", error);
    }
  };

  const uploadSignature = (file) => {
    try {
      if (file.size > 500 * 1024) {
        throw new Error("Signature must be <= 500KB");
      }
      const reader = new FileReader();
      reader.onload = (e) => {
        const dataUrl = e.target.result;
        setSignatureImage(dataUrl);
        idbSet("receipt_signature", dataUrl);
      };
      reader.readAsDataURL(file);
    } catch (error) {
      console.error("Error uploading signature:", error);
    }
  };

  const removeLogo = () => {
    setLogoImage(null);
    idbDelete("receipt_logo");
  };

  const removeSignature = () => {
    setSignatureImage(null);
    idbDelete("receipt_signature");
  };

  const { subtotal, discountAmount, taxAmount, total } = computeTotals(
    receiptData.items,
    receiptData
  );

  const value = {
    receiptData,
    logoImage,
    signatureImage,
    subtotal,
    discountAmount,
    taxAmount,
    total,
    currency,
    themes,
    updateBasicInfo,
    updateCurrency,
    updateTheme,
    updateBilledBy,
    updateBilledTo,
    addCustomField,
    updateCustomField,
    removeCustomField,
    updateItem,
    addItem,
    removeItem,
    updatePayment,
    addPaymentField,
    removePaymentField,
    updateTermsSection,
    updateThankyouSection,
    updateSignatureText,
    updateTaxPercent,
    updateDiscount,
    updateReceivedAmount,
    uploadLogo,
    uploadSignature,
    removeLogo,
    removeSignature,
  };

  const documentsApi = {
    kind: KIND,
    documents,
    currentId: currentDocumentId,
    openDocument,
    newDocument,
    duplicateDocument: duplicateCurrentDocument,
    deleteDocument: removeDocument,
  };

  return (
    <ReceiptContext.Provider value={value}>
      <DocumentsContext.Provider value={documentsApi}>
        {children}
      </DocumentsContext.Provider>
    </ReceiptContext.Provider>
  );
};

export default ReceiptProvider;
