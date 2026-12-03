using System.Security.Cryptography;
using System.Text;
using AssetSphere.API.Data;
using AssetSphere.API.Data.Entities;
using Microsoft.EntityFrameworkCore;

namespace AssetSphere.API.Services;

public sealed class LicenseRenewalApprovalService(
    ApplicationDbContext db,
    IEmailSender emailSender,
    IConfiguration configuration,
    IWebHostEnvironment environment,
    ILogger<LicenseRenewalApprovalService> logger)
{
    private const int ApprovalWindowDays = 30;

    public async Task ProcessExpiringLicensesAsync(CancellationToken cancellationToken)
    {
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var dueThrough = today.AddDays(ApprovalWindowDays);
        var administrators = await db.Users.AsNoTracking()
            .Where(user => user.Role == "IT Supporter" &&
                user.IsActive &&
                user.Email != null &&
                user.PlantId == PlantScope.PlantId)
            .OrderBy(user => user.Email)
            .Select(user => new { user.Id, Email = user.Email! })
            .ToListAsync(cancellationToken);

        var now = DateTime.UtcNow;
        var pendingRequests = await db.LicenseRenewalApprovalRequests
            .Include(request => request.License)
            .Where(request => request.Status == "Pending" &&
                request.License.PlantId == PlantScope.PlantId)
            .ToListAsync(cancellationToken);
        foreach (var request in pendingRequests)
        {
            if (request.License.IsDeleted || request.License.ExpiryDate != request.ExpiryDate)
                request.Status = "Superseded";
        }

        var expiringLicenses = await db.SoftwareLicenses
            .Where(license => !license.IsDeleted &&
                license.PlantId == PlantScope.PlantId &&
                license.ExpiryDate >= today &&
                license.ExpiryDate <= dueThrough)
            .ToListAsync(cancellationToken);
        var licenseIds = expiringLicenses.Select(license => license.Id).ToArray();
        var existingRequests = await db.LicenseRenewalApprovalRequests
            .Where(request => licenseIds.Contains(request.LicenseId))
            .Select(request => new { request.LicenseId, request.ExpiryDate })
            .ToListAsync(cancellationToken);
        var existingKeys = existingRequests
            .Select(request => (request.LicenseId, request.ExpiryDate))
            .ToHashSet();

        foreach (var license in expiringLicenses)
        {
            var expiryDate = license.ExpiryDate!.Value;
            if (!existingKeys.Add((license.Id, expiryDate)))
                continue;

            var request = new LicenseRenewalApprovalRequest
            {
                Id = $"lra-{Guid.NewGuid():N}",
                LicenseId = license.Id,
                ExpiryDate = expiryDate,
                Status = "Pending",
                RequestedAt = now
            };
            db.LicenseRenewalApprovalRequests.Add(request);
            license.Status = "Renewal Pending";
            license.UpdatedAt = now;

            foreach (var administrator in administrators)
            {
                db.Notifications.Add(new Notification
                {
                    Id = CreateNotificationId(request.Id, administrator.Id),
                    UserId = administrator.Id,
                    Title = "License Renewal Approval Required",
                    Message = $"{license.SoftwareName} ({license.LicenseCode}) expires on {expiryDate:yyyy-MM-dd}. Review the renewal request.",
                    Type = "warning",
                    Link = "/licenses/renewals#plant-chennai",
                    IsRead = false,
                    CreatedAt = now
                });
            }
        }
        await db.SaveChangesAsync(cancellationToken);

        var unsentRequests = await db.LicenseRenewalApprovalRequests
            .Include(request => request.License)
            .Where(request => request.Status == "Pending" && request.EmailSentAt == null &&
                request.License.PlantId == PlantScope.PlantId)
            .OrderBy(request => request.RequestedAt)
            .ToListAsync(cancellationToken);
        foreach (var request in unsentRequests)
        {
            if (administrators.Count == 0)
            {
                request.EmailError = "No IT Support accounts are configured for Chennai Plant.";
                logger.LogError("No IT Support recipient found for renewal approval {ApprovalId}.", request.Id);
                await db.SaveChangesAsync(cancellationToken);
                continue;
            }

            var sentTo = new HashSet<string>(
                (request.EmailSentTo ?? string.Empty).Split(';', StringSplitOptions.RemoveEmptyEntries),
                StringComparer.OrdinalIgnoreCase);
            var failures = new List<string>();
            foreach (var administrator in administrators)
            {
                if (sentTo.Contains(administrator.Email))
                    continue;

                var result = await emailSender.SendAsync(
                    administrator.Email,
                    $"License renewal approval required: {request.License.LicenseCode}",
                    CreateEmailBody(request),
                    cancellationToken);
                if (result.Succeeded)
                {
                    sentTo.Add(administrator.Email);
                    request.EmailSentTo = string.Join(";", sentTo);
                    await db.SaveChangesAsync(cancellationToken);
                }
                else
                {
                    failures.Add($"{administrator.Email}: {result.ErrorMessage}");
                    logger.LogError(
                        "Failed to email license renewal approval {ApprovalId} to {Email}: {Error}",
                        request.Id,
                        administrator.Email,
                        result.ErrorMessage);
                }
            }

            request.EmailError = failures.Count == 0 ? null : Truncate(string.Join(Environment.NewLine, failures), 1000);
            if (failures.Count == 0 && administrators.All(item => sentTo.Contains(item.Email)))
                request.EmailSentAt = DateTime.UtcNow;
            await db.SaveChangesAsync(cancellationToken);
        }
    }

    private string CreateEmailBody(LicenseRenewalApprovalRequest request)
    {
        var portalUrl = GetRenewalPageUrl();
        return
            $"A software license renewal is awaiting IT Support approval.{Environment.NewLine}{Environment.NewLine}" +
            $"Software: {request.License.SoftwareName}{Environment.NewLine}" +
            $"License: {request.License.LicenseCode}{Environment.NewLine}" +
            $"Expires: {request.ExpiryDate:yyyy-MM-dd}{Environment.NewLine}{Environment.NewLine}" +
            $"Sign in to AssetSphere and review the request under Software Licenses > Expiry & Renewals." +
            (portalUrl is null ? string.Empty : $"{Environment.NewLine}{portalUrl}");
    }

    private string? GetRenewalPageUrl()
    {
        var baseUrl = configuration["MaintenanceApproval:PublicBaseUrl"];
        if (string.IsNullOrWhiteSpace(baseUrl) && environment.IsDevelopment())
            baseUrl = configuration.GetSection("Cors:AllowedOrigins").Get<string[]>()?.FirstOrDefault();

        if (!Uri.TryCreate(baseUrl, UriKind.Absolute, out var baseUri) ||
            baseUri.Scheme is not ("http" or "https") ||
            (!environment.IsDevelopment() && baseUri.Scheme != Uri.UriSchemeHttps))
            return null;

        return new Uri(baseUri, "licenses/renewals").ToString();
    }

    private static string CreateNotificationId(string approvalId, string userId)
    {
        var fingerprint = SHA256.HashData(Encoding.UTF8.GetBytes($"{approvalId}:{userId}"));
        return $"notif-lra-{Convert.ToHexString(fingerprint.AsSpan(0, 20)).ToLowerInvariant()}";
    }

    private static string Truncate(string value, int maxLength) =>
        value.Length <= maxLength ? value : value[..maxLength];
}
