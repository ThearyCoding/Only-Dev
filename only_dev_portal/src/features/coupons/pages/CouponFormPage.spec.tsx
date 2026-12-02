import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { CouponFormPage } from './CouponFormPage';

const mockCreate = vi.fn(() => ({ unwrap: () => Promise.resolve({}) }));

vi.mock('@/features/coupons/api/couponsApi', () => ({
  useCreateCouponMutation: () => [mockCreate, { isLoading: false }],
}));

vi.mock('@/features/courses/api/coursesApi', () => ({
  useGetManageCoursesQuery: () => ({
    data: {
      courses: [{ _id: 'c1', title: 'Master Flutter' }],
    },
  }),
}));

describe('CouponFormPage', () => {
  it('submits uppercase promo code and discountPercent', () => {
    render(
      <MemoryRouter>
        <CouponFormPage />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText('Promo Code'), {
      target: { value: 'winter30' },
    });
    fireEvent.change(screen.getByLabelText('Discount (%)'), {
      target: { value: '30' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Create Coupon' }));

    expect(mockCreate).toHaveBeenCalledWith({
      code: 'WINTER30',
      discountPercent: 30,
    });
  });
});
