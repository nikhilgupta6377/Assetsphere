using System.Security.Cryptography;
using System.Text;

namespace AssetSphere.API.Services;

public sealed record IssuedMaintenanceApprovalLink(string TokenHash, DateTime ExpiresAt, string Url);

public sealed class MaintenanceApprovalLinkService(
    IConfiguration configuration,
    IWebHostEnvironment environment)
{
    private static readonly TimeSpan LinkLifetime = TimeSpan.FromDays(3);

    public IssuedMaintenanceApprovalLink Issue(string ticketId)
    {
        var baseUrl = configuration["MaintenanceApproval:PublicBaseUrl"];
        if (string.IsNullOrWhiteSpace(baseUrl) && environment.IsDevelopment())
        {
            baseUrl = configuration.GetSection("Cors:AllowedOrigins").Get<string[]>()?.FirstOrDefault();
        }

        if (!Uri.TryCreate(baseUrl, UriKind.Absolute, out var baseUri) ||
            baseUri.Scheme is not ("http" or "https") ||
            (!environment.IsDevelopment() && baseUri.Scheme != Uri.UriSchemeHttps))
        {
            throw new InvalidOperationException(
                "Configure MaintenanceApproval:PublicBaseUrl with the public HTTPS address of the application.");
        }

        var token = Convert.ToHexString(RandomNumberGenerator.GetBytes(32));
        var tokenHash = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(token)));
        var url = new Uri(baseUri, $"maintenance/approval/{Uri.EscapeDataString(ticketId)}?token={token}");
        return new IssuedMaintenanceApprovalLink(tokenHash, DateTime.UtcNow.Add(LinkLifetime), url.ToString());
    }

    public static string? Hash(string? token)
    {
        if (token is null || token.Length != 64 || !token.All(Uri.IsHexDigit))
            return null;

        return Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(token)));
    }
}
