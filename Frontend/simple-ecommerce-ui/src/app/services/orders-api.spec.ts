import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { AuthService } from './auth';
import {
  CreateOrderRequest,
  OrdersApiService
} from './orders-api';

describe('OrdersApiService', () => {
  let service: OrdersApiService;
  let httpMock: HttpTestingController;
  let authService: {
    getUserId: ReturnType<typeof vi.fn>;
    getToken: ReturnType<typeof vi.fn>;
    getUserRole: ReturnType<typeof vi.fn>;
  };

  const orderRequest: CreateOrderRequest = {
    fullName: 'Test Customer',
    email: 'customer@gmail.com',
    deliveryAddress: 'Test Street, Chennai',
    phoneNumber: '9876543210',
    paymentMethod: 'UPI'
  };

  const orders = [
    {
      orderId: 1,
      userId: 10,
      fullName: 'Test Customer',
      email: 'customer@gmail.com',
      deliveryAddress: 'Test Street, Chennai',
      phoneNumber: '9876543210',
      orderDate: '2026-12-12',
      orderStatus: 'Confirmed',
      totalAmount: 1500,
      orderItems: [],
      payments: []
    }
  ];

  beforeEach(() => {
    authService = {
      getUserId: vi.fn().mockReturnValue(10),
      getToken: vi.fn().mockReturnValue('test-token'),
      getUserRole: vi.fn().mockReturnValue('Customer')
    };

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: authService }
      ]
    });

    service = TestBed.inject(OrdersApiService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should place an order', () => {
    const response = { message: 'Order placed successfully' };

    service.placeOrder(orderRequest).subscribe(result => {
      expect(result).toEqual(response);
    });

    const req = httpMock.expectOne(
      'http://localhost:5066/api/Orders?userId=10'
    );

    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(orderRequest);

    req.flush(response);
  });

  it('should throw error when placing order without user ID', () => {
    authService.getUserId.mockReturnValue(null);

    expect(() => service.placeOrder(orderRequest))
      .toThrowError('Please login before placing an order.');
  });

  it('should throw error when placing order without token', () => {
    authService.getToken.mockReturnValue(null);

    expect(() => service.placeOrder(orderRequest))
      .toThrowError('Please login before placing an order.');
  });

  it('should get current user orders', () => {
    service.getMyOrders().subscribe(result => {
      expect(result).toEqual(orders);
    });

    const req = httpMock.expectOne(
      'http://localhost:5066/api/Orders/10'
    );

    expect(req.request.method).toBe('GET');
    req.flush(orders);
  });

  it('should throw error when getting orders without user ID', () => {
    authService.getUserId.mockReturnValue(null);

    expect(() => service.getMyOrders())
      .toThrowError('Please login to view your orders.');
  });

  it('should throw error when getting orders without token', () => {
    authService.getToken.mockReturnValue(null);

    expect(() => service.getMyOrders())
      .toThrowError('Please login to view your orders.');
  });

  it('should get all orders for Admin', () => {
    authService.getUserRole.mockReturnValue('Admin');

    service.getAllOrders().subscribe(result => {
      expect(result).toEqual(orders);
    });

    const req = httpMock.expectOne(
      'http://localhost:5066/api/Orders/admin/all'
    );

    expect(req.request.method).toBe('GET');
    req.flush(orders);
  });

  it('should throw error when non-admin gets all orders', () => {
    authService.getUserRole.mockReturnValue('Customer');

    expect(() => service.getAllOrders())
      .toThrowError('Only Admin can view all customer orders.');
  });
});
