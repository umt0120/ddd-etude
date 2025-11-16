import { Money } from '../../../src/domain/shared/Money';
import { Quantity } from '../../../src/domain/shared/Quantity';
import { DomainError } from '../../../src/domain/error/DomainError';

describe('Money', () => {
  describe('of', () => {
    it('正の金額でインスタンスを生成できる', () => {
      const money = Money.of(100);
      expect(money.value).toBe(100);
    });

    it('0でインスタンスを生成できる', () => {
      const money = Money.of(0);
      expect(money.value).toBe(0);
    });

    it('負の金額では例外を投げる', () => {
      expect(() => Money.of(-1)).toThrow(DomainError);
      expect(() => Money.of(-1)).toThrow('金額は0以上である必要があります');
    });

    it('小数では例外を投げる', () => {
      expect(() => Money.of(100.5)).toThrow(DomainError);
      expect(() => Money.of(100.5)).toThrow('金額は整数である必要があります');
    });
  });

  describe('add', () => {
    it('加算が正しく動作する', () => {
      const money1 = Money.of(100);
      const money2 = Money.of(50);
      const result = money1.add(money2);

      expect(result.value).toBe(150);
    });

    it('元のインスタンスは変更されない（不変性）', () => {
      const money1 = Money.of(100);
      const money2 = Money.of(50);
      money1.add(money2);

      expect(money1.value).toBe(100); // 変更されていない
    });
  });

  describe('multiply', () => {
    it('乗算が正しく動作する', () => {
      const money = Money.of(100);
      const quantity = Quantity.of(3);
      const result = money.multiply(quantity);

      expect(result.value).toBe(300);
    });
  });

  describe('equals', () => {
    it('同じ値の場合trueを返す', () => {
      const money1 = Money.of(100);
      const money2 = Money.of(100);

      expect(money1.equals(money2)).toBe(true);
    });

    it('異なる値の場合falseを返す', () => {
      const money1 = Money.of(100);
      const money2 = Money.of(200);

      expect(money1.equals(money2)).toBe(false);
    });
  });
});
