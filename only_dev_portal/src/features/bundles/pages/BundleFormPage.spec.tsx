import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { BundleFormPage } from './BundleFormPage';

globalThis.ResizeObserver = class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
};

const mockCreate = vi.fn(() => ({ unwrap: () => Promise.resolve({}) }));
const mockUpdate = vi.fn(() => ({ unwrap: () => Promise.resolve({}) }));

const MOCK_BUNDLE = {
  _id: 'b1',
  title: 'Full-Stack Mobile Track',
  description: 'Flutter + NestJS',
  price: 79,
  discount_percent: 25,
  is_published: true,
  created_at: '2026-12-03T00:00:00.000Z',
  course_ids: [{ _id: 'c1', title: 'Master Flutter' }],
};

const MOCK_COURSES = {
  courses: [
    { _id: 'c1', title: 'Master Flutter' },
    { _id: 'c2', title: 'Modern NestJS' },
  ],
};

vi.mock('@/features/bundles/api/bundlesApi', () => ({
  useGetBundleByIdQuery: (_id: string, opts?: { skip?: boolean }) => ({
    data: opts?.skip ? undefined : MOCK_BUNDLE,
  }),
  useCreateBundleMutation: () => [mockCreate, { isLoading: false }],
  useUpdateBundleMutation: () => [mockUpdate, { isLoading: false }],
}));

vi.mock('@/features/courses/api/coursesApi', () => ({
  useGetManageCoursesQuery: () => ({
    data: MOCK_COURSES,
  }),
}));

describe('BundleFormPage', () => {
  it('pre-fills bundle fields in edit mode and submits updateBundle', () => {
    render(
      <MemoryRouter initialEntries={['/bundles/b1/edit']}>
        <Routes>
          <Route path="/bundles/:id/edit" element={<BundleFormPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText('Edit Course Bundle')).toBeInTheDocument();
    expect(screen.getByLabelText('Title')).toHaveValue('Full-Stack Mobile Track');
    expect(screen.getByLabelText('Bundle Price (USD)')).toHaveValue(79);

    fireEvent.change(screen.getByLabelText('Title'), {
      target: { value: 'Full-Stack Mobile Mastery' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));

    expect(mockUpdate).toHaveBeenCalledWith({
      id: 'b1',
      body: {
        title: 'Full-Stack Mobile Mastery',
        description: 'Flutter + NestJS',
        courseIds: ['c1'],
        price: 79,
        discountPercent: 25,
      },
    });
  });
});
