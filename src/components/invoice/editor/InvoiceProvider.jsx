import React, { useCallback, useEffect, useRef, useState } from "react";
import { currency, defaultInvoiceData, freshInvoiceData, migrateInvoiceData, themes, withNextInvoiceNumber } from "../data/defaults.js";
import { normalizeTheme } from "../data/themePresets.js";
import { idbSet, idbGet, idbDelete } from "../utils/imageVault.js";
import { InvoiceContext } from "./invoiceState.js";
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

const KIND = "invoice";
const ACTIVE_DOC_KEY = "papora_active_invoice";
const LEGACY_DATA_KEY = "invoiceData";
const AUTOSAVE_MS = 500;

export const InvoiceProvider = ({ children }) => {
  const [invoiceData, setInvoiceData] = useState(defaultInvoiceData);
  const [logoImage, setLogoImage] = useState(null);
  const [signatureImage, setSignatureImage] = useState(null);
  const [currentDocumentId, setCurrentDocumentId] = useState(null);
  const [documents, setDocuments] = useState([]);
  const hydratedRef = useRef(false);
  const latestRef = useRef({ id: null, data: null });

  // Restore the last open document (or migrate the old single-slot save).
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
        data = migrateInvoiceData(doc.data);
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
        data = legacy ? migrateInvoiceData(legacy) : freshInvoiceData(docs);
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
      setInvoiceData(data);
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
    latestRef.current = { id: currentDocumentId, data: invoiceData };
  }, [invoiceData, currentDocumentId]);

  // Debounced autosave of the open document.
  useEffect(() => {
    if (!hydratedRef.current || !currentDocumentId) return;
    const payload = { id: currentDocumentId, kind: KIND, data: invoiceData };
    const timeout = setTimeout(() => {
      saveDocument(payload)
        .then(() => listDocuments(KIND))
        .then(setDocuments)
        .catch(() => {});
    }, AUTOSAVE_MS);
    return () => clearTimeout(timeout);
  }, [invoiceData, currentDocumentId]);

  // Flush pending edits when the workspace unmounts (e.g. switching to receipt).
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
        // Saving is best effort; the open document stays usable.
      }
    }
  }, []);

  const openDocument = useCallback(
    async (id) => {
      await persistCurrent();
      const doc = await getDocument(id);
      if (!doc) return;
      const data = migrateInvoiceData(doc.data);
      setInvoiceData(data);
      setCurrentDocumentId(doc.id);
      localStorage.setItem(ACTIVE_DOC_KEY, doc.id);
      setDocuments(await listDocuments(KIND));
    },
    [persistCurrent]
  );

  const createFreshDocument = useCallback(async () => {
    const docs = await listDocuments(KIND);
    const data = freshInvoiceData(docs);
    const doc = await saveDocument({ id: createDocId(), kind: KIND, data });
    setInvoiceData(data);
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
        withNextInvoiceNumber(migrateInvoiceData(data), docs)
      );
      if (!copy) return;
      setInvoiceData(copy.data);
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
        setInvoiceData(migrateInvoiceData(doc.data));
        setCurrentDocumentId(doc.id);
        localStorage.setItem(ACTIVE_DOC_KEY, doc.id);
      }
    },
    [currentDocumentId]
  );

  useEffect(() => {
    (async () => {
      const [logo, sig] = await Promise.all([
        idbGet("invoice_logo"),
        idbGet("invoice_signature"),
      ]);
      if (logo) setLogoImage(logo);
      if (sig) setSignatureImage(sig);
    })();
  }, []);

  // Update functions
  const updateBasicInfo = (field, value) => {
    setInvoiceData((prev) => ({ ...prev, [field]: value }));
  };

  const updateCurrency = (currencyCode) => {
    const selectedCurrency = currency.countries.find(
      (c) => c.code === currencyCode
    );
    if (selectedCurrency) {
      setInvoiceData((prev) => ({
        ...prev,
        currency: selectedCurrency.code,
        symbol: selectedCurrency.symbol,
      }));
    }
  };

  const updateTheme = (theme) => {
    setInvoiceData((prev) => ({ ...prev, theme: normalizeTheme(theme) }));
  };

  const updateBilledBy = (field, value) => {
    setInvoiceData((prev) => ({
      ...prev,
      billedBy: { ...prev.billedBy, [field]: value },
    }));
  };

  const updateBilledTo = (field, value) => {
    setInvoiceData((prev) => ({
      ...prev,
      billedTo: { ...prev.billedTo, [field]: value },
    }));
  };

  // Enhanced custom field functions
  const addCustomField = (section, field) => {
    if (!field.label.trim() || !field.value.trim()) {
      console.warn("Custom field must have both label and value");
      return;
    }

    setInvoiceData((prev) => ({
      ...prev,
      customFields: {
        ...prev.customFields,
        [section]: [
          ...prev.customFields[section],
          { ...field, id: Date.now() },
        ],
      },
    }));
  };

  const updateCustomField = (section, index, field, value) => {
    setInvoiceData((prev) => {
      const newCustomFields = { ...prev.customFields };
      if (newCustomFields[section][index]) {
        newCustomFields[section][index] = {
          ...newCustomFields[section][index],
          [field]: value,
        };
      }
      return {
        ...prev,
        customFields: newCustomFields,
      };
    });
  };

  const removeCustomField = (section, index) => {
    setInvoiceData((prev) => ({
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
    setInvoiceData((prev) => {
      const items = [...prev.items];
      items[index] = { ...items[index], [field]: parsed };
      return { ...prev, items };
    });
  };

  const addItem = (item = { name: "", description: "", qty: 1, price: 0 }) => {
    setInvoiceData((prev) => ({
      ...prev,
      items: [...prev.items, item],
    }));
  };

  const removeItem = (index) => {
    setInvoiceData((prev) => {
      if (prev.items.length <= 1) return prev;
      return { ...prev, items: prev.items.filter((_, i) => i !== index) };
    });
  };

  const updatePayment = (index, field, value) => {
    const newPayment = [...invoiceData.payment];
    newPayment[index] = { ...newPayment[index], [field]: value };
    setInvoiceData((prev) => ({ ...prev, payment: newPayment }));
  };

  const addPaymentField = () => {
    setInvoiceData((prev) => ({
      ...prev,
      payment: [...prev.payment, { label: "", value: "" }],
    }));
  };

  const removePaymentField = (index) => {
    if (invoiceData.payment.length > 1) {
      const newPayment = invoiceData.payment.filter((_, i) => i !== index);
      setInvoiceData((prev) => ({ ...prev, payment: newPayment }));
    }
  };

  const updateTermsSection = (field, value) => {
    setInvoiceData((prev) => ({
      ...prev,
      termsSection: { ...prev.termsSection, [field]: value },
    }));
  };

  const updateThankyouSection = (field, value) => {
    setInvoiceData((prev) => ({
      ...prev,
      thankyouSection: { ...prev.thankyouSection, [field]: value },
    }));
  };

  const updateSignatureText = (value) => {
    setInvoiceData((prev) => ({ ...prev, signatureText: value }));
  };

  const updateTaxPercent = (value) => {
    const taxPercent = typeof value === "number" ? value : parseFloat(value) || 0;
    setInvoiceData((prev) => ({
      ...prev,
      taxPercent: Math.min(100, Math.max(0, taxPercent)),
    }));
  };

  const updateDiscount = (value) => {
    const discount = typeof value === "number" ? value : parseFloat(value) || 0;
    setInvoiceData((prev) => ({ ...prev, discount: Math.max(0, discount) }));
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
        idbSet("invoice_logo", dataUrl);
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
        idbSet("invoice_signature", dataUrl);
      };
      reader.readAsDataURL(file);
    } catch (error) {
      console.error("Error uploading signature:", error);
    }
  };

  const removeLogo = () => {
    setLogoImage(null);
    idbDelete("invoice_logo");
  };

  const removeSignature = () => {
    setSignatureImage(null);
    idbDelete("invoice_signature");
  };

  // Calculate totals
  const { subtotal, discountAmount, taxAmount, total } = computeTotals(
    invoiceData.items,
    invoiceData
  );

  const value = {
    invoiceData,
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
    <InvoiceContext.Provider value={value}>
      <DocumentsContext.Provider value={documentsApi}>
        {children}
      </DocumentsContext.Provider>
    </InvoiceContext.Provider>
  );
};

export default InvoiceProvider;
