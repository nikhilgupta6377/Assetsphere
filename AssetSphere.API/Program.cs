using System.Security.Claims;
using System.Text;
using AssetSphere.API.Data;
using AssetSphere.API.Middleware;
using AssetSphere.API.Repositories;
using AssetSphere.API.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

var builder = WebApplication.CreateBuilder(args);

var connectionString = builder.Configuration.GetConnectionString("DefaultConnection")
    ?? throw new InvalidOperationException("ConnectionStrings:DefaultConnection is required.");
var jwtKey = builder.Configuration["Jwt:Key"];
if (string.IsNullOrWhiteSpace(jwtKey) || Encoding.UTF8.GetByteCount(jwtKey) < 32)
{
    throw new InvalidOperationException("Configure Jwt:Key with a secret of at least 32 bytes using user-secrets or an environment variable.");
}

builder.Services.AddDbContext<ApplicationDbContext>(options =>
    options.UseSqlServer(connectionString, sql => sql.EnableRetryOnFailure()));
builder.Services.AddMemoryCache();
builder.Services.AddScoped(typeof(IRepository<>), typeof(EfRepository<>));
builder.Services.AddScoped<IAssetSphereService, AssetSphereService>();
builder.Services.AddScoped<IActivityService, ActivityService>();
builder.Services.AddScoped<MaintenanceTicketNumberService>();
builder.Services.AddSingleton<MaintenanceApprovalLinkService>();
builder.Services.AddScoped<NotificationAlertService>();
builder.Services.Configure<SmtpSettings>(builder.Configuration.GetSection(SmtpSettings.SectionName));
builder.Services.AddScoped<IEmailSender, SmtpEmailSender>();
builder.Services.AddScoped<LicenseRenewalApprovalService>();
builder.Services.AddHostedService<LicenseRenewalApprovalWorker>();
builder.Services.AddScoped<MaintenanceTicketEmailService>();
builder.Services.AddScoped<ITechnicalSpecificationService, TechnicalSpecificationService>();
builder.Services.AddScoped<ITokenService, TokenService>();

builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = builder.Configuration["Jwt:Issuer"] ?? "AssetSphere",
            ValidateAudience = true,
            ValidAudience = builder.Configuration["Jwt:Audience"] ?? "AssetSphere.Client",
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey)),
            ValidateLifetime = true,
            ClockSkew = TimeSpan.FromMinutes(1),
            NameClaimType = ClaimTypes.Name,
            RoleClaimType = ClaimTypes.Role
        };
        options.Events = new JwtBearerEvents
        {
            OnTokenValidated = async context =>
            {
                var principal = context.Principal;
                var userId = principal?.FindFirstValue(ClaimTypes.NameIdentifier);
                var tokenRole = principal?.FindFirstValue(ClaimTypes.Role);
                var db = context.HttpContext.RequestServices.GetRequiredService<ApplicationDbContext>();
                var currentRole = string.IsNullOrWhiteSpace(userId)
                    ? null
                    : await db.Users.AsNoTracking()
                        .Where(user => user.Id == userId && user.IsActive)
                        .Select(user => user.Role)
                        .FirstOrDefaultAsync(context.HttpContext.RequestAborted);
                if (currentRole is null || !string.Equals(tokenRole, currentRole, StringComparison.Ordinal))
                {
                    context.Fail("User account is inactive or its role has changed.");
                }
            }
        };
    });

builder.Services.AddAuthorization();
builder.Services.AddCors(options => options.AddPolicy("ViteDevelopment", policy =>
{
    var origins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>()
        ?? ["http://localhost:5173"];
    policy.WithOrigins(origins).AllowAnyHeader().AllowAnyMethod();
}));

builder.Services.AddControllers()
    .AddJsonOptions(options =>
    {
        options.JsonSerializerOptions.PropertyNamingPolicy = System.Text.Json.JsonNamingPolicy.SnakeCaseLower;
        options.JsonSerializerOptions.DictionaryKeyPolicy = null;
    })
    .ConfigureApiBehaviorOptions(options =>
    {
        options.InvalidModelStateResponseFactory = context =>
        {
            var message = context.ModelState.Values
                .SelectMany(value => value.Errors)
                .Select(error => error.ErrorMessage)
                .FirstOrDefault(error => !string.IsNullOrWhiteSpace(error))
                ?? "Request validation failed.";
            return new Microsoft.AspNetCore.Mvc.BadRequestObjectResult(new { error = message });
        };
    });
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

var app = builder.Build();

await using (var scope = app.Services.CreateAsyncScope())
{
    var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
    await DatabaseInitializer.InitializeAsync(
        db,
        app.Environment.IsDevelopment(),
        app.Lifetime.ApplicationStopping);
}

app.UseMiddleware<ExceptionHandlingMiddleware>();
app.UseCors("ViteDevelopment");
app.UseMiddleware<ChennaiScopeMiddleware>();
app.UseAuthentication();
app.UseAuthorization();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.MapControllers();
app.MapGet("/api/health", () => Results.Ok(new
{
    status = "ok",
    system = "AssetSphere Enterprise",
    time = DateTime.UtcNow
})).AllowAnonymous();

app.Run();
