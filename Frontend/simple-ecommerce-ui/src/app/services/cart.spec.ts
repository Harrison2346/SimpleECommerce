import { TestBed } from '@angular/core/testing';
import { Cart, CartItem } from './cart';

describe('Cart', () => {
  let service: Cart;

  const product: Omit<CartItem, 'quantity'> = {
    productId: 1,
    name: 'Wireless Mouse',
    price: 500,
    icon: 'mouse'
  };

  beforeEach(() => {
    localStorage.clear();

    TestBed.configureTestingModule({});
    service = TestBed.inject(Cart);
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should return empty cart initially', () => {
    expect(service.getCartItems()).toEqual([]);
  });

  it('should load saved cart from localStorage', () => {
    const savedItems: CartItem[] = [
      { ...product, quantity: 2 }
    ];

    localStorage.setItem(
      'simple_store_cart',
      JSON.stringify(savedItems)
    );

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({});
    service = TestBed.inject(Cart);

    expect(service.getCartItems()).toEqual(savedItems);
  });

  it('should return a copy of cart items', () => {
    service.addToCart(product);

    const items = service.getCartItems();
    items.pop();

    expect(service.getCartItems().length).toBe(1);
  });

  it('should add a new product to cart', () => {
    service.addToCart(product);

    expect(service.getCartItems()).toEqual([
      { ...product, quantity: 1 }
    ]);
  });

  it('should increase quantity when adding existing product', () => {
    service.addToCart(product);
    service.addToCart(product);

    expect(service.getCartItems()[0].quantity).toBe(2);
  });

  it('should update quantity of existing product', () => {
    service.addToCart(product);
    service.updateQuantity(1, 5);

    expect(service.getCartItems()[0].quantity).toBe(5);
  });

  it('should not update quantity when quantity is zero', () => {
    service.addToCart(product);
    service.updateQuantity(1, 0);

    expect(service.getCartItems()[0].quantity).toBe(1);
  });

  it('should not update quantity when quantity is negative', () => {
    service.addToCart(product);
    service.updateQuantity(1, -2);

    expect(service.getCartItems()[0].quantity).toBe(1);
  });

  it('should not change cart when product does not exist during update', () => {
    service.updateQuantity(99, 5);

    expect(service.getCartItems()).toEqual([]);
  });

  it('should remove product from cart', () => {
    service.addToCart(product);
    service.removeFromCart(1);

    expect(service.getCartItems()).toEqual([]);
  });

  it('should calculate total price correctly', () => {
    service.addToCart(product);
    service.updateQuantity(1, 3);

    expect(service.getTotal()).toBe(1500);
  });

  it('should return zero total for empty cart', () => {
    expect(service.getTotal()).toBe(0);
  });

  it('should clear all cart items', () => {
    service.addToCart(product);
    service.clearCart();

    expect(service.getCartItems()).toEqual([]);
    expect(service.getTotal()).toBe(0);
  });

  it('should save cart changes in localStorage', () => {
    service.addToCart(product);

    const savedCart = JSON.parse(
      localStorage.getItem('simple_store_cart')!
    );

    expect(savedCart).toEqual([
      { ...product, quantity: 1 }
    ]);
  });

  it('should remove only the selected product', () => {
    service.addToCart(product);
    service.addToCart({
      ...product,
      productId: 2,
      name: 'Keyboard'
    });

    service.removeFromCart(1);

    expect(service.getCartItems().length).toBe(1);
    expect(service.getCartItems()[0].productId).toBe(2);
  });
});
