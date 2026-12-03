using System;
using System.Collections.Generic;
using AssetSphere.API.Data.Entities;
using Microsoft.EntityFrameworkCore;

namespace AssetSphere.API.Data;

public partial class ApplicationDbContext : DbContext
{
    public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options)
        : base(options)
    {
    }

    public virtual DbSet<ActivityLog> ActivityLogs { get; set; }

    public virtual DbSet<Asset> Assets { get; set; }

    public virtual DbSet<AssetAssignment> AssetAssignments { get; set; }

    public virtual DbSet<AssetAuditItem> AssetAuditItems { get; set; }

    public virtual DbSet<AssetCategory> AssetCategories { get; set; }

    public virtual DbSet<AssetDashboardField> AssetDashboardFields { get; set; }

    public virtual DbSet<AssetDashboardSubfield> AssetDashboardSubfields { get; set; }

    public virtual DbSet<AssetDashboardSubfieldAssignment> AssetDashboardSubfieldAssignments { get; set; }

    public virtual DbSet<AssetDisposal> AssetDisposals { get; set; }

    public virtual DbSet<AssetModel> AssetModels { get; set; }

    public virtual DbSet<AssetRequest> AssetRequests { get; set; }

    public virtual DbSet<AssetRequestAllocation> AssetRequestAllocations { get; set; }

    public virtual DbSet<AssetSpecification> AssetSpecifications { get; set; }

    public virtual DbSet<TechnicalSpecificationField> TechnicalSpecificationFields { get; set; }

    public virtual DbSet<CategoryTechnicalSpecificationField> CategoryTechnicalSpecificationFields { get; set; }

    public virtual DbSet<AssetTransfer> AssetTransfers { get; set; }

    public virtual DbSet<AuditSession> AuditSessions { get; set; }

    public virtual DbSet<Department> Departments { get; set; }

    public virtual DbSet<Employee> Employees { get; set; }

    public virtual DbSet<LicenseAssignment> LicenseAssignments { get; set; }

    public virtual DbSet<LicenseRenewal> LicenseRenewals { get; set; }

    public virtual DbSet<LicenseRenewalApprovalRequest> LicenseRenewalApprovalRequests { get; set; }

    public virtual DbSet<LicenseRequest> LicenseRequests { get; set; }

    public virtual DbSet<Location> Locations { get; set; }

    public virtual DbSet<MaintenanceTicket> MaintenanceTickets { get; set; }

    public virtual DbSet<MaintenanceApprovalSetting> MaintenanceApprovalSettings { get; set; }

    public virtual DbSet<Notification> Notifications { get; set; }

    public virtual DbSet<Plant> Plants { get; set; }

    public virtual DbSet<PurchaseOrder> PurchaseOrders { get; set; }

    public virtual DbSet<PurchaseOrderItem> PurchaseOrderItems { get; set; }

    public virtual DbSet<SoftwareCategory> SoftwareCategories { get; set; }

    public virtual DbSet<SoftwareLicense> SoftwareLicenses { get; set; }

    public virtual DbSet<User> Users { get; set; }

    public virtual DbSet<UserAssetCategory> UserAssetCategories { get; set; }

    public virtual DbSet<Vendor> Vendors { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<ActivityLog>(entity =>
        {
            entity.ToTable("activity_logs");

            entity.HasIndex(e => e.Timestamp, "idx_activity_timestamp");

            entity.Property(e => e.Id)
                .HasMaxLength(50)
                .HasColumnName("id");
            entity.Property(e => e.Action)
                .HasMaxLength(100)
                .HasColumnName("action");
            entity.Property(e => e.EntityId)
                .HasMaxLength(100)
                .HasColumnName("entity_id");
            entity.Property(e => e.EntityReference)
                .HasMaxLength(200)
                .HasColumnName("entity_reference");
            entity.Property(e => e.EntityType)
                .HasMaxLength(50)
                .HasColumnName("entity_type");
            entity.Property(e => e.NewValues).HasColumnName("new_values");
            entity.Property(e => e.PreviousValues).HasColumnName("previous_values");
            entity.Property(e => e.Remarks)
                .HasMaxLength(1000)
                .HasColumnName("remarks");
            entity.Property(e => e.Timestamp)
                .HasPrecision(0)
                .HasDefaultValueSql("(sysdatetime())")
                .HasColumnName("timestamp");
            entity.Property(e => e.UserId)
                .HasMaxLength(50)
                .HasColumnName("user_id");
            entity.Property(e => e.UserName)
                .HasMaxLength(150)
                .HasColumnName("user_name");
        });

        modelBuilder.Entity<Asset>(entity =>
        {
            entity.ToTable("assets");

            entity.HasIndex(e => e.AssetNumber, "UQ_assets_number").IsUnique();

            entity.HasIndex(e => e.CategoryId, "idx_assets_category");

            entity.HasIndex(e => e.PlantId, "idx_assets_plant");

            entity.HasIndex(e => e.SerialNumber, "idx_assets_serial");

            entity.HasIndex(e => e.Status, "idx_assets_status");

            entity.Property(e => e.Id)
                .HasMaxLength(80)
                .HasColumnName("id");
            entity.Property(e => e.AmcDetails)
                .HasMaxLength(500)
                .HasColumnName("amc_details");
            entity.Property(e => e.AssetNumber)
                .HasMaxLength(50)
                .HasColumnName("asset_number");
            entity.Property(e => e.AssignedDate).HasColumnName("assigned_date");
            entity.Property(e => e.AssignedToEmployeeId)
                .HasMaxLength(50)
                .HasColumnName("assigned_to_employee_id");
            entity.Property(e => e.Barcode)
                .HasMaxLength(100)
                .HasColumnName("barcode");
            entity.Property(e => e.Brand)
                .HasMaxLength(100)
                .HasColumnName("brand");
            entity.Property(e => e.CategoryId)
                .HasMaxLength(50)
                .HasColumnName("category_id");
            entity.Property(e => e.Condition)
                .HasMaxLength(30)
                .HasDefaultValue("Good")
                .HasColumnName("condition");
            entity.Property(e => e.CreatedAt)
                .HasPrecision(0)
                .HasDefaultValueSql("(sysdatetime())")
                .HasColumnName("created_at");
            entity.Property(e => e.CurrentCustodian)
                .HasMaxLength(150)
                .HasColumnName("current_custodian");
            entity.Property(e => e.DepartmentId)
                .HasMaxLength(50)
                .HasColumnName("department_id");
            entity.Property(e => e.DashboardLocationId)
                .HasMaxLength(50)
                .HasColumnName("dashboard_location_id");
            entity.Property(e => e.Description)
                .HasMaxLength(1000)
                .HasColumnName("description");
            entity.Property(e => e.ImageUrl)
                .HasMaxLength(500)
                .HasColumnName("image_url");
            entity.Property(e => e.InvoiceNumber)
                .HasMaxLength(50)
                .HasColumnName("invoice_number");
            entity.Property(e => e.IsDeleted).HasColumnName("is_deleted");
            entity.Property(e => e.LocationId)
                .HasMaxLength(50)
                .HasColumnName("location_id");
            entity.Property(e => e.Model)
                .HasMaxLength(200)
                .HasColumnName("model");
            entity.Property(e => e.ModelId)
                .HasMaxLength(50)
                .HasColumnName("model_id");
            entity.Property(e => e.Name)
                .HasMaxLength(250)
                .HasColumnName("name");
            entity.Property(e => e.PlantId)
                .HasMaxLength(50)
                .HasColumnName("plant_id");
            entity.Property(e => e.PoNumber)
                .HasMaxLength(50)
                .HasColumnName("po_number");
            entity.Property(e => e.PurchaseCost)
                .HasDefaultValue(0m)
                .HasColumnType("decimal(18, 2)")
                .HasColumnName("purchase_cost");
            entity.Property(e => e.PurchaseDate).HasColumnName("purchase_date");
            entity.Property(e => e.QrCodeData)
                .HasMaxLength(300)
                .HasColumnName("qr_code_data");
            entity.Property(e => e.SerialNumber)
                .HasMaxLength(100)
                .HasColumnName("serial_number");
            entity.Property(e => e.Status)
                .HasMaxLength(30)
                .HasColumnName("status");
            entity.Property(e => e.UpdatedAt)
                .HasPrecision(0)
                .HasDefaultValueSql("(sysdatetime())")
                .HasColumnName("updated_at");
            entity.Property(e => e.VendorId)
                .HasMaxLength(50)
                .HasColumnName("vendor_id");
            entity.Property(e => e.WarrantyExpiry).HasColumnName("warranty_expiry");
            entity.Property(e => e.WarrantyStart).HasColumnName("warranty_start");

            entity.HasOne(d => d.Category).WithMany(p => p.Assets)
                .HasForeignKey(d => d.CategoryId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_assets_category");

            entity.HasOne(d => d.Location).WithMany(p => p.Assets)
                .HasForeignKey(d => d.LocationId)
                .HasConstraintName("FK_assets_location");

            entity.HasOne(d => d.DashboardLocation).WithMany(location => location.DashboardAssets)
                .HasForeignKey(d => d.DashboardLocationId)
                .OnDelete(DeleteBehavior.SetNull)
                .HasConstraintName("FK_assets_dashboard_location");

            entity.HasOne(d => d.Plant).WithMany(p => p.Assets)
                .HasForeignKey(d => d.PlantId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_assets_plant");

            entity.HasOne(d => d.Vendor).WithMany(p => p.Assets)
                .HasForeignKey(d => d.VendorId)
                .HasConstraintName("FK_assets_vendor");
        });

        modelBuilder.Entity<AssetDashboardField>(entity =>
        {
            entity.ToTable("asset_dashboard_fields");

            entity.HasIndex(field => new { field.CategoryId, field.DashboardStatus, field.Name },
                "UQ_asset_dashboard_fields_category_status_name").IsUnique();

            entity.Property(field => field.Id)
                .HasMaxLength(50)
                .HasColumnName("id");
            entity.Property(field => field.CategoryId)
                .HasMaxLength(50)
                .HasColumnName("category_id");
            entity.Property(field => field.DashboardStatus)
                .HasMaxLength(30)
                .HasColumnName("dashboard_status");
            entity.Property(field => field.Name)
                .HasMaxLength(200)
                .HasColumnName("name");
            entity.Property(field => field.CreatedAt)
                .HasPrecision(0)
                .HasDefaultValueSql("(sysdatetime())")
                .HasColumnName("created_at");

            entity.HasOne(field => field.Category)
                .WithMany(category => category.DashboardFields)
                .HasForeignKey(field => field.CategoryId)
                .OnDelete(DeleteBehavior.Cascade)
                .HasConstraintName("FK_asset_dashboard_fields_category");
        });

        modelBuilder.Entity<AssetDashboardSubfield>(entity =>
        {
            entity.ToTable("asset_dashboard_subfields");

            entity.HasIndex(subfield => new { subfield.FieldId, subfield.Name },
                "UQ_asset_dashboard_subfields_field_name").IsUnique();

            entity.Property(subfield => subfield.Id)
                .HasMaxLength(50)
                .HasColumnName("id");
            entity.Property(subfield => subfield.FieldId)
                .HasMaxLength(50)
                .HasColumnName("field_id");
            entity.Property(subfield => subfield.Name)
                .HasMaxLength(200)
                .HasColumnName("name");
            entity.Property(subfield => subfield.CreatedAt)
                .HasPrecision(0)
                .HasDefaultValueSql("(sysdatetime())")
                .HasColumnName("created_at");

            entity.HasOne(subfield => subfield.Field)
                .WithMany(field => field.Subfields)
                .HasForeignKey(subfield => subfield.FieldId)
                .OnDelete(DeleteBehavior.Cascade)
                .HasConstraintName("FK_asset_dashboard_subfields_field");
        });

        modelBuilder.Entity<AssetDashboardSubfieldAssignment>(entity =>
        {
            entity.ToTable("asset_dashboard_subfield_assignments");

            entity.HasKey(assignment => new { assignment.AssetId, assignment.SubfieldId });

            entity.HasIndex(assignment => assignment.SubfieldId,
                "IX_asset_dashboard_subfield_assignments_subfield_id");

            entity.Property(assignment => assignment.AssetId)
                .HasMaxLength(80)
                .HasColumnName("asset_id");
            entity.Property(assignment => assignment.SubfieldId)
                .HasMaxLength(50)
                .HasColumnName("subfield_id");

            entity.HasOne(assignment => assignment.Asset)
                .WithMany(asset => asset.DashboardSubfieldAssignments)
                .HasForeignKey(assignment => assignment.AssetId)
                .OnDelete(DeleteBehavior.Cascade)
                .HasConstraintName("FK_asset_dashboard_subfield_assignments_asset");
            entity.HasOne(assignment => assignment.Subfield)
                .WithMany(subfield => subfield.Assignments)
                .HasForeignKey(assignment => assignment.SubfieldId)
                .OnDelete(DeleteBehavior.Cascade)
                .HasConstraintName("FK_asset_dashboard_subfield_assignments_subfield");
        });

        modelBuilder.Entity<AssetAssignment>(entity =>
        {
            entity.ToTable("asset_assignments");

            entity.HasIndex(e => e.AssetId, "idx_assignments_asset");

            entity.HasIndex(e => e.EmployeeId, "idx_assignments_emp");

            entity.Property(e => e.Id)
                .HasMaxLength(50)
                .HasColumnName("id");
            entity.Property(e => e.ActualReturnDate).HasColumnName("actual_return_date");
            entity.Property(e => e.AssetId)
                .HasMaxLength(80)
                .HasColumnName("asset_id");
            entity.Property(e => e.AssignedByUserId)
                .HasMaxLength(50)
                .HasColumnName("assigned_by_user_id");
            entity.Property(e => e.AssignmentDate).HasColumnName("assignment_date");
            entity.Property(e => e.AssignmentType)
                .HasMaxLength(50)
                .HasColumnName("assignment_type");
            entity.Property(e => e.CreatedAt)
                .HasPrecision(0)
                .HasDefaultValueSql("(sysdatetime())")
                .HasColumnName("created_at");
            entity.Property(e => e.DepartmentId)
                .HasMaxLength(50)
                .HasColumnName("department_id");
            entity.Property(e => e.EmployeeId)
                .HasMaxLength(50)
                .HasColumnName("employee_id");
            entity.Property(e => e.ExpectedReturnDate).HasColumnName("expected_return_date");
            entity.Property(e => e.HandoverRemarks)
                .HasMaxLength(1000)
                .HasColumnName("handover_remarks");
            entity.Property(e => e.PlantId)
                .HasMaxLength(50)
                .HasColumnName("plant_id");
            entity.Property(e => e.ReceivedByUserId)
                .HasMaxLength(50)
                .HasColumnName("received_by_user_id");
            entity.Property(e => e.ReturnCondition)
                .HasMaxLength(30)
                .HasColumnName("return_condition");
            entity.Property(e => e.ReturnRemarks)
                .HasMaxLength(1000)
                .HasColumnName("return_remarks");
            entity.Property(e => e.Status)
                .HasMaxLength(30)
                .HasDefaultValue("Active")
                .HasColumnName("status");

            entity.HasOne(d => d.Asset).WithMany(p => p.AssetAssignments)
                .HasForeignKey(d => d.AssetId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_asset_assign_asset");

            entity.HasOne(d => d.Employee).WithMany(p => p.AssetAssignments)
                .HasForeignKey(d => d.EmployeeId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_asset_assign_employee");

            entity.HasOne(d => d.Plant).WithMany(p => p.AssetAssignments)
                .HasForeignKey(d => d.PlantId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_asset_assign_plant");
        });

        modelBuilder.Entity<AssetAuditItem>(entity =>
        {
            entity.ToTable("asset_audit_items");

            entity.Property(e => e.Id)
                .HasMaxLength(80)
                .HasColumnName("id");
            entity.Property(e => e.AssetId)
                .HasMaxLength(80)
                .HasColumnName("asset_id");
            entity.Property(e => e.AuditSessionId)
                .HasMaxLength(50)
                .HasColumnName("audit_session_id");
            entity.Property(e => e.Condition)
                .HasMaxLength(30)
                .HasColumnName("condition");
            entity.Property(e => e.DiscrepancyNotes)
                .HasMaxLength(1000)
                .HasColumnName("discrepancy_notes");
            entity.Property(e => e.ExpectedEmployeeId)
                .HasMaxLength(50)
                .HasColumnName("expected_employee_id");
            entity.Property(e => e.ExpectedLocationId)
                .HasMaxLength(50)
                .HasColumnName("expected_location_id");
            entity.Property(e => e.ScannedAt)
                .HasPrecision(0)
                .HasColumnName("scanned_at");
            entity.Property(e => e.ScannedEmployeeId)
                .HasMaxLength(50)
                .HasColumnName("scanned_employee_id");
            entity.Property(e => e.ScannedLocationId)
                .HasMaxLength(50)
                .HasColumnName("scanned_location_id");
            entity.Property(e => e.VerificationStatus)
                .HasMaxLength(30)
                .HasDefaultValue("Pending")
                .HasColumnName("verification_status");

            entity.HasOne(d => d.Asset).WithMany(p => p.AssetAuditItems)
                .HasForeignKey(d => d.AssetId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_audit_items_asset");

            entity.HasOne(d => d.AuditSession).WithMany(p => p.AssetAuditItems)
                .HasForeignKey(d => d.AuditSessionId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_audit_items_session");
        });

        modelBuilder.Entity<AssetCategory>(entity =>
        {
            entity.ToTable("asset_categories");

            entity.HasIndex(e => e.Code, "UQ_asset_categories_code").IsUnique();

            entity.HasIndex(e => e.Name, "UQ_asset_categories_name").IsUnique();

            entity.Property(e => e.Id)
                .HasMaxLength(50)
                .HasColumnName("id");
            entity.Property(e => e.Code)
                .HasMaxLength(30)
                .HasColumnName("code");
            entity.Property(e => e.Description)
                .HasMaxLength(500)
                .HasColumnName("description");
            entity.Property(e => e.Icon)
                .HasMaxLength(50)
                .HasColumnName("icon");
            entity.Property(e => e.Name)
                .HasMaxLength(150)
                .HasColumnName("name");
            entity.Property(e => e.Prefix)
                .HasMaxLength(20)
                .HasColumnName("prefix");
            entity.Property(e => e.Type)
                .HasMaxLength(50)
                .HasColumnName("type");
        });

        modelBuilder.Entity<AssetDisposal>(entity =>
        {
            entity.ToTable("asset_disposals");

            entity.HasIndex(e => e.AssetId, "UQ_asset_disposals_asset").IsUnique();

            entity.Property(e => e.Id)
                .HasMaxLength(50)
                .HasColumnName("id");
            entity.Property(e => e.ApprovedByUserId)
                .HasMaxLength(50)
                .HasColumnName("approved_by_user_id");
            entity.Property(e => e.AssetCondition)
                .HasMaxLength(30)
                .HasColumnName("asset_condition");
            entity.Property(e => e.AssetId)
                .HasMaxLength(80)
                .HasColumnName("asset_id");
            entity.Property(e => e.CreatedAt)
                .HasPrecision(0)
                .HasDefaultValueSql("(sysdatetime())")
                .HasColumnName("created_at");
            entity.Property(e => e.DataWipingConfirmed).HasColumnName("data_wiping_confirmed");
            entity.Property(e => e.DisposalMethod)
                .HasMaxLength(100)
                .HasColumnName("disposal_method");
            entity.Property(e => e.DisposalVendor)
                .HasMaxLength(200)
                .HasColumnName("disposal_vendor");
            entity.Property(e => e.Remarks)
                .HasMaxLength(1000)
                .HasColumnName("remarks");
            entity.Property(e => e.RetirementDate).HasColumnName("retirement_date");
            entity.Property(e => e.RetirementReason)
                .HasMaxLength(500)
                .HasColumnName("retirement_reason");
            entity.Property(e => e.ScrapValue)
                .HasDefaultValue(0m)
                .HasColumnType("decimal(18, 2)")
                .HasColumnName("scrap_value");

            entity.HasOne(d => d.Asset).WithOne(p => p.AssetDisposal)
                .HasForeignKey<AssetDisposal>(d => d.AssetId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_disposals_asset");
        });

        modelBuilder.Entity<AssetModel>(entity =>
        {
            entity.ToTable("asset_models");

            entity.Property(e => e.Id)
                .HasMaxLength(50)
                .HasColumnName("id");
            entity.Property(e => e.Brand)
                .HasMaxLength(100)
                .HasColumnName("brand");
            entity.Property(e => e.CategoryId)
                .HasMaxLength(50)
                .HasColumnName("category_id");
            entity.Property(e => e.DefaultSpecsJson).HasColumnName("default_specs_json");
            entity.Property(e => e.Manufacturer)
                .HasMaxLength(150)
                .HasColumnName("manufacturer");
            entity.Property(e => e.ModelName)
                .HasMaxLength(200)
                .HasColumnName("model_name");

            entity.HasOne(d => d.Category).WithMany(p => p.AssetModels)
                .HasForeignKey(d => d.CategoryId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_asset_models_category");
        });

        modelBuilder.Entity<AssetRequest>(entity =>
        {
            entity.ToTable("asset_requests");

            entity.HasIndex(e => e.RequestNumber, "UQ_asset_requests_number").IsUnique();

            entity.HasIndex(e => e.PlantId, "idx_requests_plant");

            entity.HasIndex(e => e.Status, "idx_requests_status");

            entity.Property(e => e.Id)
                .HasMaxLength(50)
                .HasColumnName("id");
            entity.Property(e => e.ApprovedAt)
                .HasPrecision(0)
                .HasColumnName("approved_at");
            entity.Property(e => e.ApprovedByUserId)
                .HasMaxLength(50)
                .HasColumnName("approved_by_user_id");
            entity.Property(e => e.CategoryId)
                .HasMaxLength(50)
                .HasColumnName("category_id");
            entity.Property(e => e.CreatedAt)
                .HasPrecision(0)
                .HasDefaultValueSql("(sysdatetime())")
                .HasColumnName("created_at");
            entity.Property(e => e.DepartmentId)
                .HasMaxLength(50)
                .HasColumnName("department_id");
            entity.Property(e => e.EmployeeId)
                .HasMaxLength(50)
                .HasColumnName("employee_id");
            entity.Property(e => e.PlantId)
                .HasMaxLength(50)
                .HasColumnName("plant_id");
            entity.Property(e => e.Priority)
                .HasMaxLength(20)
                .HasDefaultValue("Medium")
                .HasColumnName("priority");
            entity.Property(e => e.Purpose)
                .HasMaxLength(1000)
                .HasColumnName("purpose");
            entity.Property(e => e.Quantity)
                .HasDefaultValue(1)
                .HasColumnName("quantity");
            entity.Property(e => e.RejectionRemarks)
                .HasMaxLength(1000)
                .HasColumnName("rejection_remarks");
            entity.Property(e => e.Remarks)
                .HasMaxLength(1000)
                .HasColumnName("remarks");
            entity.Property(e => e.RequestNumber)
                .HasMaxLength(50)
                .HasColumnName("request_number");
            entity.Property(e => e.RequesterName)
                .HasMaxLength(150)
                .HasColumnName("requester_name");
            entity.Property(e => e.RequesterUserId)
                .HasMaxLength(50)
                .HasColumnName("requester_user_id");
            entity.Property(e => e.RequiredDate).HasColumnName("required_date");
            entity.Property(e => e.RequiredLocation)
                .HasMaxLength(300)
                .HasColumnName("required_location");
            entity.Property(e => e.Specifications)
                .HasMaxLength(1000)
                .HasColumnName("specifications");
            entity.Property(e => e.Status)
                .HasMaxLength(30)
                .HasDefaultValue("Requested")
                .HasColumnName("status");
            entity.Property(e => e.UpdatedAt)
                .HasPrecision(0)
                .HasDefaultValueSql("(sysdatetime())")
                .HasColumnName("updated_at");

            entity.HasOne(d => d.Category).WithMany(p => p.AssetRequests)
                .HasForeignKey(d => d.CategoryId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_asset_requests_category");

            entity.HasOne(d => d.Plant).WithMany(p => p.AssetRequests)
                .HasForeignKey(d => d.PlantId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_asset_requests_plant");
        });

        modelBuilder.Entity<AssetRequestAllocation>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PK_asset_request_alloc");

            entity.ToTable("asset_request_allocations");

            entity.Property(e => e.Id)
                .HasMaxLength(50)
                .HasColumnName("id");
            entity.Property(e => e.AllocatedAt)
                .HasPrecision(0)
                .HasColumnName("allocated_at");
            entity.Property(e => e.AllocatedByUserId)
                .HasMaxLength(50)
                .HasColumnName("allocated_by_user_id");
            entity.Property(e => e.AssetId)
                .HasMaxLength(80)
                .HasColumnName("asset_id");
            entity.Property(e => e.RequestId)
                .HasMaxLength(50)
                .HasColumnName("request_id");

            entity.HasOne(d => d.Asset).WithMany(p => p.AssetRequestAllocations)
                .HasForeignKey(d => d.AssetId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_asset_req_alloc_asset");

            entity.HasOne(d => d.Request).WithMany(p => p.AssetRequestAllocations)
                .HasForeignKey(d => d.RequestId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_asset_req_alloc_request");
        });

        modelBuilder.Entity<AssetSpecification>(entity =>
        {
            entity.ToTable("asset_specifications");

            entity.HasIndex(e => e.AssetId, "UQ_asset_specs_asset").IsUnique();

            entity.Property(e => e.Id)
                .HasMaxLength(100)
                .HasColumnName("id");
            entity.Property(e => e.AssetId)
                .HasMaxLength(80)
                .HasColumnName("asset_id");
            entity.Property(e => e.CustomSpecsJson).HasColumnName("custom_specs_json");
            entity.Property(e => e.Hostname)
                .HasMaxLength(100)
                .HasColumnName("hostname");
            entity.Property(e => e.IpAddress)
                .HasMaxLength(50)
                .HasColumnName("ip_address");
            entity.Property(e => e.MacAddress)
                .HasMaxLength(50)
                .HasColumnName("mac_address");
            entity.Property(e => e.Os)
                .HasMaxLength(150)
                .HasColumnName("os");
            entity.Property(e => e.PortCount).HasColumnName("port_count");
            entity.Property(e => e.Processor)
                .HasMaxLength(200)
                .HasColumnName("processor");
            entity.Property(e => e.Ram)
                .HasMaxLength(100)
                .HasColumnName("ram");
            entity.Property(e => e.Storage)
                .HasMaxLength(200)
                .HasColumnName("storage");

            entity.HasOne(d => d.Asset).WithOne(p => p.AssetSpecification)
                .HasForeignKey<AssetSpecification>(d => d.AssetId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_asset_specs_asset");
        });

        modelBuilder.Entity<TechnicalSpecificationField>(entity =>
        {
            entity.ToTable("technical_specification_fields");

            entity.HasIndex(field => field.FieldKey, "UQ_technical_specification_fields_key")
                .IsUnique();

            entity.Property(field => field.Id)
                .HasMaxLength(50)
                .HasColumnName("id");
            entity.Property(field => field.FieldKey)
                .HasMaxLength(100)
                .HasColumnName("field_key");
            entity.Property(field => field.Label)
                .HasMaxLength(200)
                .HasColumnName("label");
            entity.Property(field => field.FieldType)
                .HasMaxLength(20)
                .HasColumnName("field_type");
            entity.Property(field => field.OptionsJson)
                .HasColumnName("options_json");
            entity.Property(field => field.IsRequired)
                .HasColumnName("is_required");
            entity.Property(field => field.ValidationRulesJson)
                .HasColumnName("validation_rules_json");
            entity.Property(field => field.DisplayOrder)
                .HasColumnName("display_order");
            entity.Property(field => field.IsEnabled)
                .HasColumnName("is_enabled");
            entity.Property(field => field.IsDeleted)
                .HasColumnName("is_deleted");
            entity.Property(field => field.CreatedAt)
                .HasColumnType("datetime2")
                .HasColumnName("created_at");
            entity.Property(field => field.UpdatedAt)
                .HasColumnType("datetime2")
                .HasColumnName("updated_at");
        });

        modelBuilder.Entity<CategoryTechnicalSpecificationField>(entity =>
        {
            entity.ToTable("category_technical_specification_fields");

            entity.HasKey(field => new { field.CategoryId, field.FieldId })
                .HasName("PK_category_technical_specification_fields");

            entity.HasIndex(field => field.FieldId, "idx_category_technical_specification_fields_field");

            entity.Property(field => field.CategoryId)
                .HasMaxLength(50)
                .HasColumnName("category_id");
            entity.Property(field => field.FieldId)
                .HasMaxLength(50)
                .HasColumnName("field_id");
            entity.Property(field => field.Label)
                .HasMaxLength(200)
                .HasColumnName("label");
            entity.Property(field => field.FieldType)
                .HasMaxLength(20)
                .HasColumnName("field_type");
            entity.Property(field => field.OptionsJson)
                .HasColumnName("options_json");
            entity.Property(field => field.IsRequired)
                .HasColumnName("is_required");
            entity.Property(field => field.ValidationRulesJson)
                .HasColumnName("validation_rules_json");
            entity.Property(field => field.DisplayOrder)
                .HasColumnName("display_order");
            entity.Property(field => field.IsEnabled)
                .HasColumnName("is_enabled");
            entity.Property(field => field.IsDeleted)
                .HasColumnName("is_deleted");
            entity.Property(field => field.CreatedAt)
                .HasColumnType("datetime2")
                .HasColumnName("created_at");
            entity.Property(field => field.UpdatedAt)
                .HasColumnType("datetime2")
                .HasColumnName("updated_at");

            entity.HasOne(field => field.Category)
                .WithMany(category => category.TechnicalSpecificationFields)
                .HasForeignKey(field => field.CategoryId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_category_technical_spec_fields_category");
            entity.HasOne(field => field.Field)
                .WithMany(field => field.Categories)
                .HasForeignKey(field => field.FieldId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_category_technical_spec_fields_field");
        });

        modelBuilder.Entity<AssetTransfer>(entity =>
        {
            entity.ToTable("asset_transfers");

            entity.HasIndex(e => e.TransferNumber, "UQ_asset_transfers_number").IsUnique();

            entity.Property(e => e.Id)
                .HasMaxLength(50)
                .HasColumnName("id");
            entity.Property(e => e.ApprovedByUserId)
                .HasMaxLength(50)
                .HasColumnName("approved_by_user_id");
            entity.Property(e => e.AssetId)
                .HasMaxLength(80)
                .HasColumnName("asset_id");
            entity.Property(e => e.CompletionDate).HasColumnName("completion_date");
            entity.Property(e => e.CreatedAt)
                .HasPrecision(0)
                .HasDefaultValueSql("(sysdatetime())")
                .HasColumnName("created_at");
            entity.Property(e => e.DispatchDate).HasColumnName("dispatch_date");
            entity.Property(e => e.FromCustodianId)
                .HasMaxLength(150)
                .HasColumnName("from_custodian_id");
            entity.Property(e => e.FromLocationId)
                .HasMaxLength(50)
                .HasColumnName("from_location_id");
            entity.Property(e => e.FromPlantId)
                .HasMaxLength(50)
                .HasColumnName("from_plant_id");
            entity.Property(e => e.InitiatedByUserId)
                .HasMaxLength(50)
                .HasColumnName("initiated_by_user_id");
            entity.Property(e => e.Reason)
                .HasMaxLength(1000)
                .HasColumnName("reason");
            entity.Property(e => e.ReceivedByUserId)
                .HasMaxLength(50)
                .HasColumnName("received_by_user_id");
            entity.Property(e => e.Remarks)
                .HasMaxLength(1000)
                .HasColumnName("remarks");
            entity.Property(e => e.Status)
                .HasMaxLength(30)
                .HasDefaultValue("Initiated")
                .HasColumnName("status");
            entity.Property(e => e.ToCustodianId)
                .HasMaxLength(150)
                .HasColumnName("to_custodian_id");
            entity.Property(e => e.ToLocationId)
                .HasMaxLength(50)
                .HasColumnName("to_location_id");
            entity.Property(e => e.ToPlantId)
                .HasMaxLength(50)
                .HasColumnName("to_plant_id");
            entity.Property(e => e.TransferDate).HasColumnName("transfer_date");
            entity.Property(e => e.TransferNumber)
                .HasMaxLength(50)
                .HasColumnName("transfer_number");

            entity.HasOne(d => d.Asset).WithMany(p => p.AssetTransfers)
                .HasForeignKey(d => d.AssetId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_asset_transfers_asset");

            entity.HasOne(d => d.FromPlant).WithMany(p => p.AssetTransferFromPlants)
                .HasForeignKey(d => d.FromPlantId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_asset_transfers_from");

            entity.HasOne(d => d.ToPlant).WithMany(p => p.AssetTransferToPlants)
                .HasForeignKey(d => d.ToPlantId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_asset_transfers_to");
        });

        modelBuilder.Entity<AuditSession>(entity =>
        {
            entity.ToTable("audit_sessions");

            entity.HasIndex(e => e.AuditNumber, "UQ_audit_sessions_number").IsUnique();

            entity.Property(e => e.Id)
                .HasMaxLength(50)
                .HasColumnName("id");
            entity.Property(e => e.AuditNumber)
                .HasMaxLength(50)
                .HasColumnName("audit_number");
            entity.Property(e => e.AuditorUserId)
                .HasMaxLength(50)
                .HasColumnName("auditor_user_id");
            entity.Property(e => e.CompletionDate).HasColumnName("completion_date");
            entity.Property(e => e.CreatedAt)
                .HasPrecision(0)
                .HasDefaultValueSql("(sysdatetime())")
                .HasColumnName("created_at");
            entity.Property(e => e.DepartmentId)
                .HasMaxLength(50)
                .HasColumnName("department_id");
            entity.Property(e => e.Notes)
                .HasMaxLength(1000)
                .HasColumnName("notes");
            entity.Property(e => e.PlantId)
                .HasMaxLength(50)
                .HasColumnName("plant_id");
            entity.Property(e => e.ScopeCategoryId)
                .HasMaxLength(50)
                .HasColumnName("scope_category_id");
            entity.Property(e => e.StartDate).HasColumnName("start_date");
            entity.Property(e => e.Status)
                .HasMaxLength(30)
                .HasDefaultValue("Planned")
                .HasColumnName("status");
            entity.Property(e => e.Title)
                .HasMaxLength(250)
                .HasColumnName("title");

            entity.HasOne(d => d.Plant).WithMany(p => p.AuditSessions)
                .HasForeignKey(d => d.PlantId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_audit_sessions_plant");
        });

        modelBuilder.Entity<Department>(entity =>
        {
            entity.ToTable("departments");

            entity.Property(e => e.Id)
                .HasMaxLength(50)
                .HasColumnName("id");
            entity.Property(e => e.Code)
                .HasMaxLength(20)
                .HasColumnName("code");
            entity.Property(e => e.HeadName)
                .HasMaxLength(150)
                .HasColumnName("head_name");
            entity.Property(e => e.Name)
                .HasMaxLength(150)
                .HasColumnName("name");
            entity.Property(e => e.PlantId)
                .HasMaxLength(50)
                .HasColumnName("plant_id");

            entity.HasOne(d => d.Plant).WithMany(p => p.Departments)
                .HasForeignKey(d => d.PlantId)
                .HasConstraintName("FK_departments_plant");
        });

        modelBuilder.Entity<Employee>(entity =>
        {
            entity.ToTable("employees");

            entity.HasIndex(e => e.Email, "UQ_employees_email")
                .IsUnique()
                .HasFilter("[email] IS NOT NULL");

            entity.HasIndex(e => e.EmployeeId, "UQ_employees_empid").IsUnique();

            entity.Property(e => e.Id)
                .HasMaxLength(50)
                .HasColumnName("id");
            entity.Property(e => e.Department)
                .HasMaxLength(150)
                .HasColumnName("department");
            entity.Property(e => e.Designation)
                .HasMaxLength(150)
                .HasColumnName("designation");
            entity.Property(e => e.Email)
                .HasMaxLength(200)
                .HasColumnName("email");
            entity.Property(e => e.EmployeeId)
                .HasMaxLength(50)
                .HasColumnName("employee_id");
            entity.Property(e => e.FullName)
                .HasMaxLength(150)
                .HasColumnName("full_name");
            entity.Property(e => e.Phone)
                .HasMaxLength(50)
                .HasColumnName("phone");
            entity.Property(e => e.PlantId)
                .HasMaxLength(50)
                .HasColumnName("plant_id");
            entity.Property(e => e.Status)
                .HasMaxLength(30)
                .HasDefaultValue("Active")
                .HasColumnName("status");

            entity.HasOne(d => d.Plant).WithMany(p => p.Employees)
                .HasForeignKey(d => d.PlantId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_employees_plant");
        });

        modelBuilder.Entity<LicenseAssignment>(entity =>
        {
            entity.ToTable("license_assignments");

            entity.HasIndex(e => e.AssetId, "idx_lic_assignments_asset");

            entity.HasIndex(e => e.EmployeeId, "idx_lic_assignments_emp");

            entity.HasIndex(e => e.LicenseId, "idx_lic_assignments_lic");

            entity.Property(e => e.Id)
                .HasMaxLength(80)
                .HasColumnName("id");
            entity.Property(e => e.AssetId)
                .HasMaxLength(80)
                .HasColumnName("asset_id");
            entity.Property(e => e.AssignedByUserId)
                .HasMaxLength(50)
                .HasColumnName("assigned_by_user_id");
            entity.Property(e => e.AssignmentDate).HasColumnName("assignment_date");
            entity.Property(e => e.CreatedAt)
                .HasPrecision(0)
                .HasDefaultValueSql("(sysdatetime())")
                .HasColumnName("created_at");
            entity.Property(e => e.DepartmentId)
                .HasMaxLength(50)
                .HasColumnName("department_id");
            entity.Property(e => e.EmployeeId)
                .HasMaxLength(50)
                .HasColumnName("employee_id");
            entity.Property(e => e.ExpiryDate).HasColumnName("expiry_date");
            entity.Property(e => e.LicenseId)
                .HasMaxLength(80)
                .HasColumnName("license_id");
            entity.Property(e => e.PlantId)
                .HasMaxLength(50)
                .HasColumnName("plant_id");
            entity.Property(e => e.ReleaseRemarks)
                .HasMaxLength(1000)
                .HasColumnName("release_remarks");
            entity.Property(e => e.ReleasedAt)
                .HasPrecision(0)
                .HasColumnName("released_at");
            entity.Property(e => e.ReleasedByUserId)
                .HasMaxLength(50)
                .HasColumnName("released_by_user_id");
            entity.Property(e => e.Remarks)
                .HasMaxLength(1000)
                .HasColumnName("remarks");
            entity.Property(e => e.Status)
                .HasMaxLength(30)
                .HasDefaultValue("Active")
                .HasColumnName("status");

            entity.HasOne(d => d.Asset).WithMany(p => p.LicenseAssignments)
                .HasForeignKey(d => d.AssetId)
                .HasConstraintName("FK_la_asset");

            entity.HasOne(d => d.AssignedByUser).WithMany(p => p.LicenseAssignments)
                .HasForeignKey(d => d.AssignedByUserId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_la_assigned_by");

            entity.HasOne(d => d.Department).WithMany(p => p.LicenseAssignments)
                .HasForeignKey(d => d.DepartmentId)
                .HasConstraintName("FK_la_department");

            entity.HasOne(d => d.Employee).WithMany(p => p.LicenseAssignments)
                .HasForeignKey(d => d.EmployeeId)
                .HasConstraintName("FK_la_employee");

            entity.HasOne(d => d.License).WithMany(p => p.LicenseAssignments)
                .HasForeignKey(d => d.LicenseId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_la_license");

            entity.HasOne(d => d.Plant).WithMany(p => p.LicenseAssignments)
                .HasForeignKey(d => d.PlantId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_la_plant");
        });

        modelBuilder.Entity<LicenseRenewal>(entity =>
        {
            entity.ToTable("license_renewals");

            entity.Property(e => e.Id)
                .HasMaxLength(80)
                .HasColumnName("id");
            entity.Property(e => e.Cost)
                .HasColumnType("decimal(18, 2)")
                .HasColumnName("cost");
            entity.Property(e => e.CreatedAt)
                .HasPrecision(0)
                .HasDefaultValueSql("(sysdatetime())")
                .HasColumnName("created_at");
            entity.Property(e => e.InvoiceNumber)
                .HasMaxLength(50)
                .HasColumnName("invoice_number");
            entity.Property(e => e.LicenseId)
                .HasMaxLength(80)
                .HasColumnName("license_id");
            entity.Property(e => e.NewExpiryDate).HasColumnName("new_expiry_date");
            entity.Property(e => e.PoNumber)
                .HasMaxLength(50)
                .HasColumnName("po_number");
            entity.Property(e => e.PreviousExpiryDate).HasColumnName("previous_expiry_date");
            entity.Property(e => e.Remarks)
                .HasMaxLength(1000)
                .HasColumnName("remarks");
            entity.Property(e => e.RenewalDate).HasColumnName("renewal_date");
            entity.Property(e => e.RenewalStatus)
                .HasMaxLength(30)
                .HasDefaultValue("Completed")
                .HasColumnName("renewal_status");
            entity.Property(e => e.RenewedByUserId)
                .HasMaxLength(50)
                .HasColumnName("renewed_by_user_id");
            entity.Property(e => e.VendorId)
                .HasMaxLength(50)
                .HasColumnName("vendor_id");

            entity.HasOne(d => d.License).WithMany(p => p.LicenseRenewals)
                .HasForeignKey(d => d.LicenseId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_lr_license");

            entity.HasOne(d => d.RenewedByUser).WithMany(p => p.LicenseRenewals)
                .HasForeignKey(d => d.RenewedByUserId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_lr_renewed_by");

            entity.HasOne(d => d.Vendor).WithMany(p => p.LicenseRenewals)
                .HasForeignKey(d => d.VendorId)
                .HasConstraintName("FK_lr_vendor");
        });

        modelBuilder.Entity<LicenseRenewalApprovalRequest>(entity =>
        {
            entity.ToTable("license_renewal_approval_requests");

            entity.HasIndex(item => new { item.LicenseId, item.ExpiryDate }, "UQ_license_renewal_approval_expiry")
                .IsUnique();
            entity.HasIndex(item => item.Status, "idx_license_renewal_approval_status");

            entity.Property(item => item.Id)
                .HasMaxLength(80)
                .HasColumnName("id");
            entity.Property(item => item.DecidedAt)
                .HasPrecision(0)
                .HasColumnName("decided_at");
            entity.Property(item => item.DecisionByUserId)
                .HasMaxLength(50)
                .HasColumnName("decision_by_user_id");
            entity.Property(item => item.DecisionRemarks)
                .HasMaxLength(1000)
                .HasColumnName("decision_remarks");
            entity.Property(item => item.EmailError)
                .HasMaxLength(1000)
                .HasColumnName("email_error");
            entity.Property(item => item.EmailSentTo)
                .HasColumnType("nvarchar(max)")
                .HasColumnName("email_sent_to");
            entity.Property(item => item.EmailSentAt)
                .HasPrecision(0)
                .HasColumnName("email_sent_at");
            entity.Property(item => item.ExpiryDate)
                .HasColumnName("expiry_date");
            entity.Property(item => item.LicenseId)
                .HasMaxLength(80)
                .HasColumnName("license_id");
            entity.Property(item => item.RequestedAt)
                .HasPrecision(0)
                .HasColumnName("requested_at");
            entity.Property(item => item.Status)
                .HasMaxLength(20)
                .HasDefaultValue("Pending")
                .HasColumnName("status");

            entity.HasOne(item => item.License)
                .WithMany()
                .HasForeignKey(item => item.LicenseId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_license_renewal_approval_license");
            entity.HasOne(item => item.DecisionByUser)
                .WithMany()
                .HasForeignKey(item => item.DecisionByUserId)
                .HasConstraintName("FK_license_renewal_approval_decision_user");
        });

        modelBuilder.Entity<LicenseRequest>(entity =>
        {
            entity.ToTable("license_requests");

            entity.HasIndex(e => e.RequestNumber, "UQ_license_requests_number").IsUnique();

            entity.HasIndex(e => e.Status, "idx_lic_requests_status");

            entity.Property(e => e.Id)
                .HasMaxLength(80)
                .HasColumnName("id");
            entity.Property(e => e.AllocatedAssignmentId)
                .HasMaxLength(80)
                .HasColumnName("allocated_assignment_id");
            entity.Property(e => e.ApprovedAt)
                .HasPrecision(0)
                .HasColumnName("approved_at");
            entity.Property(e => e.ApprovedByUserId)
                .HasMaxLength(50)
                .HasColumnName("approved_by_user_id");
            entity.Property(e => e.AssetId)
                .HasMaxLength(80)
                .HasColumnName("asset_id");
            entity.Property(e => e.CategoryId)
                .HasMaxLength(50)
                .HasColumnName("category_id");
            entity.Property(e => e.CreatedAt)
                .HasPrecision(0)
                .HasDefaultValueSql("(sysdatetime())")
                .HasColumnName("created_at");
            entity.Property(e => e.DepartmentId)
                .HasMaxLength(50)
                .HasColumnName("department_id");
            entity.Property(e => e.EmployeeId)
                .HasMaxLength(50)
                .HasColumnName("employee_id");
            entity.Property(e => e.LicenseId)
                .HasMaxLength(80)
                .HasColumnName("license_id");
            entity.Property(e => e.PlantId)
                .HasMaxLength(50)
                .HasColumnName("plant_id");
            entity.Property(e => e.Priority)
                .HasMaxLength(20)
                .HasDefaultValue("Medium")
                .HasColumnName("priority");
            entity.Property(e => e.Purpose)
                .HasMaxLength(1000)
                .HasColumnName("purpose");
            entity.Property(e => e.RejectionRemarks)
                .HasMaxLength(1000)
                .HasColumnName("rejection_remarks");
            entity.Property(e => e.Remarks)
                .HasMaxLength(1000)
                .HasColumnName("remarks");
            entity.Property(e => e.RequestNumber)
                .HasMaxLength(50)
                .HasColumnName("request_number");
            entity.Property(e => e.RequesterUserId)
                .HasMaxLength(50)
                .HasColumnName("requester_user_id");
            entity.Property(e => e.SoftwareName)
                .HasMaxLength(250)
                .HasColumnName("software_name");
            entity.Property(e => e.Status)
                .HasMaxLength(30)
                .HasDefaultValue("Requested")
                .HasColumnName("status");
            entity.Property(e => e.UpdatedAt)
                .HasPrecision(0)
                .HasDefaultValueSql("(sysdatetime())")
                .HasColumnName("updated_at");

            entity.HasOne(d => d.AllocatedAssignment).WithMany(p => p.LicenseRequests)
                .HasForeignKey(d => d.AllocatedAssignmentId)
                .HasConstraintName("FK_lreq_allocation");

            entity.HasOne(d => d.ApprovedByUser).WithMany(p => p.LicenseRequestApprovedByUsers)
                .HasForeignKey(d => d.ApprovedByUserId)
                .HasConstraintName("FK_lreq_approver");

            entity.HasOne(d => d.Asset).WithMany(p => p.LicenseRequests)
                .HasForeignKey(d => d.AssetId)
                .HasConstraintName("FK_lreq_asset");

            entity.HasOne(d => d.Category).WithMany(p => p.LicenseRequests)
                .HasForeignKey(d => d.CategoryId)
                .HasConstraintName("FK_lreq_category");

            entity.HasOne(d => d.Department).WithMany(p => p.LicenseRequests)
                .HasForeignKey(d => d.DepartmentId)
                .HasConstraintName("FK_lreq_department");

            entity.HasOne(d => d.Employee).WithMany(p => p.LicenseRequests)
                .HasForeignKey(d => d.EmployeeId)
                .HasConstraintName("FK_lreq_employee");

            entity.HasOne(d => d.License).WithMany(p => p.LicenseRequests)
                .HasForeignKey(d => d.LicenseId)
                .HasConstraintName("FK_lreq_license");

            entity.HasOne(d => d.Plant).WithMany(p => p.LicenseRequests)
                .HasForeignKey(d => d.PlantId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_lreq_plant");

            entity.HasOne(d => d.RequesterUser).WithMany(p => p.LicenseRequestRequesterUsers)
                .HasForeignKey(d => d.RequesterUserId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_lreq_requester");
        });

        modelBuilder.Entity<Location>(entity =>
        {
            entity.ToTable("locations");

            entity.Property(e => e.Id)
                .HasMaxLength(50)
                .HasColumnName("id");
            entity.Property(e => e.Building)
                .HasMaxLength(150)
                .HasColumnName("building");
            entity.Property(e => e.Description)
                .HasMaxLength(500)
                .HasColumnName("description");
            entity.Property(e => e.Floor)
                .HasMaxLength(50)
                .HasColumnName("floor");
            entity.Property(e => e.IsStore).HasColumnName("is_store");
            entity.Property(e => e.PlantId)
                .HasMaxLength(50)
                .HasColumnName("plant_id");
            entity.Property(e => e.Rack)
                .HasMaxLength(100)
                .HasColumnName("rack");
            entity.Property(e => e.Room)
                .HasMaxLength(150)
                .HasColumnName("room");

            entity.HasOne(d => d.Plant).WithMany(p => p.Locations)
                .HasForeignKey(d => d.PlantId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_locations_plant");
        });

        modelBuilder.Entity<MaintenanceTicket>(entity =>
        {
            entity.ToTable("maintenance_tickets");

            entity.HasIndex(e => e.TicketNumber, "UQ_maintenance_ticket_number").IsUnique();

            entity.HasIndex(e => e.AssetId, "idx_maintenance_asset");
            entity.HasIndex(e => e.ApprovalStatus, "idx_maintenance_approval_status");

            entity.Property(e => e.Id)
                .HasMaxLength(50)
                .HasColumnName("id");
            entity.Property(e => e.AssetId)
                .HasMaxLength(80)
                .HasColumnName("asset_id");
            entity.Property(e => e.AssignedTechnicianName)
                .HasMaxLength(150)
                .HasColumnName("assigned_technician_name");
            entity.Property(e => e.CompletionDate).HasColumnName("completion_date");
            entity.Property(e => e.CreatedAt)
                .HasPrecision(0)
                .HasDefaultValueSql("(sysdatetime())")
                .HasColumnName("created_at");
            entity.Property(e => e.ApprovalStatus)
                .HasMaxLength(20)
                .HasDefaultValue("Approved")
                .HasColumnName("approval_status");
            entity.Property(e => e.ApprovalApproverUserId)
                .HasMaxLength(50)
                .HasColumnName("approval_approver_user_id");
            entity.Property(e => e.ApprovalApproverEmail)
                .HasMaxLength(254)
                .HasColumnName("approval_approver_email");
            entity.Property(e => e.ApprovalTokenHash)
                .HasMaxLength(64)
                .HasColumnName("approval_token_hash");
            entity.Property(e => e.ApprovalTokenExpiresAt)
                .HasPrecision(0)
                .HasColumnName("approval_token_expires_at");
            entity.Property(e => e.ApprovalComments)
                .HasMaxLength(2000)
                .HasColumnName("approval_comments");
            entity.Property(e => e.ApprovalDecisionByUserId)
                .HasMaxLength(50)
                .HasColumnName("approval_decision_by_user_id");
            entity.Property(e => e.ApprovalDecisionByEmail)
                .HasMaxLength(254)
                .HasColumnName("approval_decision_by_email");
            entity.Property(e => e.ApprovalDecidedAt)
                .HasPrecision(0)
                .HasColumnName("approval_decided_at");
            entity.Property(e => e.Priority)
                .HasMaxLength(20)
                .HasDefaultValue("Medium")
                .HasColumnName("priority");
            entity.Property(e => e.ProblemDescription)
                .HasMaxLength(2000)
                .HasColumnName("problem_description");
            entity.Property(e => e.RepairCost)
                .HasDefaultValue(0m)
                .HasColumnType("decimal(18, 2)")
                .HasColumnName("repair_cost");
            entity.Property(e => e.ReportedByUserId)
                .HasMaxLength(50)
                .HasColumnName("reported_by_user_id");
            entity.Property(e => e.ReportedDate).HasColumnName("reported_date");
            entity.Property(e => e.ResolutionNotes)
                .HasMaxLength(2000)
                .HasColumnName("resolution_notes");
            entity.Property(e => e.SpareParts)
                .HasMaxLength(500)
                .HasColumnName("spare_parts");
            entity.Property(e => e.StartDate).HasColumnName("start_date");
            entity.Property(e => e.Status)
                .HasMaxLength(30)
                .HasDefaultValue("Open")
                .HasColumnName("status");
            entity.Property(e => e.TicketNumber)
                .HasMaxLength(50)
                .HasColumnName("ticket_number");
            entity.Property(e => e.UpdatedAt)
                .HasPrecision(0)
                .HasDefaultValueSql("(sysdatetime())")
                .HasColumnName("updated_at");
            entity.Property(e => e.VendorId)
                .HasMaxLength(50)
                .HasColumnName("vendor_id");

            entity.HasOne(d => d.Asset).WithMany(p => p.MaintenanceTickets)
                .HasForeignKey(d => d.AssetId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_maint_asset");

            entity.HasOne(d => d.Vendor).WithMany(p => p.MaintenanceTickets)
                .HasForeignKey(d => d.VendorId)
                .HasConstraintName("FK_maint_vendor");
        });

        modelBuilder.Entity<MaintenanceApprovalSetting>(entity =>
        {
            entity.ToTable("maintenance_approval_settings");

            entity.HasKey(item => item.PlantId);

            entity.Property(item => item.PlantId)
                .HasMaxLength(50)
                .HasColumnName("plant_id");
            entity.Property(item => item.ApproverEmail)
                .HasMaxLength(254)
                .HasColumnName("approver_email");
            entity.Property(item => item.UpdatedByUserId)
                .HasMaxLength(50)
                .HasColumnName("updated_by_user_id");
            entity.Property(item => item.UpdatedAt)
                .HasPrecision(0)
                .HasColumnName("updated_at");
        });

        modelBuilder.Entity<Notification>(entity =>
        {
            entity.ToTable("notifications");

            entity.Property(e => e.Id)
                .HasMaxLength(50)
                .HasColumnName("id");
            entity.Property(e => e.CreatedAt)
                .HasPrecision(0)
                .HasDefaultValueSql("(sysdatetime())")
                .HasColumnName("created_at");
            entity.Property(e => e.IsRead).HasColumnName("is_read");
            entity.Property(e => e.Link)
                .HasMaxLength(300)
                .HasColumnName("link");
            entity.Property(e => e.Message)
                .HasMaxLength(1000)
                .HasColumnName("message");
            entity.Property(e => e.Title)
                .HasMaxLength(250)
                .HasColumnName("title");
            entity.Property(e => e.Type)
                .HasMaxLength(30)
                .HasDefaultValue("info")
                .HasColumnName("type");
            entity.Property(e => e.UserId)
                .HasMaxLength(50)
                .HasColumnName("user_id");
        });

        modelBuilder.Entity<Plant>(entity =>
        {
            entity.ToTable("plants");

            entity.HasIndex(e => e.Code, "UQ_plants_code").IsUnique();

            entity.Property(e => e.Id)
                .HasMaxLength(50)
                .HasColumnName("id");
            entity.Property(e => e.Address)
                .HasMaxLength(300)
                .HasColumnName("address");
            entity.Property(e => e.City)
                .HasMaxLength(100)
                .HasColumnName("city");
            entity.Property(e => e.Code)
                .HasMaxLength(20)
                .HasColumnName("code");
            entity.Property(e => e.ContactPerson)
                .HasMaxLength(150)
                .HasColumnName("contact_person");
            entity.Property(e => e.Name)
                .HasMaxLength(150)
                .HasColumnName("name");
            entity.Property(e => e.Phone)
                .HasMaxLength(50)
                .HasColumnName("phone");
            entity.Property(e => e.State)
                .HasMaxLength(100)
                .HasColumnName("state");
        });

        modelBuilder.Entity<PurchaseOrder>(entity =>
        {
            entity.ToTable("purchase_orders");

            entity.HasIndex(e => e.PoNumber, "UQ_purchase_orders_number").IsUnique();

            entity.Property(e => e.Id)
                .HasMaxLength(50)
                .HasColumnName("id");
            entity.Property(e => e.ActualDeliveryDate).HasColumnName("actual_delivery_date");
            entity.Property(e => e.CreatedAt)
                .HasPrecision(0)
                .HasDefaultValueSql("(sysdatetime())")
                .HasColumnName("created_at");
            entity.Property(e => e.CreatedByUserId)
                .HasMaxLength(50)
                .HasColumnName("created_by_user_id");
            entity.Property(e => e.ExpectedDeliveryDate).HasColumnName("expected_delivery_date");
            entity.Property(e => e.Notes)
                .HasMaxLength(1000)
                .HasColumnName("notes");
            entity.Property(e => e.OrderDate).HasColumnName("order_date");
            entity.Property(e => e.PlantId)
                .HasMaxLength(50)
                .HasColumnName("plant_id");
            entity.Property(e => e.PoNumber)
                .HasMaxLength(50)
                .HasColumnName("po_number");
            entity.Property(e => e.Status)
                .HasMaxLength(30)
                .HasDefaultValue("Draft")
                .HasColumnName("status");
            entity.Property(e => e.TotalAmount)
                .HasColumnType("decimal(18, 2)")
                .HasColumnName("total_amount");
            entity.Property(e => e.VendorId)
                .HasMaxLength(50)
                .HasColumnName("vendor_id");

            entity.HasOne(d => d.Plant).WithMany(p => p.PurchaseOrders)
                .HasForeignKey(d => d.PlantId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_po_plant");

            entity.HasOne(d => d.Vendor).WithMany(p => p.PurchaseOrders)
                .HasForeignKey(d => d.VendorId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_po_vendor");
        });

        modelBuilder.Entity<PurchaseOrderItem>(entity =>
        {
            entity.ToTable("purchase_order_items");

            entity.Property(e => e.Id)
                .HasMaxLength(80)
                .HasColumnName("id");
            entity.Property(e => e.CategoryId)
                .HasMaxLength(50)
                .HasColumnName("category_id");
            entity.Property(e => e.ModelName)
                .HasMaxLength(200)
                .HasColumnName("model_name");
            entity.Property(e => e.PoId)
                .HasMaxLength(50)
                .HasColumnName("po_id");
            entity.Property(e => e.Quantity).HasColumnName("quantity");
            entity.Property(e => e.ReceivedQuantity).HasColumnName("received_quantity");
            entity.Property(e => e.UnitPrice)
                .HasColumnType("decimal(18, 2)")
                .HasColumnName("unit_price");

            entity.HasOne(d => d.Category).WithMany(p => p.PurchaseOrderItems)
                .HasForeignKey(d => d.CategoryId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_poi_category");

            entity.HasOne(d => d.Po).WithMany(p => p.PurchaseOrderItems)
                .HasForeignKey(d => d.PoId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_poi_po");
        });

        modelBuilder.Entity<SoftwareCategory>(entity =>
        {
            entity.ToTable("software_categories");

            entity.HasIndex(e => e.Code, "UQ_software_categories_code").IsUnique();

            entity.HasIndex(e => e.Name, "UQ_software_categories_name").IsUnique();

            entity.Property(e => e.Id)
                .HasMaxLength(50)
                .HasColumnName("id");
            entity.Property(e => e.Code)
                .HasMaxLength(30)
                .HasColumnName("code");
            entity.Property(e => e.CreatedAt)
                .HasPrecision(0)
                .HasDefaultValueSql("(sysdatetime())")
                .HasColumnName("created_at");
            entity.Property(e => e.Description)
                .HasMaxLength(500)
                .HasColumnName("description");
            entity.Property(e => e.Icon)
                .HasMaxLength(50)
                .HasColumnName("icon");
            entity.Property(e => e.Name)
                .HasMaxLength(150)
                .HasColumnName("name");
        });

        modelBuilder.Entity<SoftwareLicense>(entity =>
        {
            entity.ToTable("software_licenses");

            entity.HasIndex(e => e.LicenseCode, "UQ_software_licenses_code").IsUnique();

            entity.HasIndex(e => e.CategoryId, "idx_licenses_category");

            entity.HasIndex(e => e.ExpiryDate, "idx_licenses_expiry");

            entity.HasIndex(e => e.PlantId, "idx_licenses_plant");

            entity.HasIndex(e => e.Status, "idx_licenses_status");

            entity.Property(e => e.Id)
                .HasMaxLength(80)
                .HasColumnName("id");
            entity.Property(e => e.ActivationDate).HasColumnName("activation_date");
            entity.Property(e => e.AssignedCount).HasColumnName("assigned_count");
            entity.Property(e => e.AvailableCount)
                .HasDefaultValue(1)
                .HasColumnName("available_count");
            entity.Property(e => e.CategoryId)
                .HasMaxLength(50)
                .HasColumnName("category_id");
            entity.Property(e => e.Cost)
                .HasColumnType("decimal(18, 2)")
                .HasColumnName("cost");
            entity.Property(e => e.CostCenter)
                .HasMaxLength(50)
                .HasColumnName("cost_center");
            entity.Property(e => e.CreatedAt)
                .HasPrecision(0)
                .HasDefaultValueSql("(sysdatetime())")
                .HasColumnName("created_at");
            entity.Property(e => e.DepartmentId)
                .HasMaxLength(50)
                .HasColumnName("department_id");
            entity.Property(e => e.Description)
                .HasMaxLength(1000)
                .HasColumnName("description");
            entity.Property(e => e.ExpiryDate).HasColumnName("expiry_date");
            entity.Property(e => e.InvoiceNumber)
                .HasMaxLength(50)
                .HasColumnName("invoice_number");
            entity.Property(e => e.IsDeleted).HasColumnName("is_deleted");
            entity.Property(e => e.LicenseCode)
                .HasMaxLength(50)
                .HasColumnName("license_code");
            entity.Property(e => e.LicenseKey)
                .HasMaxLength(500)
                .HasColumnName("license_key");
            entity.Property(e => e.LicenseModel)
                .HasMaxLength(50)
                .HasColumnName("license_model");
            entity.Property(e => e.LicenseType)
                .HasMaxLength(50)
                .HasColumnName("license_type");
            entity.Property(e => e.PlantId)
                .HasMaxLength(50)
                .HasColumnName("plant_id");
            entity.Property(e => e.PoNumber)
                .HasMaxLength(50)
                .HasColumnName("po_number");
            entity.Property(e => e.Publisher)
                .HasMaxLength(200)
                .HasColumnName("publisher");
            entity.Property(e => e.PurchaseDate).HasColumnName("purchase_date");
            entity.Property(e => e.RenewalDate).HasColumnName("renewal_date");
            entity.Property(e => e.ResponsibleAdminId)
                .HasMaxLength(50)
                .HasColumnName("responsible_admin_id");
            entity.Property(e => e.SoftwareName)
                .HasMaxLength(250)
                .HasColumnName("software_name");
            entity.Property(e => e.Status)
                .HasMaxLength(30)
                .HasDefaultValue("Active")
                .HasColumnName("status");
            entity.Property(e => e.TotalPurchased)
                .HasDefaultValue(1)
                .HasColumnName("total_purchased");
            entity.Property(e => e.UpdatedAt)
                .HasPrecision(0)
                .HasDefaultValueSql("(sysdatetime())")
                .HasColumnName("updated_at");
            entity.Property(e => e.VendorId)
                .HasMaxLength(50)
                .HasColumnName("vendor_id");
            entity.Property(e => e.VendorName)
                .HasMaxLength(200)
                .HasColumnName("vendor_name");
            entity.Property(e => e.Version)
                .HasMaxLength(100)
                .HasColumnName("version");

            entity.HasOne(d => d.Category).WithMany(p => p.SoftwareLicenses)
                .HasForeignKey(d => d.CategoryId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_sl_category");

            entity.HasOne(d => d.Department).WithMany(p => p.SoftwareLicenses)
                .HasForeignKey(d => d.DepartmentId)
                .HasConstraintName("FK_sl_department");

            entity.HasOne(d => d.Plant).WithMany(p => p.SoftwareLicenses)
                .HasForeignKey(d => d.PlantId)
                .HasConstraintName("FK_sl_plant");

            entity.HasOne(d => d.ResponsibleAdmin).WithMany(p => p.SoftwareLicenses)
                .HasForeignKey(d => d.ResponsibleAdminId)
                .HasConstraintName("FK_sl_admin");

            entity.HasOne(d => d.Vendor).WithMany(p => p.SoftwareLicenses)
                .HasForeignKey(d => d.VendorId)
                .HasConstraintName("FK_sl_vendor");
        });

        modelBuilder.Entity<User>(entity =>
        {
            entity.ToTable("users");

            entity.HasIndex(e => e.EmployeeId, "UQ_users_employee_id").IsUnique();
            entity.HasIndex(e => e.Email, "UQ_users_email")
                .IsUnique()
                .HasFilter("[email] IS NOT NULL");

            entity.Property(e => e.Id)
                .HasMaxLength(50)
                .HasColumnName("id");
            entity.Property(e => e.AvatarUrl)
                .HasMaxLength(500)
                .HasColumnName("avatar_url");
            entity.Property(e => e.CreatedAt)
                .HasPrecision(0)
                .HasDefaultValueSql("(sysdatetime())")
                .HasColumnName("created_at");
            entity.Property(e => e.DepartmentId)
                .HasMaxLength(50)
                .HasColumnName("department_id");
            entity.Property(e => e.EmployeeId)
                .IsRequired()
                .HasMaxLength(50)
                .HasColumnName("employee_id");
            entity.Property(e => e.Email)
                .IsRequired(false)
                .HasMaxLength(200)
                .HasColumnName("email");
            entity.Property(e => e.FullName)
                .HasMaxLength(150)
                .HasColumnName("full_name");
            entity.Property(e => e.IsActive)
                .HasDefaultValue(true)
                .HasColumnName("is_active");
            entity.Property(e => e.PasswordHash)
                .HasMaxLength(200)
                .HasColumnName("password_hash");
            entity.Property(e => e.PlantId)
                .HasMaxLength(50)
                .HasColumnName("plant_id");
            entity.Property(e => e.Role)
                .HasMaxLength(50)
                .HasColumnName("role");
            entity.Property(e => e.UpdatedAt)
                .HasPrecision(0)
                .HasDefaultValueSql("(sysdatetime())")
                .HasColumnName("updated_at");

            entity.HasOne(d => d.Department).WithMany(p => p.Users)
                .HasForeignKey(d => d.DepartmentId)
                .HasConstraintName("FK_users_department");

            entity.HasOne(d => d.Plant).WithMany(p => p.Users)
                .HasForeignKey(d => d.PlantId)
                .HasConstraintName("FK_users_plant");
        });

        modelBuilder.Entity<UserAssetCategory>(entity =>
        {
            entity.ToTable("user_asset_categories");

            entity.HasKey(item => new { item.UserId, item.CategoryId });

            entity.HasIndex(item => item.CategoryId, "IX_user_asset_categories_category_id");

            entity.Property(item => item.UserId)
                .HasMaxLength(50)
                .HasColumnName("user_id");
            entity.Property(item => item.CategoryId)
                .HasMaxLength(50)
                .HasColumnName("category_id");
            entity.Property(item => item.CreatedAt)
                .HasPrecision(0)
                .HasDefaultValueSql("(sysdatetime())")
                .HasColumnName("created_at");

            entity.HasOne(item => item.User)
                .WithMany(user => user.AssignedCategories)
                .HasForeignKey(item => item.UserId)
                .OnDelete(DeleteBehavior.Cascade)
                .HasConstraintName("FK_user_asset_categories_user");
            entity.HasOne(item => item.Category)
                .WithMany(category => category.AssignedUsers)
                .HasForeignKey(item => item.CategoryId)
                .OnDelete(DeleteBehavior.Cascade)
                .HasConstraintName("FK_user_asset_categories_category");
        });

        modelBuilder.Entity<Vendor>(entity =>
        {
            entity.ToTable("vendors");

            entity.HasIndex(e => e.Code, "UQ_vendors_code").IsUnique();

            entity.Property(e => e.Id)
                .HasMaxLength(50)
                .HasColumnName("id");
            entity.Property(e => e.Address)
                .HasMaxLength(300)
                .HasColumnName("address");
            entity.Property(e => e.CategoriesSupplied)
                .HasMaxLength(500)
                .HasColumnName("categories_supplied");
            entity.Property(e => e.Code)
                .HasMaxLength(30)
                .HasColumnName("code");
            entity.Property(e => e.ContactPerson)
                .HasMaxLength(150)
                .HasColumnName("contact_person");
            entity.Property(e => e.Email)
                .HasMaxLength(200)
                .HasColumnName("email");
            entity.Property(e => e.Name)
                .HasMaxLength(200)
                .HasColumnName("name");
            entity.Property(e => e.Phone)
                .HasMaxLength(50)
                .HasColumnName("phone");
            entity.Property(e => e.Rating)
                .HasDefaultValue(4.5m)
                .HasColumnType("decimal(3, 2)")
                .HasColumnName("rating");
            entity.Property(e => e.Status)
                .HasMaxLength(30)
                .HasDefaultValue("Active")
                .HasColumnName("status");
        });

        OnModelCreatingPartial(modelBuilder);
    }

    partial void OnModelCreatingPartial(ModelBuilder modelBuilder);
}
