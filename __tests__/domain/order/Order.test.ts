import { Order } from '../../../src/domain/order/Order';
import { OrderId } from '../../../src/domain/order/OrderId';
import { Money } from '../../../src/domain/shared/Money';
import { Quantity } from '../../../src/domain/shared/Quantity';
import { DomainError } from '../../../src/domain/error/DomainError';
import { InvalidOrderStateError } from '../../../src/domain/error/InvalidOrderStateError';

describe('Order', () => {
  const productId1 = 'prod-001';
  const productId2 = 'prod-002';

  describe('create', () => {
    it('Draft状態で空の明細を持つ注文を作成できる', () => {
      const orderId = OrderId.generate();
      const order = Order.create(orderId);

      expect(order.id.equals(orderId)).toBe(true);
      expect(order.status.isDraft()).toBe(true);
      expect(order.lines.length).toBe(0);
    });
  });

  describe('addLine', () => {
    it('Draft状態の注文に明細を追加できる', () => {
      const order = Order.create(OrderId.generate());

      order.addLine(productId1, 'Product A', Money.of(100), Quantity.of(2));

      expect(order.lines.length).toBe(1);
      expect(order.lines[0].productId).toBe(productId1);
      expect(order.lines[0].quantity.value).toBe(2);
    });

    it('Placed状態の注文には明細を追加できない', () => {
      const order = Order.create(OrderId.generate());
      order.addLine(productId1, 'Product A', Money.of(100), Quantity.of(2));
      order.place();

      expect(() => {
        order.addLine(productId2, 'Product B', Money.of(200), Quantity.of(1));
      }).toThrow(InvalidOrderStateError);
    });
  });

  describe('removeLine', () => {
    it('Draft状態の注文から明細を削除できる', () => {
      const order = Order.create(OrderId.generate());
      order.addLine(productId1, 'Product A', Money.of(100), Quantity.of(2));
      order.addLine(productId2, 'Product B', Money.of(200), Quantity.of(1));

      order.removeLine(productId1);

      expect(order.lines.length).toBe(1);
      expect(order.lines[0].productId).toBe(productId2);
    });

    it('存在しない商品の明細を削除しようとすると例外を投げる', () => {
      const order = Order.create(OrderId.generate());
      order.addLine(productId1, 'Product A', Money.of(100), Quantity.of(2));

      expect(() => {
        order.removeLine(productId2);
      }).toThrow(DomainError);
    });

    it('Placed状態の注文からは明細を削除できない', () => {
      const order = Order.create(OrderId.generate());
      order.addLine(productId1, 'Product A', Money.of(100), Quantity.of(2));
      order.place();

      expect(() => {
        order.removeLine(productId1);
      }).toThrow(InvalidOrderStateError);
    });
  });

  describe('place', () => {
    it('Draft状態で明細がある注文を確定できる', () => {
      const order = Order.create(OrderId.generate());
      order.addLine(productId1, 'Product A', Money.of(100), Quantity.of(2));

      order.place();

      expect(order.status.isPlaced()).toBe(true);
    });

    it('明細のない注文は確定できない', () => {
      const order = Order.create(OrderId.generate());

      expect(() => {
        order.place();
      }).toThrow(DomainError);
      expect(() => {
        order.place();
      }).toThrow('1つ以上の明細が必要です');
    });

    it('既に確定済みの注文は再確定できない', () => {
      const order = Order.create(OrderId.generate());
      order.addLine(productId1, 'Product A', Money.of(100), Quantity.of(2));
      order.place();

      expect(() => {
        order.place();
      }).toThrow(InvalidOrderStateError);
    });
  });

  describe('totalAmount', () => {
    it('明細がない場合は0を返す', () => {
      const order = Order.create(OrderId.generate());

      expect(order.totalAmount.equals(Money.of(0))).toBe(true);
    });

    it('全明細の小計の合計を返す', () => {
      const order = Order.create(OrderId.generate());
      order.addLine(productId1, 'Product A', Money.of(100), Quantity.of(2)); // 200
      order.addLine(productId2, 'Product B', Money.of(250), Quantity.of(1)); // 250

      expect(order.totalAmount.equals(Money.of(450))).toBe(true);
    });

    it('明細削除後も正しい合計金額を返す', () => {
      const order = Order.create(OrderId.generate());
      order.addLine(productId1, 'Product A', Money.of(100), Quantity.of(2)); // 200
      order.addLine(productId2, 'Product B', Money.of(250), Quantity.of(1)); // 250

      order.removeLine(productId1);

      expect(order.totalAmount.equals(Money.of(250))).toBe(true);
    });
  });
});
