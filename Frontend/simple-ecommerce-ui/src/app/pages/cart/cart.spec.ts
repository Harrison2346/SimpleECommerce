import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Cart } from './cart';
import { Cart as CartService, CartItem } from '../../services/cart';

describe('Cart', () => {
  let component: Cart;
  let fixture: ComponentFixture<Cart>;
  let cartService: {
    getCartItems: ReturnType<typeof vi.fn>;
    updateQuantity: ReturnType<typeof vi.fn>;
    removeFromCart: ReturnType<typeof vi.fn>;
    getTotal: ReturnType<typeof vi.fn>;
  };

  const testItems: CartItem[] = [
    {
      productId: 1,
      name: 'Wireless Mouse',
      price: 500,
      icon: 'mouse',
      quantity: 2
    },
    {
      productId: 2,
      name: 'Keyboard',
      price: 1000,
      icon: 'keyboard',
      quantity: 1
    }
  ];

  beforeEach(async () => {
    cartService = {
      getCartItems: vi.fn().mockReturnValue([...testItems]),
      updateQuantity: vi.fn(),
      removeFromCart: vi.fn(),
      getTotal: vi.fn().mockReturnValue(2000)
    };

    await TestBed.configureTestingModule({
      imports: [Cart],
      providers: [
        provideRouter([]),
        { provide: CartService, useValue: cartService }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(Cart);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should load cart items on initialization', () => {
    expect(cartService.getCartItems).toHaveBeenCalled();
    expect(component.cartItems).toEqual(testItems);
  });

  it('should load cart items when loadCart is called', () => {
    const updatedItems = [testItems[0]];
    cartService.getCartItems.mockReturnValue(updatedItems);

    component.loadCart();

    expect(component.cartItems).toEqual(updatedItems);
  });

  it('should increase item quantity', () => {
    const item = { ...testItems[0] };

    component.increaseQuantity(item);

    expect(cartService.updateQuantity).toHaveBeenCalledWith(1, 3);
    expect(cartService.getCartItems).toHaveBeenCalledTimes(2);
  });

  it('should decrease item quantity when quantity is greater than one', () => {
    const item = { ...testItems[0], quantity: 2 };

    component.decreaseQuantity(item);

    expect(cartService.updateQuantity).toHaveBeenCalledWith(1, 1);
    expect(cartService.getCartItems).toHaveBeenCalledTimes(2);
  });

  it('should not decrease item quantity below one', () => {
    const item = { ...testItems[0], quantity: 1 };

    component.decreaseQuantity(item);

    expect(cartService.updateQuantity).not.toHaveBeenCalled();
    expect(cartService.getCartItems).toHaveBeenCalledTimes(1);
  });

  it('should remove an item from cart', () => {
    const item = { ...testItems[0] };

    component.removeItem(item);

    expect(cartService.removeFromCart).toHaveBeenCalledWith(1);
    expect(cartService.getCartItems).toHaveBeenCalledTimes(2);
  });

  it('should return total amount from cart service', () => {
    expect(component.totalAmount).toBe(2000);
    expect(cartService.getTotal).toHaveBeenCalled();
  });

  it('should return zero when cart is empty', () => {
    cartService.getTotal.mockReturnValue(0);

    expect(component.totalAmount).toBe(0);
  });

  it('should refresh cart items after increasing quantity', () => {
    const updatedItems = [{ ...testItems[0], quantity: 3 }];
    cartService.getCartItems.mockReturnValue(updatedItems);

    component.increaseQuantity(testItems[0]);

    expect(component.cartItems).toEqual(updatedItems);
  });
});
