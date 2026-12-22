import React, { useState, useCallback } from "react";
import { useInvoiceDoc } from "./useInvoiceDoc.js";
import BrandingEditor from "./BrandingEditor.jsx";
import PayDetailsEditor from "./PayDetailsEditor.jsx";
import ClosingNoteEditor from "./ClosingNoteEditor.jsx";
import ExtrasEditor from "./ExtrasEditor.jsx";
import BasicsEditor from "./BasicsEditor.jsx";
import BilledByEditor from "./BilledByEditor.jsx";
import BillToEditor from "./BillToEditor.jsx";
import LineItemsEditor from "./LineItemsEditor.jsx";
import {
  ArrowDownToLine,
  Loader,
  CheckCircle,
  XCircle,
} from "lucide-react";
import { downloadInvoicePDF } from "../utils/pdfExport.jsx";
import {
  renderCurrencyOption,
  renderSelectedCurrency,
} from "../../shared/currencyMeta.jsx";
import { isDueDateValid, isValidDateValue } from "../../shared/calendarHelpers.js";

const InvoiceForm = () => {
  const {
    invoiceData,
    logoImage,
    signatureImage,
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
  } = useInvoiceDoc();

  const [openSections, setOpenSections] = useState({
    basic: true,
    company: false,
    client: false,
    images: false,
    items: false,
    payment: false,
    terms: false,
    thanks: false,
  });

  const [downloadState, setDownloadState] = useState({
    isLoading: false,
    success: false,
    error: null,
  });

  const inputClass =
    "w-full text-xs px-3 py-2 border border-neutral-300 rounded-sm bg-white transition-colors focus:outline-none focus:border-neutral-900 focus:ring-1 focus:ring-neutral-900/10";
  const labelClass = "block text-xs font-medium text-neutral-700 mb-1";
  const buttonClass =
    "flex justify-center items-center gap-2 px-4 py-2 bg-neutral-900 text-white rounded hover:bg-neutral-950 cursor-pointer w-full";
  const [editingStates, setEditingStates] = useState({});

  const toggleSection = (section) => {
    setOpenSections((prev) => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  const toggleEdit = (section) => {
    setEditingStates((prev) => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  const handleFileUpload = (type, file) => {
    if (type === "logo") {
      uploadLogo(file);
    } else {
      uploadSignature(file);
    }
  };

  // Validation function
  const validateInvoiceData = useCallback(() => {
    const errors = [];

    if (!invoiceData.invoiceNumber?.trim()) {
      errors.push("Invoice number is required");
    }

    if (!invoiceData.billedBy?.name?.trim()) {
      errors.push("Company name is required");
    }

    if (!invoiceData.billedTo?.name?.trim()) {
      errors.push("Client name is required");
    }

    if (!isValidDateValue(invoiceData.issueDate)) {
      errors.push("Issue date is required");
    }

    if (!isValidDateValue(invoiceData.dueDate)) {
      errors.push("Due date is required");
    } else if (!isDueDateValid(invoiceData.issueDate, invoiceData.dueDate)) {
      errors.push("Due date must be on or after issue date");
    }

    if (!invoiceData.items || invoiceData.items.length === 0) {
      errors.push("At least one item is required");
    } else {
      invoiceData.items.forEach((item, index) => {
        if (!item.name?.trim()) {
          errors.push(`Item ${index + 1} name is required`);
        }
        if (!item.price || item.price <= 0) {
          errors.push(`Item ${index + 1} must have a valid price`);
        }
        if (!item.qty || item.qty <= 0) {
          errors.push(`Item ${index + 1} must have a valid quantity`);
        }
      });
    }

    return errors;
  }, [invoiceData]);

  const renderCurrencyOptionItem = (country) => renderCurrencyOption(country);

  const renderSelectedCurrencyItem = (currencyCode) =>
    renderSelectedCurrency(currencyCode, currency.countries);

  const renderThemeOption = (theme) => (
    <div className="flex items-center gap-2.5">
      <span className={`h-3.5 w-3.5 shrink-0 rounded-full border ${theme.swatch}`} />
      <span>{theme.name}</span>
    </div>
  );

  const renderSelectedTheme = (themeValue) => {
    const theme = themes.find((t) => t.value === themeValue);
    return theme ? renderThemeOption(theme) : themeValue;
  };

  const handleDownloadPDF = async () => {
    const errors = validateInvoiceData();
    if (errors.length > 0) {
      setDownloadState({ isLoading: false, success: false, error: errors.join("\n") });
      return;
    }

    setDownloadState({ isLoading: true, success: false, error: null });
    try {
      await downloadInvoicePDF(
        invoiceData,
        "invoice",
        logoImage,
        signatureImage
      );
      setDownloadState({ isLoading: false, success: true, error: null });
      setTimeout(
        () => setDownloadState({ isLoading: false, success: false, error: null }),
        2000
      );
    } catch (error) {
      console.error("Failed to generate PDF:", error);
      setDownloadState({
        isLoading: false,
        success: false,
        error: error.message || "Failed to generate PDF",
      });
    }
  };
  return (
    <div className="w-full px-4 py-6 bg-white overflow-y-auto">
      <div className="flex justify-end w-full items-center px-4 pb-4 border-b border-dashed border-neutral-100">
        <div className="flex flex-col items-end gap-2">
          <button
            onClick={handleDownloadPDF}
            disabled={downloadState.isLoading}
            className={`bg-gradient-to-br from-blue-600 to-blue-700 pl-1.5 pr-2 py-1.5 rounded-sm relative flex justify-center items-center overflow-hidden text-white gap-2 cursor-pointer transition-all duration-200 min-w-[140px] ${
              downloadState.isLoading
                ? "opacity-75 cursor-not-allowed"
                : downloadState.success
                ? "from-green-400 to-green-500"
                : downloadState.error
                ? "from-red-400 to-red-500"
                : "hover:from-blue-500 hover:to-blue-600"
            }`}
          >
            <div className="absolute inset-0 bg-gradient-to-br from-white/20 to-transparent"></div>
            {downloadState.isLoading ? (
              <Loader size={14} className="animate-spin" />
            ) : downloadState.success ? (
              <CheckCircle size={14} />
            ) : downloadState.error ? (
              <XCircle size={14} />
            ) : (
              <ArrowDownToLine size={14} />
            )}
            <span className="text-sm font-mono relative z-10">
              {downloadState.isLoading
                ? "Generating..."
                : downloadState.success
                ? "Downloaded!"
                : downloadState.error
                ? "Error"
                : "Download PDF"}
            </span>
          </button>

          {/* Error Message */}
          {downloadState.error && (
            <div className="bg-red-50 border border-red-200 rounded-md p-3 max-w-xs">
              <p className="text-xs text-red-700 whitespace-pre-line">
                {downloadState.error}
              </p>
            </div>
          )}

          {/* Success Message */}
          {downloadState.success && (
            <div className="bg-green-50 border border-green-200 rounded-md p-3 max-w-xs">
              <p className="text-xs text-green-700">
                PDF downloaded successfully! File size optimized for sharing.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Invoice Information - Always Open */}
      <BasicsEditor
        openSections={openSections}
        toggleEdit={toggleEdit}
        toggleSection={toggleSection}
        labelClass={labelClass}
        inputClass={inputClass}
        invoiceData={invoiceData}
        updateBasicInfo={updateBasicInfo}
        currency={currency}
        updateCurrency={updateCurrency}
        themes={themes}
        buttonClass={buttonClass}
        renderCurrencyOption={renderCurrencyOptionItem}
        renderSelectedCurrency={renderSelectedCurrencyItem}
        renderThemeOption={renderThemeOption}
        renderSelectedTheme={renderSelectedTheme}
        updateTheme={updateTheme}
        addCustomField={addCustomField}
        updateCustomField={updateCustomField}
        removeCustomField={removeCustomField}
      />

      {/* Company Details */}
      <BilledByEditor
        openSections={openSections}
        toggleEdit={toggleEdit}
        toggleSection={toggleSection}
        labelClass={labelClass}
        inputClass={inputClass}
        invoiceData={invoiceData}
        buttonClass={buttonClass}
        updateBilledBy={updateBilledBy}
        addCustomField={addCustomField}
        updateCustomField={updateCustomField}
        removeCustomField={removeCustomField}
      />

      {/* Client Details */}
      <BillToEditor
        openSections={openSections}
        toggleEdit={toggleEdit}
        toggleSection={toggleSection}
        labelClass={labelClass}
        inputClass={inputClass}
        invoiceData={invoiceData}
        buttonClass={buttonClass}
        updateBilledTo={updateBilledTo}
        addCustomField={addCustomField}
        updateCustomField={updateCustomField}
        removeCustomField={removeCustomField}
      />

      {/* Images Section */}
      <BrandingEditor
        openSections={openSections}
        toggleSection={toggleSection}
        logoImage={logoImage}
        removeLogo={removeLogo}
        handleFileUpload={handleFileUpload}
        signatureImage={signatureImage}
        removeSignature={removeSignature}
        inputClass={inputClass}
        updateSignatureText={updateSignatureText}
        labelClass={labelClass}
        invoiceData={invoiceData}
      />

      {/* Invoice Items */}
      <LineItemsEditor
        invoiceData={invoiceData}
        openSections={openSections}
        toggleEdit={toggleEdit}
        toggleSection={toggleSection}
        removeItem={removeItem}
        editingStates={editingStates}
        updateTaxPercent={updateTaxPercent}
        updateDiscount={updateDiscount}
        buttonClass={buttonClass}
        updateItem={updateItem}
        addItem={addItem}
      />

      {/* Payment Information */}
      <PayDetailsEditor
        openSections={openSections}
        toggleSection={toggleSection}
        toggleEdit={toggleEdit}
        invoiceData={invoiceData}
        labelClass={labelClass}
        updatePayment={updatePayment}
        inputClass={inputClass}
        removePaymentField={removePaymentField}
        addPaymentField={addPaymentField}
        buttonClass={buttonClass}
      />

      {/* Terms Section */}
      <ExtrasEditor
        openSections={openSections}
        toggleSection={toggleSection}
        toggleEdit={toggleEdit}
        labelClass={labelClass}
        invoiceData={invoiceData}
        inputClass={inputClass}
        updateTermsSection={updateTermsSection}
      />

      {/* Thank You Section */}
      <ClosingNoteEditor
        openSections={openSections}
        toggleSection={toggleSection}
        toggleEdit={toggleEdit}
        invoiceData={invoiceData}
        labelClass={labelClass}
        updateThankyouSection={updateThankyouSection}
        inputClass={inputClass}
      />
    </div>
  );
};

export default InvoiceForm;
