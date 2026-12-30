import { createIsomorphicFn } from "@tanstack/react-start";
import { documentNonce } from "./policy.server";

export const getDocumentNonce = createIsomorphicFn()
  .server(() => documentNonce.getStore())
  .client(() => undefined);
