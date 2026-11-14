using System;
using System.Collections.Generic;

namespace AssetSphere.API.Data.Entities;

public partial class LicenseRenewal
{
    public string Id { get; set; } = null!;

    public string LicenseId { get; set; } = null!;

    public DateOnly? PreviousExpiryDate { get; set; }

    public DateOnly NewExpiryDate { get; set; }

    public DateOnly RenewalDate { get; set; }

    public decimal Cost { get; set; }

    public string? VendorId { get; set; }

    public string? PoNumber { get; set; }

    public string? InvoiceNumber { get; set; }

    public string RenewalStatus { get; set; } = null!;

    public string RenewedByUserId { get; set; } = null!;

    public string? Remarks { get; set; }

    public DateTime CreatedAt { get; set; }

    public virtual SoftwareLicense License { get; set; } = null!;

    public virtual User RenewedByUser { get; set; } = null!;

    public virtual Vendor? Vendor { get; set; }
}
