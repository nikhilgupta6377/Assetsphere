using System.Security.Claims;
using AssetSphere.API.Data;
using AssetSphere.API.Data.Entities;
using AssetSphere.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AssetSphere.API.Controllers;

[ApiController]
[Route("api/auth")]
public sealed class AuthController(
    ApplicationDbContext db,
    ITokenService tokens,
    IActivityService activity) : ControllerBase
{
    private static readonly object[] DemoAccounts =
    [
        new { email = "admin@dixon.demo", pass = "admin123", role = "Super Admin", plant = "Chennai Plant", desc = "System administration for Chennai Plant" },
        new { email = "it.admin@dixon.demo", pass = "itadmin123", role = "IT Administrator", plant = "Chennai Plant", desc = "Asset lifecycle management, registration, and configurations" },
        new { email = "approver@dixon.demo", pass = "approver123", role = "Approver", plant = "Chennai Plant", desc = "Physical verification and discrepancy reports for Chennai Plant" }
    ];

    [HttpGet("demo-users")]
    [AllowAnonymous]
    public async Task<IActionResult> GetDemoUsers(CancellationToken cancellationToken)
    {
        var users = await db.Users
            .Where(user => user.PlantId == PlantScope.PlantId ||
                (user.PlantId == null && (user.Role == "Super Admin" || user.Role == "Approver")))
            .OrderBy(user => user.Role == "Super Admin" ? 1 :
                user.Role == "IT Administrator" ? 2 :
                user.Role == "IT Manager" ? 3 :
                user.Role == "IT Engineer" ? 4 :
                user.Role == "Store Manager" ? 5 :
                user.Role == "Employee" ? 6 :
                user.Role == "Approver" ? 7 : 8)
            .Select(user => new
            {
                user.Id,
                user.Email,
                user.FullName,
                user.Role,
                user.PlantId,
                PlantName = user.Plant == null ? null : user.Plant.Name,
                user.DepartmentId
            })
            .ToListAsync(cancellationToken);

        return Ok(new Dictionary<string, object>
        {
            ["users"] = users,
            ["demoAccounts"] = DemoAccounts
        });
    }

    [HttpPost("login")]
    [AllowAnonymous]
    public async Task<IActionResult> Login([FromBody] LoginRequest request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.Email) || string.IsNullOrEmpty(request.Password))
        {
            return BadRequest(new { error = "Email and password are required" });
        }

        var user = await db.Users
            .Include(candidate => candidate.Plant)
            .FirstOrDefaultAsync(candidate => candidate.Email.ToLower() == request.Email.Trim().ToLower(), cancellationToken);
        if (user is null || !BCrypt.Net.BCrypt.Verify(request.Password, user.PasswordHash))
        {
            return Unauthorized(new { error = "Invalid email or password" });
        }

        if (user.PlantId != PlantScope.PlantId &&
            !(user.PlantId is null && (user.Role == "Super Admin" || user.Role == "Approver")))
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { error = "This account is not authorized for the Chennai-only system." });
        }

        await activity.LogAsync(
            user.Id,
            user.FullName,
            "USER_LOGIN",
            "User",
            user.Id,
            user.Email,
            remarks: $"User logged in with role: {user.Role} ({user.Plant?.Name ?? "Chennai Plant"})",
            cancellationToken: cancellationToken);

        return Ok(new
        {
            token = tokens.Create(user),
            user = SafeUser(user)
        });
    }

    [HttpGet("me")]
    [Authorize]
    public async Task<IActionResult> GetCurrentUser(CancellationToken cancellationToken)
    {
        var id = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrWhiteSpace(id))
        {
            return Unauthorized(new { error = "Authentication is required." });
        }

        var user = await db.Users
            .Where(candidate => candidate.Id == id &&
                (candidate.PlantId == PlantScope.PlantId ||
                 (candidate.PlantId == null && (candidate.Role == "Super Admin" || candidate.Role == "Approver"))))
            .Select(candidate => new
            {
                candidate.Id,
                candidate.Email,
                candidate.FullName,
                candidate.Role,
                candidate.PlantId,
                candidate.DepartmentId,
                PlantName = candidate.Plant == null ? null : candidate.Plant.Name,
                PlantCode = candidate.Plant == null ? null : candidate.Plant.Code
            })
            .FirstOrDefaultAsync(cancellationToken);
        return user is null ? NotFound(new { error = "User not found." }) : Ok(new { user });
    }

    private static object SafeUser(User user) => new
    {
        user.Id,
        user.Email,
        user.FullName,
        user.Role,
        user.PlantId,
        user.DepartmentId,
        PlantName = user.Plant?.Name,
        PlantCode = user.Plant?.Code
    };

    public sealed record LoginRequest(string Email, string Password);
}
