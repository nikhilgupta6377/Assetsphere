namespace AssetSphere.API.Data.Entities;

public sealed class LicenseRenewalApprovalRequest
{
    public string Id { get; set; } = null!;

    public string LicenseId { get; set; } = null!;

    public DateOnly ExpiryDate { get; set; }

    public string Status { get; set; } = "Pending";

    public DateTime RequestedAt { get; set; }

    public string? DecisionByUserId { get; set; }

    public DateTime? DecidedAt { get; set; }

    public string? DecisionRemarks { get; set; }

    public DateTime? EmailSentAt { get; set; }

    public string? EmailSentTo { get; set; }

    public string? EmailError { get; set; }

    public SoftwareLicense License { get; set; } = null!;

    public User? DecisionByUser { get; set; }
}
