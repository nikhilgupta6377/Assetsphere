namespace AssetSphere.API.Services;

public sealed class MaintenanceTicketEmailService(IEmailSender emailSender)
{
    public Task<EmailSendResult> SendForApprovalAsync(
        string approverEmail,
        string ticketNumber,
        string assetNumber,
        string priority,
        string problemDescription,
        string approvalLink,
        CancellationToken cancellationToken) =>
        emailSender.SendAsync(
            approverEmail,
            $"Maintenance ticket awaiting approval: {ticketNumber}",
            $"A maintenance ticket is awaiting your approval.{Environment.NewLine}{Environment.NewLine}" +
            $"Ticket: {ticketNumber}{Environment.NewLine}" +
            $"Asset: {assetNumber}{Environment.NewLine}" +
            $"Priority: {priority}{Environment.NewLine}" +
            $"Problem: {problemDescription}{Environment.NewLine}{Environment.NewLine}" +
            $"Review and approve or reject this ticket within 3 days: {approvalLink}",
            cancellationToken);
}
