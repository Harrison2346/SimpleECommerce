import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { AuthService } from './auth';
import { CartApiService } from './cart-api';

describe('CartApiService', () => {
  let service: CartApiService;
  let httpMock: HttpTestingController;
  let authService: {
    getUserId: ReturnType<typeof vi.fn>;
    getToken: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    authService = {
      getUserId: vi.fn().mockReturnValue(10),
      getToken: vi.fn().mockReturnValue('test-token')
    };

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: authService }
      ]
    });

    service = TestBed.inject(CartApiService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should add product with default quantity', () => {
    service.addToCart(5).subscribe(response => {
      expect(response).toBe('Product added to cart');
    });

    const req = httpMock.expectOne(
      'http://localhost:5066/api/Cart/10/items?productId=5&quantity=1'
    );

    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({});
    expect(req.request.responseType).toBe('text');

    req.flush('Product added to cart');
  });

  it('should add product with specified quantity', () => {
    service.addToCart(8, 3).subscribe();

    const req = httpMock.expectOne(
      'http://localhost:5066/api/Cart/10/items?productId=8&quantity=3'
    );

    expect(req.request.method).toBe('POST');

    req.flush('Product added to cart');
  });

  it('should throw error when user is not logged in', () => {
    authService.getUserId.mockReturnValue(null);

    expect(() => service.addToCart(5))
      .toThrowError('Please login before adding products to cart.');
  });

  it('should throw error when token is missing', () => {
    authService.getToken.mockReturnValue(null);

    expect(() => service.addToCart(5))
      .toThrowError('Please login before adding products to cart.');
  });
});
