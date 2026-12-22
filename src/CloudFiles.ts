import { createContext, useContext } from "react";

/** The server reports the private file store, independently of the public storefront bucket. */
export const CloudFiles = createContext(false);
export const useCloudFiles = () => useContext(CloudFiles);
