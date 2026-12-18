import crypto from "crypto";

const generateTicketId = () => {
  const year = new Date().getFullYear();
  const randomPart = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `TKT-${year}-${randomPart}`;
};

export default generateTicketId;
