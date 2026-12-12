using Microsoft.AspNetCore.Mvc;
using Moq;
using SimpleECommerce.Api.Controllers;
using SimpleECommerce.Api.DTO;
using SimpleECommerce.Api.Interfaces;
using SimpleECommerce.Api.Models;

namespace SimpleECommerce.Tests.Controllers;

public class CategoriesControllerTests
{
    private readonly Mock<ICategoryService> _mockService;
    private readonly CategoriesController _controller;

    public CategoriesControllerTests()
    {
        _mockService = new Mock<ICategoryService>();
        _controller = new CategoriesController(_mockService.Object);
    }

    [Fact]
    public async Task GetAll_ReturnsCategories()
    {
        var categories = new List<Category>
        {
            new() { CategoryId = 1, CategoryName = "Electronics" },
            new() { CategoryId = 2, CategoryName = "Clothing" }
        };

        _mockService.Setup(s => s.GetAllAsync())
            .ReturnsAsync(categories);

        var result = await _controller.GetAll();

        var ok = Assert.IsType<OkObjectResult>(result);
        Assert.Equal(2, Assert.IsAssignableFrom<IEnumerable<Category>>(ok.Value).Count());
    }

    [Fact]
    public async Task GetById_ReturnsCategory_WhenFound()
    {
        var category = new Category
        {
            CategoryId = 1,
            CategoryName = "Electronics"
        };

        _mockService.Setup(s => s.GetByIdAsync(1))
            .ReturnsAsync(category);

        var result = await _controller.GetById(1);

        var ok = Assert.IsType<OkObjectResult>(result);
        Assert.Same(category, ok.Value);
    }

    [Fact]
    public async Task GetById_ReturnsNotFound_WhenMissing()
    {
        _mockService.Setup(s => s.GetByIdAsync(99))
            .ReturnsAsync((Category?)null);

        var result = await _controller.GetById(99);

        Assert.IsType<NotFoundObjectResult>(result);
    }

    [Fact]
    public async Task Create_ReturnsCreatedCategory()
    {
        var result = await _controller.Create(
            new CategoryCreateDto
            {
                CategoryName = "Electronics",
                Description = "Electronic products"
            });

        var created = Assert.IsType<CreatedAtActionResult>(result);
        var category = Assert.IsType<Category>(created.Value);

        Assert.Equal("Electronics", category.CategoryName);
        Assert.Equal("Electronic products", category.Description);
        Assert.NotEqual(default, category.CreatedAt);

        _mockService.Verify(
            s => s.AddAsync(It.IsAny<Category>()),
            Times.Once);
    }

    [Fact]
    public async Task Update_ReturnsNotFound_WhenCategoryMissing()
    {
        _mockService.Setup(s => s.GetByIdAsync(99))
            .ReturnsAsync((Category?)null);

        var result = await _controller.Update(
            99,
            new CategoryUpdateDto());

        Assert.IsType<NotFoundObjectResult>(result);

        _mockService.Verify(
            s => s.UpdateAsync(It.IsAny<Category>()),
            Times.Never);
    }

    [Fact]
    public async Task Update_ReturnsNoContent_WhenSuccessful()
    {
        var category = new Category
        {
            CategoryId = 1,
            CategoryName = "Old Name",
            Description = "Old description"
        };

        _mockService.Setup(s => s.GetByIdAsync(1))
            .ReturnsAsync(category);

        var result = await _controller.Update(
            1,
            new CategoryUpdateDto
            {
                CategoryName = "New Name",
                Description = "New description"
            });

        Assert.IsType<NoContentResult>(result);
        Assert.Equal("New Name", category.CategoryName);
        Assert.Equal("New description", category.Description);

        _mockService.Verify(
            s => s.UpdateAsync(category),
            Times.Once);
    }

    [Fact]
    public async Task Delete_ReturnsNotFound_WhenCategoryMissing()
    {
        _mockService.Setup(s => s.GetByIdAsync(99))
            .ReturnsAsync((Category?)null);

        var result = await _controller.Delete(99);

        Assert.IsType<NotFoundObjectResult>(result);
    }

    [Fact]
    public async Task Delete_ReturnsNoContent_WhenSuccessful()
    {
        var category = new Category
        {
            CategoryId = 1,
            CategoryName = "Electronics"
        };

        _mockService.Setup(s => s.GetByIdAsync(1))
            .ReturnsAsync(category);

        var result = await _controller.Delete(1);

        Assert.IsType<NoContentResult>(result);

        _mockService.Verify(
            s => s.DeleteAsync(category),
            Times.Once);
    }

    [Fact]
    public async Task Delete_ReturnsBadRequest_WhenServiceRejectsDeletion()
    {
        var category = new Category
        {
            CategoryId = 1,
            CategoryName = "Electronics"
        };

        _mockService.Setup(s => s.GetByIdAsync(1))
            .ReturnsAsync(category);

        _mockService.Setup(s => s.DeleteAsync(category))
            .ThrowsAsync(new InvalidOperationException(
                "Category contains products and cannot be deleted."));

        var result = await _controller.Delete(1);

        var badRequest = Assert.IsType<BadRequestObjectResult>(result);
        Assert.Equal(
            "Category contains products and cannot be deleted.",
            badRequest.Value);
    }
}
