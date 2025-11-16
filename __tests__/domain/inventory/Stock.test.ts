import { Stock } from '../../../src/domain/inventory/Stock';
import { ProductId } from '../../../src/domain/inventory/ProductId';
import { OrderId } from '../../../src/domain/order/OrderId';
import { Quantity } from '../../../src/domain/shared/Quantity';
import { DomainError } from '../../../src/domain/error/DomainError';
import { InsufficientStockError } from '../../../src/domain/error/InsufficientStockError';

describe('Stock', () => {
  const productId = ProductId.generate();
  const orderId1 = OrderId.generate();
  const orderId2 = OrderId.generate();

  describe('create', () => {
    it('在庫を作成できる', () => {
      const stock = Stock.create(productId, Quantity.of(10));

      expect(stock.productId.equals(productId)).toBe(true);
      expect(stock.quantity.equals(Quantity.of(10))).toBe(true);
      expect(stock.availableQuantity.equals(Quantity.of(10))).toBe(true);
    });
  });

  describe('reserve', () => {
    it('十分な在庫があれば確保できる', () => {
      const stock = Stock.create(productId, Quantity.of(10));

      stock.reserve(orderId1, Quantity.of(3));

      expect(stock.availableQuantity.equals(Quantity.of(7))).toBe(true);
      expect(stock.reservations.length).toBe(1);
    });

    it('複数の注文で確保できる', () => {
      const stock = Stock.create(productId, Quantity.of(10));

      stock.reserve(orderId1, Quantity.of(3));
      stock.reserve(orderId2, Quantity.of(4));

      expect(stock.availableQuantity.equals(Quantity.of(3))).toBe(true);
      expect(stock.reservations.length).toBe(2);
    });

    it('在庫不足の場合は例外を投げる', () => {
      const stock = Stock.create(productId, Quantity.of(2));

      expect(() => {
        stock.reserve(orderId1, Quantity.of(5));
      }).toThrow(InsufficientStockError);
    });

    it('同一注文への二重確保はできない', () => {
      const stock = Stock.create(productId, Quantity.of(10));
      stock.reserve(orderId1, Quantity.of(3));

      expect(() => {
        stock.reserve(orderId1, Quantity.of(2));
      }).toThrow(DomainError);
      expect(() => {
        stock.reserve(orderId1, Quantity.of(2));
      }).toThrow('既に確保されています');
    });

    it('全在庫を確保できる', () => {
      const stock = Stock.create(productId, Quantity.of(5));

      stock.reserve(orderId1, Quantity.of(5));

      expect(stock.availableQuantity.equals(Quantity.of(0))).toBe(true);
    });
  });

  describe('release', () => {
    it('確保を解放できる', () => {
      const stock = Stock.create(productId, Quantity.of(10));
      stock.reserve(orderId1, Quantity.of(3));

      stock.release(orderId1);

      expect(stock.availableQuantity.equals(Quantity.of(10))).toBe(true);
      expect(stock.reservations.length).toBe(0);
    });

    it('存在しない注文の確保を解放しようとすると例外を投げる', () => {
      const stock = Stock.create(productId, Quantity.of(10));

      expect(() => {
        stock.release(orderId1);
      }).toThrow(DomainError);
    });
  });

  describe('replenish', () => {
    it('在庫を補充できる', () => {
      const stock = Stock.create(productId, Quantity.of(5));

      stock.replenish(Quantity.of(10));

      expect(stock.quantity.equals(Quantity.of(15))).toBe(true);
      expect(stock.availableQuantity.equals(Quantity.of(15))).toBe(true);
    });

    it('確保がある状態で補充すると利用可能数量が増える', () => {
      const stock = Stock.create(productId, Quantity.of(10));
      stock.reserve(orderId1, Quantity.of(3));

      stock.replenish(Quantity.of(5));

      expect(stock.quantity.equals(Quantity.of(15))).toBe(true);
      expect(stock.availableQuantity.equals(Quantity.of(12))).toBe(true);
    });
  });

  describe('getReservationFor', () => {
    it('指定した注文の確保を取得できる', () => {
      const stock = Stock.create(productId, Quantity.of(10));
      stock.reserve(orderId1, Quantity.of(3));

      const reservation = stock.getReservationFor(orderId1);

      expect(reservation).not.toBeNull();
      expect(reservation?.quantity.equals(Quantity.of(3))).toBe(true);
    });

    it('存在しない注文の確保を取得するとnullを返す', () => {
      const stock = Stock.create(productId, Quantity.of(10));

      const reservation = stock.getReservationFor(orderId1);

      expect(reservation).toBeNull();
    });
  });
});
