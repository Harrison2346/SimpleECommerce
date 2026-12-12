using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Moq;
using SimpleECommerce.Api.Controllers;
using SimpleECommerce.Api.Data;
using SimpleECommerce.Api.DTO;
using SimpleECommerce.Api.Interfaces;
using SimpleECommerce.Api.Models;
using SimpleECommerce.Tests.Data;

namespace SimpleECommerce.Tests.Controllers;

public class ProductsControllerTests : IDisposable
{
    private readonly SqliteTestDatabase _database;
    private readonly Mock<IProductService> _mockService;
    private readonly Mock<IWebHostEnvironment> _mockEnvironment;
    private readonly ProductsController _controller;
    private readonly string _tempFolder;

    public ProductsControllerTests()
    {
        _database = new SqliteTestDatabase();
        _mockService = new Mock<IProductService>();
        _mockEnvironment = new Mock<IWebHostEnvironment>();

        _tempFolder = Path.Combine(
            Path.GetTempPath(),
            Guid.NewGuid().ToString());

        _mockEnvironment.Setup(e => e.WebRootPath)
            .Returns(_tempFolder);

        _mockEnvironment.Setup(e => e.ContentRootPath)
            .Returns(_tempFolder);

        _controller = new ProductsController(
            _mockService.Object,
            _database.Context,
            _mockEnvironment.Object);

        _database.Context.Categories.Add(new Category
        {
            CategoryId = 1,
            CategoryName = "Electronics"
        });

        _database.Context.SaveChanges();
    }

    [Fact]
    public async Task GetAll_ReturnsProducts()
    {
        _mockService.Setup(s => s.GetAllAsync())
            .ReturnsAsync(new List<Product>
            {
                new() { ProductId = 1, ProductName = "Laptop", Price = 45000 }
            });

        var result = await _controller.GetAll();

        var ok = Assert.IsType<OkObjectResult>(result);
        Assert.Single(Assert.IsAssignableFrom<IEnumerable<Product>>(ok.Value));
    }

    [Fact]
    public async Task Search_ReturnsProducts_WhenRequestIsValid()
    {
        var expected = new PagedResult<Product>
        {
            Items = new List<Product>
            {
                new() { ProductId = 1, ProductName = "Laptop", Price = 45000 }
            },
            TotalRecords = 1,
            PageNumber = 1,
            PageSize = 10,
            TotalPages = 1
        };

        _mockService.Setup(s => s.SearchAsync(It.IsAny<ProductSearchDto>()))
            .ReturnsAsync(expected);

        var result = await _controller.Search(new ProductSearchDto());

        var ok = Assert.IsType<OkObjectResult>(result);
        Assert.Same(expected, ok.Value);
    }

    [Fact]
    public async Task Search_ReturnsBadRequest_WhenMinimumPriceIsNegative()
    {
        var result = await _controller.Search(
            new ProductSearchDto { MinPrice = -1 });

        Assert.IsType<BadRequestObjectResult>(result);
        _mockService.Verify(
            s => s.SearchAsync(It.IsAny<ProductSearchDto>()),
            Times.Never);
    }

    [Fact]
    public async Task Search_ReturnsBadRequest_WhenMaximumPriceIsNegative()
    {
        var result = await _controller.Search(
            new ProductSearchDto { MaxPrice = -1 });

        Assert.IsType<BadRequestObjectResult>(result);
    }

    [Fact]
    public async Task Search_ReturnsBadRequest_WhenMinimumPriceExceedsMaximum()
    {
        var result = await _controller.Search(
            new ProductSearchDto
            {
                MinPrice = 500,
                MaxPrice = 100
            });

        Assert.IsType<BadRequestObjectResult>(result);
    }

    [Fact]
    public async Task GetById_ReturnsProduct_WhenFound()
    {
        var product = new Product
        {
            ProductId = 1,
            ProductName = "Laptop",
            Price = 45000
        };

        _mockService.Setup(s => s.GetByIdAsync(1))
            .ReturnsAsync(product);

        var result = await _controller.GetById(1);

        var ok = Assert.IsType<OkObjectResult>(result);
        Assert.Same(product, ok.Value);
    }

    [Fact]
    public async Task GetById_ReturnsNotFound_WhenMissing()
    {
        _mockService.Setup(s => s.GetByIdAsync(99))
            .ReturnsAsync((Product?)null);

        var result = await _controller.GetById(99);

        Assert.IsType<NotFoundObjectResult>(result);
    }

    [Fact]
    public async Task Create_ReturnsBadRequest_WhenCategoryDoesNotExist()
    {
        var result = await _controller.Create(
            new ProductCreateDto
            {
                ProductName = "Laptop",
                Price = 45000,
                CategoryId = 999
            });

        Assert.IsType<BadRequestObjectResult>(result);
        _mockService.Verify(s => s.AddAsync(It.IsAny<Product>()), Times.Never);
    }

