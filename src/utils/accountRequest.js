export const getAccountRequestConflictMessage = (accounts) => {
  const existingAccount = (accounts || []).find((account) => {
    const status = String(account?.status || "").trim().toLowerCase();
    return status !== "rejected" && status !== "deleted";
  });

  if (!existingAccount) return null;

  return String(existingAccount.status || "").toLowerCase().includes("pending")
    ? "Your account request is already pending admin approval."
    : "An account already exists for this email.";
};
