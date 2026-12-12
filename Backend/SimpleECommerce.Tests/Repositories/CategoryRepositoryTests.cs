using Microsoft.EntityFrameworkCore;
using SimpleECommerce.Api.Data;
using SimpleECommerce.Api.Models;
using SimpleECommerce.Api.Repositories;

namespace SimpleECommerce.Tests.Repositories;

public class CategoryRepositoryTests : IDisposable
{
    private readonly ApplicationDbContext _context;
    private readonly CategoryRepository _repository;

    public CategoryRepositoryTests()
    {
        var options = new DbContextOptionsBuilder<ApplicationDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;

        _context = new ApplicationDbContext(options);
        _repository = new CategoryRepository(_context);

        _context.Categories.AddRange(
            new Category
            {
                CategoryId = 1,
                CategoryName = "Electronics",
                Description = "Electronic products"
            },
            new Category
            {
                CategoryId = 2,
                CategoryName = "Clothing",
                Description = "Clothing products"
            });

        _context.SaveChanges();
    }

    [Fact]
    public async Task GetAllAsync_ReturnsAllCategories()
    {
        var result = await _repository.GetAllAsync();

        Assert.Equal(2, result.Count());
    }

    [Fact]
    public async Task GetByIdAsync_ReturnsCategory_WhenCategoryExists()
    {
        var result = await _repository.GetByIdAsync(1);

        Assert.NotNull(result);
        Assert.Equal("Electronics", result.CategoryName);
    }

    [Fact]
    public async Task GetByIdAsync_ReturnsNull_WhenCategoryDoesNotExist()
    {
        var result = await _repository.GetByIdAsync(99);

        Assert.Null(result);
    }

    [Fact]
    public async Task AddAsync_AddsCategory()
    {
        var category = new Category
        {
            CategoryName = "Accessories",
            Description = "Accessories products"
        };

        await _repository.AddAsync(category);

        Assert.Equal(3, await _context.Categories.CountAsync());
        Assert.True(category.CategoryId > 0);
    }

    [Fact]
    public async Task UpdateAsync_UpdatesCategory()
    {
        var category = await _context.Categories.FindAsync(1);

        Assert.NotNull(category);

        category.CategoryName = "Updated Electronics";
        category.Description = "Updated description";

        await _repository.UpdateAsync(category);

        var updated = await _context.Categories.FindAsync(1);

        Assert.NotNull(updated);
        Assert.Equal("Updated Electronics", updated.CategoryName);
        Assert.Equal("Updated description", updated.Description);
    }

    [Fact]
    public async Task DeleteAsync_RemovesCategory_WhenNoProductsAreAssociated()
    {
        var category = await _context.Categories.FindAsync(1);

        Assert.NotNull(category);

        await _repository.DeleteAsync(category);

        Assert.Equal(1, await _context.Categories.CountAsync());
        Assert.Null(await _context.Categories.FindAsync(1));
    }

    [Fact]
    public async Task DeleteAsync_ThrowsException_WhenProductsAreAssociated()
    {
        _context.Products.Add(new Product
        {
            ProductName = "Laptop",
            Price = 45000,
            CategoryId = 1
        });

        await _context.SaveChangesAsync();

        var category = await _context.Categories.FindAsync(1);

        Assert.NotNull(category);

        var exception = await Assert.ThrowsAsync<InvalidOperationException>(
            () => _repository.DeleteAsync(category));

        Assert.Equal(
            "Cannot delete category because products are associated with it.",
            exception.Message);

        Assert.NotNull(await _context.Categories.FindAsync(1));
    }

    [Fact]
    public async Task ExistsAsync_ReturnsTrue_WhenCategoryExists()
    {
        var result = await _repository.ExistsAsync(1);

        Assert.True(result);
    }

    [Fact]
    public async Task ExistsAsync_ReturnsFalse_WhenCategoryDoesNotExist()
    {
        var result = await _repository.ExistsAsync(99);

        Assert.False(result);
    }

    public void Dispose()
    {
        _context.Database.EnsureDeleted();
        _context.Dispose();
    }
}
