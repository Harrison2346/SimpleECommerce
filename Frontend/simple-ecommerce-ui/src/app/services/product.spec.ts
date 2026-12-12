import { TestBed } from '@angular/core/testing';
import {
  provideHttpClient,
  withInterceptors
} from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';

import { ProductService, ProductRequest } from './product';
import { AuthService } from './auth';
import { authInterceptor } from '../interceptors/auth.interceptor';

describe('ProductService', () => {
  let service: ProductService;
  let httpMock: HttpTestingController;

  const apiUrl = 'http://localhost:5066/api/Products';

  const mockProduct: ProductRequest = {
    productName: 'Test Product',
    description: 'Test description',
    price: 499,
    categoryId: 1,
    imageUrl: '/uploads/test.png'
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(
          withInterceptors([authInterceptor])
        ),
        provideHttpClientTesting(),
        ProductService,
        {
          provide: AuthService,
          useValue: {
            getToken: () => 'test-token'
          }
        }
      ]
    });

    service = TestBed.inject(ProductService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should get all products and attach JWT token', () => {
    const products = [
      {
        productId: 1,
        productName: 'Test Product',
        price: 499,
        categoryId: 1
      }
    ];

    service.getProducts().subscribe(result => {
      expect(result.length).toBe(1);
      expect(result[0].productName).toBe('Test Product');
    });

    const request = httpMock.expectOne(apiUrl);

    expect(request.request.method).toBe('GET');
    expect(request.request.headers.get('Authorization')).toBe('Bearer test-token');

    request.flush(products);
  });

  it('should add a product', () => {
    service.addProduct(mockProduct).subscribe(result => {
      expect(result.productName).toBe('Test Product');
    });

    const request = httpMock.expectOne(apiUrl);

    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(mockProduct);

    request.flush({ productId: 1, ...mockProduct });
  });

  it('should update a product', () => {
    service.updateProduct(1, mockProduct).subscribe();

    const request = httpMock.expectOne(`${apiUrl}/1`);

    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual(mockProduct);

    request.flush(null);
  });

  it('should delete a product', () => {
    service.deleteProduct(1).subscribe();

    const request = httpMock.expectOne(`${apiUrl}/1`);

    expect(request.request.method).toBe('DELETE');

    request.flush(null);
  });

  it('should upload a product image with JWT token', () => {
    const file = new File(['test image'], 'test.png', {
      type: 'image/png'
    });

    service.uploadProductImage(file).subscribe(result => {
      expect(result.imageUrl).toBe('/uploads/test.png');
    });

    const request = httpMock.expectOne(`${apiUrl}/upload-image`);

    expect(request.request.method).toBe('POST');
    expect(request.request.body instanceof FormData).toBe(true);
    expect(request.request.headers.get('Authorization')).toBe('Bearer test-token');

    request.flush({ imageUrl: '/uploads/test.png' });
  });
  it('should search products with all supplied filters and pagination', () => {
    const searchRequest = {
      searchTerm: 'Mouse',
      categoryId: 1,
      minPrice: 100,
      maxPrice: 1000,
      sortBy: 'price',
      sortOrder: 'asc',
      pageNumber: 2,
      pageSize: 10
    };

    service.searchProducts(searchRequest).subscribe(result => {
      expect(result.items.length).toBe(1);
      expect(result.totalRecords).toBe(1);
    });

    const request = httpMock.expectOne(req =>
      req.url === `${apiUrl}/search`
    );

    expect(request.request.method).toBe('GET');
    expect(request.request.params.get('searchTerm')).toBe('Mouse');
    expect(request.request.params.get('categoryId')).toBe('1');
    expect(request.request.params.get('minPrice')).toBe('100');
    expect(request.request.params.get('maxPrice')).toBe('1000');
    expect(request.request.params.get('sortBy')).toBe('price');
    expect(request.request.params.get('sortOrder')).toBe('asc');
    expect(request.request.params.get('pageNumber')).toBe('2');
    expect(request.request.params.get('pageSize')).toBe('10');

    request.flush({
      items: [{ productId: 1, productName: 'Mouse' }],
      totalRecords: 1,
      pageNumber: 2,
      pageSize: 10,
      totalPages: 1
    });
  });

  it('should exclude empty and undefined search parameters', () => {
    service.searchProducts({
      searchTerm: '',
      categoryId: undefined,
      minPrice: 100
    }).subscribe();

    const request = httpMock.expectOne(req =>
      req.url === `${apiUrl}/search`
    );

    expect(request.request.params.has('searchTerm')).toBe(false);
    expect(request.request.params.has('categoryId')).toBe(false);
    expect(request.request.params.get('minPrice')).toBe('100');

    request.flush({
      items: [],
      totalRecords: 0,
      pageNumber: 1,
      pageSize: 10,
      totalPages: 0
    });
  });
});
