export async function createActivityLog(
  tx,
  { ticketId, userId, action, details },
) {
  return tx.activityLog.create({
    data: {
      ticketId,
      userId,
      action,
      details,
    },
  });
}
