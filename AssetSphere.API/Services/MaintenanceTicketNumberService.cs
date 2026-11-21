using AssetSphere.API.Data;
using Microsoft.EntityFrameworkCore;

namespace AssetSphere.API.Services;

public sealed class MaintenanceTicketNumberService(ApplicationDbContext db)
{
    public async Task<string> NextAsync(int year, CancellationToken cancellationToken)
    {
        var prefix = $"TKT-{year}-";
        var existingNumbers = await db.MaintenanceTickets
            .Where(ticket => ticket.TicketNumber.StartsWith(prefix))
            .Select(ticket => ticket.TicketNumber)
            .ToListAsync(cancellationToken);

        var next = existingNumbers
            .Select(number => int.TryParse(number[prefix.Length..], out var value) ? value : 0)
            .DefaultIfEmpty(1000)
            .Max() + 1;
        string candidate;
        do
        {
            candidate = $"{prefix}{next++:D5}";
        } while (existingNumbers.Contains(candidate, StringComparer.OrdinalIgnoreCase));

        return candidate;
    }
}
