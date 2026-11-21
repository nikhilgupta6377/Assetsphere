using System.Net.Mail;
using System.Net.Sockets;
using MailKit.Security;
using Microsoft.Extensions.Options;
using MimeKit;

namespace AssetSphere.API.Services;

public sealed class SmtpSettings
{
    public const string SectionName = "Smtp";

    public string Host { get; set; } = string.Empty;
    public int Port { get; set; } = 587;
    public string Username { get; set; } = string.Empty;
    public string Password { get; set; } = string.Empty;
    public string FromEmail { get; set; } = string.Empty;
    public string FromName { get; set; } = "AssetSphere";
    public bool UseSslOnConnect { get; set; }
}

public sealed record EmailSendResult(bool Succeeded, string? ErrorMessage);

public interface IEmailSender
{
    Task<EmailSendResult> SendAsync(
        string to,
        string subject,
        string body,
        CancellationToken cancellationToken);
}

public sealed class SmtpEmailSender(
    IOptions<SmtpSettings> options,
    ILogger<SmtpEmailSender> logger) : IEmailSender
{
    public async Task<EmailSendResult> SendAsync(
        string to,
        string subject,
        string body,
        CancellationToken cancellationToken)
    {
        var settings = options.Value;
        if (string.IsNullOrWhiteSpace(settings.Host) ||
            settings.Port is < 1 or > 65535 ||
            string.IsNullOrWhiteSpace(settings.Username) ||
            string.IsNullOrWhiteSpace(settings.Password) ||
            string.IsNullOrWhiteSpace(settings.FromEmail) ||
            !MailAddress.TryCreate(settings.FromEmail, out _) ||
            !MailAddress.TryCreate(to, out _))
        {
            return new EmailSendResult(false,
                "The notification could not be sent because SMTP settings or the recipient email are missing or invalid.");
        }

        var message = new MimeMessage();
        message.From.Add(new MailboxAddress(settings.FromName, settings.FromEmail));
        message.To.Add(MailboxAddress.Parse(to));
        message.Subject = subject;
        message.Body = new TextPart("plain") { Text = body };

        using var client = new MailKit.Net.Smtp.SmtpClient();
        try
        {
            var socketOptions = settings.UseSslOnConnect
                ? SecureSocketOptions.SslOnConnect
                : SecureSocketOptions.StartTls;
            await client.ConnectAsync(settings.Host, settings.Port, socketOptions, cancellationToken);
            await client.AuthenticateAsync(settings.Username, settings.Password, cancellationToken);
            await client.SendAsync(new MailKit.Net.Smtp.SmtpSendRequest(message), cancellationToken);
            await client.DisconnectAsync(true, cancellationToken);
            return new EmailSendResult(true, null);
        }
        catch (Exception exception) when (exception is MailKit.Net.Smtp.SmtpCommandException or
                                           MailKit.Net.Smtp.SmtpProtocolException or
                                           MailKit.Security.AuthenticationException or IOException or
                                           SocketException or System.Security.Authentication.AuthenticationException or
                                           TimeoutException)
        {
            logger.LogError(exception, "SMTP delivery failed.");
            return new EmailSendResult(false,
                "The notification could not be sent. Check SMTP configuration and server logs.");
        }
    }
}
