import * as React from "react";
import { CallContext } from "@/providers/CallProvider";

export function useCall() {
  const value = React.useContext(CallContext);
  if (!value) {
    throw new Error("useCall must be used inside a CallProvider");
  }
  return value;
}
