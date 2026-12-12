import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';

import { AdminProducts } from './admin-products';
import { Product } from '../../models/product';
import { ProductService } from '../../services/product';
import { CategoryService } from '../../services/category';

describe('AdminProducts', () => {
  let component: AdminProducts;
  let fixture: ComponentFixture<AdminProducts>;
  let productService: {
    getProducts: ReturnType<typeof vi.fn>;
    addProduct: ReturnType<typeof vi.fn>;
    updateProduct: ReturnType<typeof vi.fn>;
    deleteProduct: ReturnType<typeof vi.fn>;
  };
  let categoryService: {
    getCategories: ReturnType<typeof vi.fn>;
  };

  const testProduct = {
    productId: 1,
    productName: 'Wireless Mouse',
    description: 'Wireless mouse',
    price: 500,
    categoryId: 2,
    categoryName: 'Electronics',
    imageUrl: 'mouse.jpg',
    createdAt: '2026-12-12'
  } as Product;

  const validRequest = {
    productName: '  Keyboard  ',
    description: 'Mechanical keyboard',
    price: 1000,
    categoryId: 2,
    imageUrl: 'keyboard.jpg'
  };

  beforeEach(async () => {
    productService = {
      getProducts: vi.fn().mockReturnValue(of([testProduct])),
      addProduct: vi.fn().mockReturnValue(of({})),
      updateProduct: vi.fn().mockReturnValue(of(void 0)),
      deleteProduct: vi.fn().mockReturnValue(of(void 0))
    };

    categoryService = {
      getCategories: vi.fn().mockReturnValue(of([]))
    };

    await TestBed.configureTestingModule({
      imports: [AdminProducts],
      providers: [
        provideRouter([]),
        { provide: ProductService, useValue: productService },
        { provide: CategoryService, useValue: categoryService }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(AdminProducts);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should load products and categories on initialization', () => {
    expect(productService.getProducts).toHaveBeenCalled();
    expect(categoryService.getCategories).toHaveBeenCalled();
    expect(component.products).toEqual([testProduct]);
    expect(component.categories).toEqual([]);
    expect(component.loading).toBe(false);
  });

  it('should handle product loading error', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    productService.getProducts.mockReturnValue(
      throwError(() => new Error('API error'))
    );

    component.loadData();

    expect(component.errorMessage).toBe('Products load panna mudiyala.');
    expect(component.loading).toBe(false);

    errorSpy.mockRestore();
  });

  it('should handle category loading error', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    categoryService.getCategories.mockReturnValue(
      throwError(() => new Error('API error'))
    );

    component.loadData();

    expect(component.errorMessage).toBe('Categories load panna mudiyala.');

    errorSpy.mockRestore();
  });

  it('should return an empty product form', () => {
    expect(component.emptyForm()).toEqual({
      productName: '',
      description: '',
      price: 0,
      categoryId: 0,
      imageUrl: ''
    });
  });

  it('should open add form and reset messages', () => {
    component.errorMessage = 'Old error';
    component.successMessage = 'Old success';
    component.editingProductId = 5;

    component.openAddForm();

    expect(component.showForm).toBe(true);
    expect(component.editingProductId).toBeNull();
    expect(component.formData).toEqual(component.emptyForm());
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

  it('should use empty description and image when editing product without them', () => {
    const product = {
      ...testProduct,
      description: null,
      imageUrl: null
    } as unknown as Product;

    component.openEditForm(product);

    expect(component.formData.description).toBe('');
    expect(component.formData.imageUrl).toBe('');
  });

  it('should close form and reset form data', () => {
    component.openEditForm(testProduct);
    component.closeForm();

    expect(component.showForm).toBe(false);
    expect(component.editingProductId).toBeNull();
    expect(component.formData).toEqual(component.emptyForm());
  });

  it('should reject empty product name', () => {
    component.formData = { ...validRequest, productName: '   ' };

    component.saveProduct();

    expect(component.errorMessage)
      .toBe('Product name, valid price and category required.');
    expect(productService.addProduct).not.toHaveBeenCalled();
  });

  it('should reject zero price', () => {
    component.formData = { ...validRequest, price: 0 };

    component.saveProduct();

    expect(component.errorMessage)
      .toBe('Product name, valid price and category required.');
    expect(productService.addProduct).not.toHaveBeenCalled();
  });

  it('should reject negative price', () => {
    component.formData = { ...validRequest, price: -10 };

    component.saveProduct();

    expect(component.errorMessage)
      .toBe('Product name, valid price and category required.');
  });

  it('should reject invalid category', () => {
    component.formData = { ...validRequest, categoryId: 0 };

    component.saveProduct();

    expect(component.errorMessage)
      .toBe('Product name, valid price and category required.');
    expect(productService.addProduct).not.toHaveBeenCalled();
  });

  it('should add a new product successfully', () => {
    component.formData = { ...validRequest };

    component.saveProduct();

    expect(productService.addProduct).toHaveBeenCalledWith({
      ...validRequest,
      productName: 'Keyboard'
    });
    expect(component.saving).toBe(false);
    expect(component.successMessage).toBe('Product added successfully!');
    expect(component.showForm).toBe(false);
  });

  it('should handle add product error', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    productService.addProduct.mockReturnValue(
      throwError(() => ({ error: 'Duplicate product' }))
    );

    component.formData = { ...validRequest };
    component.saveProduct();

    expect(component.saving).toBe(false);
    expect(component.errorMessage).toBe('Duplicate product');

    errorSpy.mockRestore();
  });

  it('should use default message when add product error has no server message', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    productService.addProduct.mockReturnValue(
      throwError(() => ({}))
    );

    component.formData = { ...validRequest };
    component.saveProduct();

    expect(component.errorMessage).toBe('Unable to save product.');

    errorSpy.mockRestore();
  });

  it('should update an existing product successfully', () => {
    component.openEditForm(testProduct);
    component.formData = { ...validRequest };

    component.saveProduct();

    expect(productService.updateProduct).toHaveBeenCalledWith(
      1,
      { ...validRequest, productName: 'Keyboard' }
    );
    expect(component.saving).toBe(false);
    expect(component.successMessage).toBe('Product updated successfully!');
    expect(component.showForm).toBe(false);
  });

  it('should handle update product error', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    productService.updateProduct.mockReturnValue(
      throwError(() => ({ error: 'Update failed' }))
    );

    component.openEditForm(testProduct);
    component.formData = { ...validRequest };
    component.saveProduct();

    expect(component.saving).toBe(false);
    expect(component.errorMessage).toBe('Update failed');

    errorSpy.mockRestore();
  });

  it('should delete product when user confirms', () => {
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);

    component.deleteProduct(testProduct);

    expect(confirmSpy).toHaveBeenCalled();
    expect(productService.deleteProduct).toHaveBeenCalledWith(1);
    expect(component.successMessage).toBe('Product deleted successfully!');
    expect(component.errorMessage).toBe('');

    confirmSpy.mockRestore();
  });

  it('should not delete product when user cancels', () => {
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(false);

    component.deleteProduct(testProduct);

    expect(productService.deleteProduct).not.toHaveBeenCalled();

    confirmSpy.mockRestore();
  });

  it('should handle delete product error', () => {
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    productService.deleteProduct.mockReturnValue(
      throwError(() => ({ error: 'Cannot delete product' }))
    );

    component.deleteProduct(testProduct);

    expect(component.errorMessage).toBe('Cannot delete product');

    confirmSpy.mockRestore();
    errorSpy.mockRestore();
  });

  it('should use default message when delete error has no server message', () => {
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    productService.deleteProduct.mockReturnValue(
      throwError(() => ({}))
    );

    component.deleteProduct(testProduct);

    expect(component.errorMessage).toBe('Unable to delete product.');

    confirmSpy.mockRestore();
    errorSpy.mockRestore();
  });
});
