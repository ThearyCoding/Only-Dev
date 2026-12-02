import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { AnnouncementFormPage } from './AnnouncementFormPage';

const mockCreate = vi.fn(() => ({ unwrap: () => Promise.resolve({}) }));

vi.mock('@/features/announcements/api/announcementsApi', () => ({
  useCreateAnnouncementMutation: () => [mockCreate, { isLoading: false }],
}));

vi.mock('@/features/courses/api/coursesApi', () => ({
  useGetManageCoursesQuery: () => ({
    data: {
      courses: [{ _id: 'c1', title: 'Master Flutter' }],
    },
  }),
}));

beforeAll(() => {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

describe('AnnouncementFormPage', () => {
  it('renders announcement form fields including push notification toggle', () => {
    render(
      <MemoryRouter>
        <AnnouncementFormPage />
      </MemoryRouter>,
    );

    expect(screen.getByText('New Course Announcement')).toBeInTheDocument();
    expect(screen.getByLabelText('Title')).toBeInTheDocument();
    expect(screen.getByLabelText('Message')).toBeInTheDocument();
    expect(
      screen.getByLabelText('Send push notification to enrolled students'),
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Title'), {
      target: { value: 'Live Q&A' },
    });
    expect(screen.getByLabelText('Title')).toHaveValue('Live Q&A');
  });
});