    [Fact]
    public async Task Create_ReturnsCreated_WhenCategoryExists()
    {
        var result = await _controller.Create(
            new ProductCreateDto
            {
                ProductName = "Laptop",
                Description = "Test laptop",
                Price = 45000,
                CategoryId = 1,
                ImageUrl = "/uploads/laptop.jpg"
            });

        var created = Assert.IsType<CreatedAtActionResult>(result);
        var product = Assert.IsType<Product>(created.Value);

        Assert.Equal("Laptop", product.ProductName);
        Assert.Equal(45000, product.Price);
        _mockService.Verify(s => s.AddAsync(It.IsAny<Product>()), Times.Once);
    }

    [Fact]
    public async Task Update_ReturnsNotFound_WhenProductDoesNotExist()
    {
        _mockService.Setup(s => s.GetByIdAsync(99))
            .ReturnsAsync((Product?)null);

        var result = await _controller.Update(99, new ProductUpdateDto());

        Assert.IsType<NotFoundObjectResult>(result);
    }

    [Fact]
    public async Task Update_ReturnsBadRequest_WhenCategoryDoesNotExist()
    {
        _mockService.Setup(s => s.GetByIdAsync(1))
            .ReturnsAsync(new Product { ProductId = 1 });

        var result = await _controller.Update(
            1,
            new ProductUpdateDto
            {
                ProductName = "Updated Laptop",
                Price = 50000,
                CategoryId = 999
            });

        Assert.IsType<BadRequestObjectResult>(result);
        _mockService.Verify(s => s.UpdateAsync(It.IsAny<Product>()), Times.Never);
    }

    [Fact]
    public async Task Update_ReturnsNoContent_WhenSuccessful()
    {
        var product = new Product
        {
            ProductId = 1,
            ProductName = "Laptop",
            Price = 45000,
            CategoryId = 1
        };

        _mockService.Setup(s => s.GetByIdAsync(1))
            .ReturnsAsync(product);

        var result = await _controller.Update(
            1,
            new ProductUpdateDto
            {
                ProductName = "Updated Laptop",
                Price = 50000,
                CategoryId = 1
            });

        Assert.IsType<NoContentResult>(result);
        Assert.Equal("Updated Laptop", product.ProductName);
        Assert.Equal(50000, product.Price);
        _mockService.Verify(s => s.UpdateAsync(product), Times.Once);
    }

    [Fact]
    public async Task Delete_ReturnsNotFound_WhenProductDoesNotExist()
    {
        _mockService.Setup(s => s.GetByIdAsync(99))
            .ReturnsAsync((Product?)null);

        var result = await _controller.Delete(99);

        Assert.IsType<NotFoundObjectResult>(result);
    }

    [Fact]
    public async Task Delete_ReturnsNoContent_WhenSuccessful()
    {
        var product = new Product { ProductId = 1 };

        _mockService.Setup(s => s.GetByIdAsync(1))
            .ReturnsAsync(product);

        var result = await _controller.Delete(1);

        Assert.IsType<NoContentResult>(result);
        _mockService.Verify(s => s.DeleteAsync(product), Times.Once);
    }

    [Fact]
    public async Task UploadImage_ReturnsBadRequest_WhenFileIsNull()
    {
        var result = await _controller.UploadImage(null!);

        Assert.IsType<BadRequestObjectResult>(result);
    }

    [Fact]
    public async Task UploadImage_ReturnsBadRequest_WhenExtensionIsNotAllowed()
    {
        using var stream = new MemoryStream(new byte[] { 1, 2, 3 });
        var file = new FormFile(stream, 0, stream.Length, "file", "test.gif");

        var result = await _controller.UploadImage(file);

        Assert.IsType<BadRequestObjectResult>(result);
    }

    [Fact]
    public async Task UploadImage_ReturnsBadRequest_WhenFileExceedsFiveMB()
    {
        using var stream = new MemoryStream(new byte[5 * 1024 * 1024 + 1]);
        var file = new FormFile(stream, 0, stream.Length, "file", "large.jpg");

        var result = await _controller.UploadImage(file);

        Assert.IsType<BadRequestObjectResult>(result);
    }

    [Fact]
    public async Task UploadImage_SavesFile_WhenImageIsValid()
    {
        using var stream = new MemoryStream(new byte[] { 1, 2, 3, 4 });
        var file = new FormFile(stream, 0, stream.Length, "file", "photo.png");

        var result = await _controller.UploadImage(file);

        var ok = Assert.IsType<OkObjectResult>(result);
        Assert.NotNull(ok.Value);

        var uploadsFolder = Path.Combine(_tempFolder, "uploads");
        Assert.True(Directory.Exists(uploadsFolder));
        Assert.Single(Directory.GetFiles(uploadsFolder));
    }

    public void Dispose()
    {
        _database.Dispose();

        if (Directory.Exists(_tempFolder))
        {
            Directory.Delete(_tempFolder, true);
        }
    }
}
