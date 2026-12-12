import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';

import { Products } from './products';
import { Product } from '../../models/product';
import { ProductService } from '../../services/product';
import { CategoryService } from '../../services/category';
import { AuthService } from '../../services/auth';
import { Cart } from '../../services/cart';
import { CartApiService } from '../../services/cart-api';

describe('Products', () => {
  let component: Products;
  let fixture: ComponentFixture<Products>;

  type MockFn = ReturnType<typeof vi.fn>;

  let productService: {
    getProducts: MockFn;
    searchProducts: MockFn;
    addProduct: MockFn;
    updateProduct: MockFn;
    deleteProduct: MockFn;
    uploadProductImage: MockFn;
  };

  let categoryService: {
    getCategories: MockFn;
  };

  let authService: {
    getUserRole: MockFn;
    getToken: MockFn;
    getUserId: MockFn;
  };

  let cartService: {
    getCartItems: MockFn;
    addToCart: MockFn;
  };

  let cartApiService: {
    addToCart: MockFn;
  };

  const testProduct = {
    productId: 1,
    productName: 'Wireless Mouse',
    description: 'Wireless mouse',
    price: 500,
    categoryId: 2,
    categoryName: 'Electronics',
    imageUrl: '/uploads/mouse.jpg',
    createdAt: '2026-12-12'
  } as Product;

  const testProducts = [testProduct];

  const searchResult = {
    items: testProducts,
    totalRecords: 1,
    pageNumber: 1,
    pageSize: 10,
    totalPages: 1
  };

  beforeEach(async () => {
    productService = {
      getProducts: vi.fn().mockReturnValue(of([])),
      searchProducts: vi.fn().mockReturnValue(of(searchResult)),
      addProduct: vi.fn().mockReturnValue(of({})),
      updateProduct: vi.fn().mockReturnValue(of(void 0)),
      deleteProduct: vi.fn().mockReturnValue(of(void 0)),
      uploadProductImage: vi.fn().mockReturnValue(
        of({ imageUrl: '/uploads/test.png' })
      )
    };

    categoryService = {
      getCategories: vi.fn().mockReturnValue(of([]))
    };

    authService = {
      getUserRole: vi.fn().mockReturnValue('Customer'),
      getToken: vi.fn().mockReturnValue('test-token'),
      getUserId: vi.fn().mockReturnValue(1)
    };

    cartService = {
      getCartItems: vi.fn().mockReturnValue([]),
      addToCart: vi.fn()
    };

    cartApiService = {
      addToCart: vi.fn().mockReturnValue(of({}))
    };

    await TestBed.configureTestingModule({
      imports: [Products],
      providers: [
        provideRouter([]),
        { provide: ProductService, useValue: productService },
        { provide: CategoryService, useValue: categoryService },
        { provide: AuthService, useValue: authService },
        { provide: Cart, useValue: cartService },
        { provide: CartApiService, useValue: cartApiService }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(Products);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should identify admin role', () => {
    authService.getUserRole.mockReturnValue('ADMIN');

    component.ngOnInit();

    expect(component.isAdmin).toBe(true);
  });

  it('should load products and categories on initialization', () => {
    expect(productService.searchProducts).toHaveBeenCalled();
    expect(categoryService.getCategories).toHaveBeenCalled();
    expect(component.products).toEqual(testProducts);
    expect(component.totalRecords).toBe(1);
    expect(component.totalPages).toBe(1);
    expect(component.isLoading).toBe(false);
  });

  it('should create an empty product form', () => {
    expect(component.emptyForm()).toEqual({
      productName: '',
      description: '',
      price: 0,
      categoryId: 0,
      imageUrl: ''
    });
  });

  it('should handle product loading errors', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    productService.searchProducts.mockReturnValue(
      throwError(() => new Error('API error'))
    );

    component.loadProducts();

    expect(component.isLoading).toBe(false);
    expect(component.errorMessage).toBe(
      'Unable to load products. Please try again.'
    );
  });

  it('should handle category loading errors', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    categoryService.getCategories.mockReturnValue(
      throwError(() => new Error('API error'))
    );

    component.loadCategories();

    expect(component.errorMessage).toBe('Unable to load categories.');
  });

  it('should return products through filteredProducts getter', () => {
    expect(component.filteredProducts).toEqual(component.products);
  });

  it('should calculate cart count', () => {
    cartService.getCartItems.mockReturnValue([
      { productId: 1, quantity: 2 },
      { productId: 2, quantity: 3 }
    ]);

    expect(component.cartCount).toBe(5);
  });

  it('should search products and reset page number', () => {
    const input = document.createElement('input');
    input.value = '  mouse  ';

    const event = new Event('input');
    Object.defineProperty(event, 'target', { value: input });

    component.currentPage = 3;
    component.searchProducts(event);

    expect(component.searchTerm).toBe('  mouse  ');
    expect(component.currentPage).toBe(1);
    expect(productService.searchProducts).toHaveBeenLastCalledWith(
      expect.objectContaining({ searchTerm: 'mouse', pageNumber: 1 })
    );
  });

  it('should reject minimum price greater than maximum price', () => {
    const previousCalls = productService.searchProducts.mock.calls.length;
    component.minPrice = 1000;
    component.maxPrice = 500;

    component.applyFilters();

    expect(component.errorMessage).toBe(
      'Minimum price cannot be greater than maximum price.'
    );
    expect(productService.searchProducts).toHaveBeenCalledTimes(previousCalls);
  });

  it('should reject negative minimum price', () => {
    component.minPrice = -10;
    component.maxPrice = 100;

    component.applyFilters();

    expect(component.errorMessage).toBe('Price cannot be negative.');
  });

  it('should reject negative maximum price', () => {
    component.minPrice = null;
    component.maxPrice = -10;

    component.applyFilters();

    expect(component.errorMessage).toBe('Price cannot be negative.');
  });

  it('should apply valid filters', () => {
    component.currentPage = 3;
    component.minPrice = 100;
    component.maxPrice = 1000;

    component.applyFilters();

    expect(component.currentPage).toBe(1);
    expect(productService.searchProducts).toHaveBeenLastCalledWith(
      expect.objectContaining({
        minPrice: 100,
        maxPrice: 1000,
        pageNumber: 1
      })
    );
  });

  it('should change to a valid page', () => {
    component.totalPages = 5;
    productService.searchProducts.mockReturnValue(
      of({ ...searchResult, pageNumber: 3, totalPages: 5 })
    );

    component.changePage(3);

    expect(component.currentPage).toBe(3);
    expect(productService.searchProducts).toHaveBeenLastCalledWith(
      expect.objectContaining({ pageNumber: 3 })
    );
  });

  it('should ignore invalid page numbers', () => {
    const previousCalls = productService.searchProducts.mock.calls.length;
    component.totalPages = 5;

    component.changePage(0);
    component.changePage(6);

    expect(productService.searchProducts).toHaveBeenCalledTimes(previousCalls);
  });

  it('should open add form and reset form values', () => {
    component.errorMessage = 'Old error';
    component.successMessage = 'Old success';
    component.openAddForm();

    expect(component.showForm).toBe(true);
    expect(component.editingProductId).toBeNull();
    expect(component.selectedImage).toBeNull();
    expect(component.formData.productName).toBe('');
    expect(component.errorMessage).toBe('');
    expect(component.successMessage).toBe('');
  });

  it('should open edit form with product details', () => {
    component.openEditForm(testProduct);

    expect(component.showForm).toBe(true);
    expect(component.editingProductId).toBe(1);
    expect(component.formData.productName).toBe('Wireless Mouse');
    expect(component.formData.price).toBe(500);
    expect(component.formData.categoryId).toBe(2);
  });

  it('should close form and reset values', () => {
    component.openEditForm(testProduct);
    component.closeForm();

    expect(component.showForm).toBe(false);
    expect(component.editingProductId).toBeNull();
    expect(component.selectedImage).toBeNull();
    expect(component.formData.productName).toBe('');
  });

  it('should ignore image selection when no file is selected', () => {
    const input = document.createElement('input');
    const event = new Event('change');
    Object.defineProperty(event, 'target', { value: input });

    component.onImageSelected(event);

    expect(component.selectedImage).toBeNull();
  });

  it('should reject unsupported image type', () => {
    const file = new File(['test'], 'test.gif', { type: 'image/gif' });
    const input = document.createElement('input');

    Object.defineProperty(input, 'files', { value: [file] });

    const event = new Event('change');
    Object.defineProperty(event, 'target', { value: input });

    component.onImageSelected(event);

    expect(component.selectedImage).toBeNull();
    expect(component.errorMessage).toBe(
      'Only JPG, PNG and WEBP images are allowed.'
    );
    expect(input.value).toBe('');
  });

  it('should reject images larger than 5 MB', () => {
    const file = new File(
      [new Uint8Array(5 * 1024 * 1024 + 1)],
      'large.png',
      { type: 'image/png' }
    );
    const input = document.createElement('input');

    Object.defineProperty(input, 'files', { value: [file] });

    const event = new Event('change');
    Object.defineProperty(event, 'target', { value: input });

    component.onImageSelected(event);

    expect(component.selectedImage).toBeNull();
    expect(component.errorMessage).toBe('Image size must be 5 MB or less.');
  });

  it('should accept a valid image', () => {
    const file = new File(['image'], 'test.png', { type: 'image/png' });
    const input = document.createElement('input');

    Object.defineProperty(input, 'files', { value: [file] });

    const event = new Event('change');
    Object.defineProperty(event, 'target', { value: input });

    component.onImageSelected(event);

    expect(component.selectedImage).toBe(file);
    expect(component.errorMessage).toBe('');
  });

  it('should return empty image URL when no image is provided', () => {
    expect(component.getImageUrl()).toBe('');
  });

  it('should return an absolute image URL unchanged', () => {
    expect(component.getImageUrl('https://example.com/image.png')).toBe(
      'https://example.com/image.png'
    );
  });

  it('should prepend API URL to a relative image URL', () => {
    expect(component.getImageUrl('/uploads/image.png')).toBe(
      'http://localhost:5066/uploads/image.png'
    );
  });

  it('should reject invalid product form data', () => {
    component.formData = {
      productName: '',
      description: '',
      price: 0,
      categoryId: 0,
      imageUrl: ''
    };

    component.saveProduct();

    expect(component.errorMessage).toBe(
      'Product name, valid price and category required.'
    );
    expect(productService.addProduct).not.toHaveBeenCalled();
  });

  it('should add a product successfully', () => {
    component.formData = {
      productName: '  Keyboard  ',
      description: 'Mechanical keyboard',
      price: 1000,
      categoryId: 2,
      imageUrl: ''
    };

    component.saveProduct();

    expect(productService.addProduct).toHaveBeenCalledWith(
      expect.objectContaining({ productName: 'Keyboard' })
    );
    expect(component.isSaving).toBe(false);
    expect(component.successMessage).toBe('Product added successfully!');
    expect(component.showForm).toBe(false);
  });

  it('should update an existing product successfully', () => {
    component.openEditForm(testProduct);
    component.formData.productName = 'Updated Mouse';

    component.saveProduct();

    expect(productService.updateProduct).toHaveBeenCalledWith(
      1,
      expect.objectContaining({ productName: 'Updated Mouse' })
    );
    expect(component.successMessage).toBe('Product updated successfully!');
  });

  it('should handle add product errors', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    productService.addProduct.mockReturnValue(
      throwError(() => ({ error: 'Add failed' }))
    );

    component.formData = {
      productName: 'Keyboard',
      description: '',
      price: 100,
      categoryId: 2,
      imageUrl: ''
    };

    component.saveProduct();

    expect(component.isSaving).toBe(false);
    expect(component.errorMessage).toBe('Add failed');
  });

  it('should handle update product errors', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    productService.updateProduct.mockReturnValue(
      throwError(() => ({ error: 'Update failed' }))
    );

    component.openEditForm(testProduct);
    component.saveProduct();

    expect(component.isSaving).toBe(false);
    expect(component.errorMessage).toBe('Update failed');
  });

  it('should upload selected image before saving product', () => {
    const file = new File(['image'], 'test.png', { type: 'image/png' });

    component.formData = {
      productName: 'Keyboard',
      description: '',
      price: 100,
      categoryId: 2,
      imageUrl: ''
    };
    component.selectedImage = file;

    component.saveProduct();

    expect(productService.uploadProductImage).toHaveBeenCalledWith(file);
    expect(productService.addProduct).toHaveBeenCalledWith(
      expect.objectContaining({ imageUrl: '/uploads/test.png' })
    );
  });

  it('should handle image upload errors', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    productService.uploadProductImage.mockReturnValue(
      throwError(() => ({ error: 'Upload failed' }))
    );

    component.formData = {
      productName: 'Keyboard',
      description: '',
      price: 100,
      categoryId: 2,
      imageUrl: ''
    };
    component.selectedImage = new File(['image'], 'test.png', {
      type: 'image/png'
    });

    component.saveProduct();

    expect(component.isSaving).toBe(false);
    expect(component.errorMessage).toBe('Upload failed');
  });

  it('should delete product when user confirms', () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);

    component.deleteProduct(testProduct);

    expect(productService.deleteProduct).toHaveBeenCalledWith(1);
    expect(component.successMessage).toBe('Product deleted successfully!');
  });

  it('should not delete product when user cancels', () => {
    vi.spyOn(window, 'confirm').mockReturnValue(false);

    component.deleteProduct(testProduct);

    expect(productService.deleteProduct).not.toHaveBeenCalled();
  });

  it('should handle delete product errors', () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    vi.spyOn(console, 'error').mockImplementation(() => {});
    productService.deleteProduct.mockReturnValue(
      throwError(() => ({ error: 'Delete failed' }))
    );

    component.deleteProduct(testProduct);

    expect(component.errorMessage).toBe('Delete failed');
  });

  it('should add product to cart successfully', () => {
    vi.spyOn(window, 'alert').mockImplementation(() => {});

    component.addToCart(testProduct);

    expect(cartApiService.addToCart).toHaveBeenCalledWith(1, 1);
    expect(cartService.addToCart).toHaveBeenCalledWith(
      expect.objectContaining({
        productId: 1,
        name: 'Wireless Mouse',
        price: 500
      })
    );
    expect(window.alert).toHaveBeenCalledWith(
      'Product added to cart successfully!'
    );
  });

  it('should handle add to cart errors', () => {
    vi.spyOn(window, 'alert').mockImplementation(() => {});
    cartApiService.addToCart.mockReturnValue(
      throwError(() => ({ error: 'Cart failed' }))
    );

    component.addToCart(testProduct);

    expect(cartService.addToCart).not.toHaveBeenCalled();
    expect(window.alert).toHaveBeenCalledWith('Cart failed');
  });
});
