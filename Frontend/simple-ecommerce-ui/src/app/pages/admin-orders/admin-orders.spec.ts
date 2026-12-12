import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';

import { AdminOrders } from './admin-orders';
import { OrdersApiService } from '../../services/orders-api';

describe('AdminOrders', () => {
  let component: AdminOrders;
  let fixture: ComponentFixture<AdminOrders>;
  let ordersApi: {
    getAllOrders: ReturnType<typeof vi.fn>;
  };

  const testOrders = [
    {
      orderId: 1,
      userId: 2,
      totalAmount: 1500,
      status: 'Confirmed'
    },
    {
      orderId: 2,
      userId: 3,
      totalAmount: 2500,
      status: 'Pending'
    }
  ];

  beforeEach(async () => {
    ordersApi = {
      getAllOrders: vi.fn().mockReturnValue(of(testOrders))
    };

    await TestBed.configureTestingModule({
      imports: [AdminOrders],
      providers: [
        provideRouter([]),
        {
          provide: OrdersApiService,
          useValue: ordersApi
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(AdminOrders);
    component = fixture.componentInstance;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should create', () => {
    fixture.detectChanges();

    expect(component).toBeTruthy();
  });

  it('should load orders on initialization', () => {
    fixture.detectChanges();

    expect(ordersApi.getAllOrders).toHaveBeenCalledTimes(1);
    expect(component.orders).toEqual(testOrders);
    expect(component.loading).toBe(false);
    expect(component.errorMessage).toBe('');
  });

  it('should handle empty orders response', () => {
    ordersApi.getAllOrders.mockReturnValue(of([]));

    fixture.detectChanges();

    expect(component.orders).toEqual([]);
    expect(component.loading).toBe(false);
    expect(component.errorMessage).toBe('');
  });

  it('should handle API loading error', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    ordersApi.getAllOrders.mockReturnValue(
      throwError(() => new Error('Server error'))
    );

    fixture.detectChanges();

    expect(component.orders).toEqual([]);
    expect(component.loading).toBe(false);
    expect(component.errorMessage).toBe(
      'Orders load panna mudiyala. Please try again.'
    );
  });

  it('should set loading true and clear previous error when loading again', () => {
    fixture.detectChanges();

    component.errorMessage = 'Previous error';
    component.loading = false;

    ordersApi.getAllOrders.mockReturnValue(of(testOrders));

    component.loadOrders();

    expect(component.loading).toBe(false);
    expect(component.errorMessage).toBe('');
    expect(component.orders).toEqual(testOrders);
    expect(ordersApi.getAllOrders).toHaveBeenCalledTimes(2);
  });

  it('should replace existing orders with newly loaded orders', () => {
    fixture.detectChanges();

    const updatedOrders = [
      {
        orderId: 3,
        userId: 4,
        totalAmount: 3000,
        status: 'Delivered'
      }
    ];

    ordersApi.getAllOrders.mockReturnValue(of(updatedOrders));

    component.loadOrders();

    expect(component.orders).toEqual(updatedOrders);
  });

  it('should clear previous orders when API returns an error', () => {
    fixture.detectChanges();

    vi.spyOn(console, 'error').mockImplementation(() => {});
    ordersApi.getAllOrders.mockReturnValue(
      throwError(() => new Error('Network error'))
    );

    component.loadOrders();

    expect(component.loading).toBe(false);
    expect(component.errorMessage).toBe(
      'Orders load panna mudiyala. Please try again.'
    );
  });
});
