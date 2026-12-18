import crypto from "node:crypto";

export function generateTicketNumber() {
  const year = new Date().getFullYear();

  const uniqueCode = crypto.randomUUID().slice(0, 8).toUpperCase();

  return `HD-${year}-${uniqueCode}`;
}
