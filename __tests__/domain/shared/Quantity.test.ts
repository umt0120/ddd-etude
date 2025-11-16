import { Quantity } from '../../../src/domain/shared/Quantity';
import { DomainError } from '../../../src/domain/error/DomainError';

describe('Quantity', () => {
  describe('of', () => {
    it('有効な数量でインスタンスを生成できる', () => {
      const quantity = Quantity.of(5);
      expect(quantity.value).toBe(5);
    });

    it('最小値（0）でインスタンスを生成できる', () => {
      const quantity = Quantity.of(0);
      expect(quantity.value).toBe(0);
    });

    it('最大値（999）でインスタンスを生成できる', () => {
      const quantity = Quantity.of(999);
      expect(quantity.value).toBe(999);
    });

    it('負の値では例外を投げる', () => {
      expect(() => Quantity.of(-1)).toThrow(DomainError);
    });

    it('1000以上では例外を投げる', () => {
      expect(() => Quantity.of(1000)).toThrow(DomainError);
    });

    it('小数では例外を投げる', () => {
      expect(() => Quantity.of(1.5)).toThrow(DomainError);
    });
  });

  describe('add', () => {
    it('加算が正しく動作する', () => {
      const quantity1 = Quantity.of(5);
      const quantity2 = Quantity.of(3);
      const result = quantity1.add(quantity2);

      expect(result.value).toBe(8);
    });

    it('加算結果が上限を超える場合は例外を投げる', () => {
      const quantity1 = Quantity.of(500);
      const quantity2 = Quantity.of(600);

      expect(() => quantity1.add(quantity2)).toThrow(DomainError);
    });
  });

  describe('subtract', () => {
    it('減算が正しく動作する', () => {
      const quantity1 = Quantity.of(10);
      const quantity2 = Quantity.of(3);
      const result = quantity1.subtract(quantity2);

      expect(result.value).toBe(7);
    });

    it('減算結果が0になる場合は成功する', () => {
      const quantity1 = Quantity.of(5);
      const quantity2 = Quantity.of(5);
      const result = quantity1.subtract(quantity2);

      expect(result.value).toBe(0);
    });

    it('減算結果が下限（0）を下回る場合は例外を投げる', () => {
      const quantity1 = Quantity.of(5);
      const quantity2 = Quantity.of(10);

      expect(() => quantity1.subtract(quantity2)).toThrow(DomainError);
    });
  });

  describe('comparison', () => {
    it('lessThanが正しく動作する', () => {
      const quantity1 = Quantity.of(5);
      const quantity2 = Quantity.of(10);

      expect(quantity1.lessThan(quantity2)).toBe(true);
      expect(quantity2.lessThan(quantity1)).toBe(false);
    });

    it('greaterThanが正しく動作する', () => {
      const quantity1 = Quantity.of(10);
      const quantity2 = Quantity.of(5);

      expect(quantity1.greaterThan(quantity2)).toBe(true);
      expect(quantity2.greaterThan(quantity1)).toBe(false);
    });
  });

  describe('equals', () => {
    it('同じ値の場合trueを返す', () => {
      const quantity1 = Quantity.of(5);
      const quantity2 = Quantity.of(5);

      expect(quantity1.equals(quantity2)).toBe(true);
    });

    it('異なる値の場合falseを返す', () => {
      const quantity1 = Quantity.of(5);
      const quantity2 = Quantity.of(10);

      expect(quantity1.equals(quantity2)).toBe(false);
    });
  });
});
