// validationUtils.test.js - 数据验证工具测试
import validationUtils from './validationUtils';

describe('validationUtils', () => {
  describe('isNotEmptyString', () => {
    it('should return true for non-empty strings', () => {
      expect(validationUtils.isNotEmptyString('test')).toBe(true);
      expect(validationUtils.isNotEmptyString('  test  ')).toBe(true);
    });

    it('should return false for empty strings, null, or undefined', () => {
      expect(validationUtils.isNotEmptyString('')).toBe(false);
      expect(validationUtils.isNotEmptyString(null)).toBe(false);
      expect(validationUtils.isNotEmptyString(undefined)).toBe(false);
      expect(validationUtils.isNotEmptyString('   ')).toBe(false);
    });
  });

  describe('isNumber', () => {
    it('should return true for valid numbers', () => {
      expect(validationUtils.isNumber(123)).toBe(true);
      expect(validationUtils.isNumber('123')).toBe(true);
      expect(validationUtils.isNumber(123.45)).toBe(true);
      expect(validationUtils.isNumber('123.45')).toBe(true);
    });

    it('should return false for invalid numbers', () => {
      expect(validationUtils.isNumber('abc')).toBe(false);
      expect(validationUtils.isNumber(null)).toBe(false);
      expect(validationUtils.isNumber(undefined)).toBe(false);
      expect(validationUtils.isNumber({})).toBe(false);
    });
  });

  describe('isPositiveInteger', () => {
    it('should return true for positive integers', () => {
      expect(validationUtils.isPositiveInteger(123)).toBe(true);
    });

    it('should return false for non-integers, zero, negative numbers, or invalid inputs', () => {
      expect(validationUtils.isPositiveInteger(0)).toBe(false);
      expect(validationUtils.isPositiveInteger(-10)).toBe(false);
      expect(validationUtils.isPositiveInteger(0.5)).toBe(false);
      expect(validationUtils.isPositiveInteger('abc')).toBe(false);
      expect(validationUtils.isPositiveInteger(null)).toBe(false);
    });
  });

  describe('isNonNegativeNumber', () => {
    it('should return true for non-negative numbers', () => {
      expect(validationUtils.isNonNegativeNumber(0)).toBe(true);
      expect(validationUtils.isNonNegativeNumber(123)).toBe(true);
      expect(validationUtils.isNonNegativeNumber(123.45)).toBe(true);
    });

    it('should return false for negative numbers or invalid inputs', () => {
      expect(validationUtils.isNonNegativeNumber(-10)).toBe(false);
      expect(validationUtils.isNonNegativeNumber('-0.5')).toBe(false);
      expect(validationUtils.isNonNegativeNumber('abc')).toBe(false);
      expect(validationUtils.isNonNegativeNumber(null)).toBe(false);
    });
  });

  describe('validateOrder', () => {
    const validOrder = {
      id: '1',
      customerName: '张三',
      specification: '200g',
      selectedTastes: [
        { id: 't1', name: '原味', cost: 0.03, weight: 100 },
        { id: 't2', name: '草莓味', cost: 0.04, weight: 100 }
      ],
      price: 25,
      totalCost: 15,
      profit: 10,
      profitRate: 40,
      isShipping: false,
      isFamilyBox: false,
      createdAt: new Date().toISOString(),
      totalWeight: 200
    };

    it('should return valid for a complete order', () => {
      const result = validationUtils.validateOrder(validOrder);
      expect(result.isValid).toBe(true);
      expect(result.errors).toEqual([]);
    });

    it('should return invalid when customerName is missing', () => {
      const invalidOrder = { ...validOrder, customerName: '' };
      const result = validationUtils.validateOrder(invalidOrder);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('客户姓名不能为空');
    });

    it('should return invalid when specification is missing', () => {
      const invalidOrder = { ...validOrder, specification: '' };
      const result = validationUtils.validateOrder(invalidOrder);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('包装规格不能为空');
    });

    it('should return invalid when selectedTastes is empty', () => {
      const invalidOrder = { ...validOrder, selectedTastes: [] };
      const result = validationUtils.validateOrder(invalidOrder);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('至少选择一个口味');
    });

    it('should return invalid when price is not a valid number', () => {
      const invalidOrder = { ...validOrder, price: 'abc' };
      const result = validationUtils.validateOrder(invalidOrder);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('售价必须是一个正数');
    });

    it('should return invalid when price is negative', () => {
      const invalidOrder = { ...validOrder, price: -10 };
      const result = validationUtils.validateOrder(invalidOrder);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('售价必须是一个正数');
    });

    it('should return invalid when totalWeight is not a valid number', () => {
      const invalidOrder = { ...validOrder, totalWeight: 'abc' };
      const result = validationUtils.validateOrder(invalidOrder);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('总重量必须是一个正数');
    });
  });

  describe('validateTaste', () => {
    const validTaste = {
      id: 't1',
      name: '原味',
      cost: 0.03,
      weight: 100
    };

    it('should return valid for a complete taste', () => {
      const result = validationUtils.validateTaste(validTaste);
      expect(result.isValid).toBe(true);
      expect(result.errors).toEqual([]);
    });

    it('should return invalid when name is missing', () => {
      const invalidTaste = { ...validTaste, name: '' };
      const result = validationUtils.validateTaste(invalidTaste);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('口味名称不能为空');
    });

    it('should return invalid when cost is not a valid number', () => {
      const invalidTaste = { ...validTaste, cost: 'abc' };
      const result = validationUtils.validateTaste(invalidTaste);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('成本价必须是非负数');
    });

    it('should return invalid when cost is negative', () => {
      const invalidTaste = { ...validTaste, cost: -0.01 };
      const result = validationUtils.validateTaste(invalidTaste);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('成本价必须是非负数');
    });
  });

  describe('validateSpecification', () => {
    const validSpec = {
      name: '200g',
      weight: 200
    };

    it('should return valid for a complete specification', () => {
      const result = validationUtils.validateSpecification(validSpec);
      expect(result.isValid).toBe(true);
      expect(result.errors).toEqual([]);
    });

    it('should return invalid when name is missing', () => {
      const invalidSpec = { ...validSpec, name: '' };
      const result = validationUtils.validateSpecification(invalidSpec);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('规格名称不能为空');
    });
  });
});
