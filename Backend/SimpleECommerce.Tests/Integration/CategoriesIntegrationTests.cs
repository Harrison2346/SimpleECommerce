using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Security.Claims;
using System.IdentityModel.Tokens.Jwt;
using System.Text;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.IdentityModel.Tokens;
using SimpleECommerce.Api.Data;
using SimpleECommerce.Api.Models;

namespace SimpleECommerce.Tests.Integration;

public class CategoriesIntegrationTests
{

    [Fact]
    public async Task GetCategories_WithoutToken_ReturnsUnauthorized()
    {
        using var factory = new CustomWebApplicationFactory();
        using var client = factory.CreateClient();

        var response = await client.GetAsync("/api/Categories");

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task GetCategories_WithValidToken_ReturnsCategories()
    {
        using var factory = new CustomWebApplicationFactory();

        using (var scope = factory.Services.CreateScope())
        {
            var context = scope.ServiceProvider
                .GetRequiredService<ApplicationDbContext>();

            await context.Database.EnsureCreatedAsync();

            context.Categories.Add(new Category
            {
                CategoryName = "Integration Test Category",
                Description = "Created for API integration testing",
                CreatedAt = DateTime.UtcNow
            });

            await context.SaveChangesAsync();
        }

        using var client = factory.CreateClient();

        var configuration = factory.Services
            .GetRequiredService<Microsoft.Extensions.Configuration.IConfiguration>();

        client.DefaultRequestHeaders.Authorization =
            new AuthenticationHeaderValue(
                "Bearer",
                GenerateToken(
                    configuration["Jwt:Key"]!,
                    configuration["Jwt:Issuer"]!,
                    configuration["Jwt:Audience"]!));

        var response = await client.GetAsync("/api/Categories");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var categories = await response.Content
            .ReadFromJsonAsync<List<Category>>();

        Assert.NotNull(categories);
        Assert.Contains(categories, category =>
            category.CategoryName == "Integration Test Category");
    }

    private static string GenerateToken(
     string jwtKey,
     string jwtIssuer,
     string jwtAudience)
    {
        var key = new SymmetricSecurityKey(
            Encoding.UTF8.GetBytes(jwtKey));

        var credentials = new SigningCredentials(
            key,
            SecurityAlgorithms.HmacSha256);

        var token = new JwtSecurityToken(
            issuer: jwtIssuer,
            audience: jwtAudience,
            claims: new[]
            {
            new Claim(ClaimTypes.NameIdentifier, "1"),
            new Claim(ClaimTypes.Role, "Customer")
            },
            expires: DateTime.UtcNow.AddMinutes(10),
            signingCredentials: credentials);

        return new JwtSecurityTokenHandler().WriteToken(token);
    }
}
