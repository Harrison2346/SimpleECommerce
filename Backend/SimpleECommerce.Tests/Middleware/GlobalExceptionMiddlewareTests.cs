using System.Text.Json;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Logging;
using Moq;
using SimpleECommerce.Api.Middleware;

namespace SimpleECommerce.Tests.Middleware;

public class GlobalExceptionMiddlewareTests
{
    [Fact]
    public async Task InvokeAsync_WhenExceptionOccurs_ReturnsInternalServerError()
    {
        // Arrange
        RequestDelegate next = context =>
            throw new InvalidOperationException("Sensitive database details");

        var logger = Mock.Of<ILogger<GlobalExceptionMiddleware>>();

        var middleware = new GlobalExceptionMiddleware(next, logger);

        var context = new DefaultHttpContext();
        context.Response.Body = new MemoryStream();

        // Act
        await middleware.InvokeAsync(context);

        // Assert
        Assert.Equal(StatusCodes.Status500InternalServerError,
            context.Response.StatusCode);

        Assert.Equal("application/json", context.Response.ContentType);

        context.Response.Body.Position = 0;

        using var document = await JsonDocument.ParseAsync(context.Response.Body);

        Assert.Equal(500, document.RootElement.GetProperty("statusCode").GetInt32());

        var message = document.RootElement.GetProperty("message").GetString();

        Assert.Equal(
            "An unexpected error occurred. Please try again later.",
            message);

        Assert.DoesNotContain("Sensitive database details", message);
    }
}
