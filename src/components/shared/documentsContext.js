import { createContext, useContext } from "react";

// Filled by the invoice/receipt providers with the document actions for the
// kind currently being edited, so shared chrome (the side nav) can list,
// open, duplicate and delete documents without knowing which editor it is in.
export const DocumentsContext = createContext(null);

export const useDocuments = () => useContext(DocumentsContext);
