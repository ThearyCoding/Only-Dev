import type { ColumnDef } from '@tanstack/react-table';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DataTable } from '@/components/shared/DataTable';

interface RowItem {
  id: string;
  name: string;
}

const columns: ColumnDef<RowItem>[] = [
  { accessorKey: 'name', header: 'Name' },
];

describe('DataTable', () => {
  it('renders rows and filters client-side by search input', () => {
    render(
      <DataTable
        columns={columns}
        data={[
          { id: '1', name: 'Flutter Architecture' },
          { id: '2', name: 'NestJS Microservices' },
        ]}
        searchPlaceholder="Search items..."
      />,
    );

    expect(screen.getByText('Flutter Architecture')).toBeInTheDocument();
    expect(screen.getByText('NestJS Microservices')).toBeInTheDocument();

    const searchInput = screen.getByPlaceholderText('Search items...');
    fireEvent.change(searchInput, { target: { value: 'NestJS' } });

    expect(screen.queryByText('Flutter Architecture')).not.toBeInTheDocument();
    expect(screen.getByText('NestJS Microservices')).toBeInTheDocument();
  });

  it('renders emptyMessage when data is empty', () => {
    render(<DataTable columns={columns} data={[]} emptyMessage="Nothing here" />);
    expect(screen.getByText('Nothing here')).toBeInTheDocument();
  });
});
