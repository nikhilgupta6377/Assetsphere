using System;
using System.Collections.Generic;

namespace AssetSphere.API.Data.Entities;

public partial class SoftwareLicense
{
    public string Id { get; set; } = null!;

    public string LicenseCode { get; set; } = null!;

    public string SoftwareName { get; set; } = null!;

    public string CategoryId { get; set; } = null!;

    public string Publisher { get; set; } = null!;

    public string Version { get; set; } = null!;

    public string LicenseType { get; set; } = null!;

    public string LicenseModel { get; set; } = null!;

    public string LicenseKey { get; set; } = null!;

    public string? Description { get; set; }

    public int TotalPurchased { get; set; }

    public int AssignedCount { get; set; }

    public int AvailableCount { get; set; }

    public DateOnly PurchaseDate { get; set; }

    public DateOnly? ActivationDate { get; set; }

    public DateOnly? ExpiryDate { get; set; }

    public DateOnly? RenewalDate { get; set; }

    public decimal Cost { get; set; }

    public string? VendorId { get; set; }

    public string? VendorName { get; set; }

    public string? InvoiceNumber { get; set; }

    public string? PoNumber { get; set; }

    public string? PlantId { get; set; }

    public string? DepartmentId { get; set; }

    public string? CostCenter { get; set; }

    public string? ResponsibleAdminId { get; set; }

    public string Status { get; set; } = null!;

    public bool IsDeleted { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime UpdatedAt { get; set; }

    public virtual SoftwareCategory Category { get; set; } = null!;

    public virtual Department? Department { get; set; }

    public virtual ICollection<LicenseAssignment> LicenseAssignments { get; set; } = new List<LicenseAssignment>();

    public virtual ICollection<LicenseRenewal> LicenseRenewals { get; set; } = new List<LicenseRenewal>();

    public virtual ICollection<LicenseRequest> LicenseRequests { get; set; } = new List<LicenseRequest>();

    public virtual Plant? Plant { get; set; }

    public virtual User? ResponsibleAdmin { get; set; }

    public virtual Vendor? Vendor { get; set; }
}
