import type { ColumnDef } from '@tanstack/react-table';
import { MoreHorizontal, Pencil, Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { DataTable } from '@/components/shared/DataTable';
import { PageHeader } from '@/components/shared/PageHeader';
import { PermissionGate } from '@/components/shared/PermissionGate';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  useDeleteCategoryMutation,
  useGetManageCategoriesQuery,
} from '@/features/categories/api/categoriesApi';
import { CategoryFormDialog } from '@/features/categories/components/CategoryFormDialog';
import type { Category } from '@/features/categories/types';
import { PERMISSIONS } from '@/lib/permissions';

export function CategoriesListPage() {
  const { data: categories = [], isLoading } = useGetManageCategoriesQuery();
  const [deleteCategory, { isLoading: isDeleting }] = useDeleteCategoryMutation();

  const [formOpen, setFormOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [deletingCategory, setDeletingCategory] = useState<Category | null>(null);

  const handleConfirmDelete = async () => {
    if (!deletingCategory) return;
    try {
      await deleteCategory(deletingCategory._id).unwrap();
      toast.success(`Deleted category "${deletingCategory.title}"`);
      setDeletingCategory(null);
    } catch (err) {
      const message =
        (err as { data?: { message?: string } })?.data?.message || 'Failed to delete category';
      toast.error(message);
    }
  };

  const columns = useMemo<ColumnDef<Category>[]>(
    () => [
      {
        accessorKey: 'title',
        header: 'Category',
        cell: ({ row }) => {
          const cat = row.original;
          return (
            <div className="flex items-center gap-3">
              {cat.image_url && (
                <img
                  src={cat.image_url}
                  alt={cat.title}
                  className="h-9 w-9 rounded object-cover border bg-muted shrink-0"
                />
              )}
              <div>
                <div className="font-medium">{cat.title}</div>
                <div className="text-xs text-muted-foreground">{cat.slug}</div>
              </div>
            </div>
          );
        },
      },
      {
        accessorKey: 'order',
        header: 'Order',
        cell: ({ row }) => <span className="text-sm">{row.original.order}</span>,
      },
      {
        accessorKey: 'is_active',
        header: 'Status',
        cell: ({ row }) => (
          <StatusBadge status={row.original.is_active ? 'active' : 'draft'} />
        ),
      },
      {
        id: 'actions',
        header: '',
        cell: ({ row }) => {
          const cat = row.original;
          return (
            <PermissionGate permission={PERMISSIONS.COURSES_PUBLISH}>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" aria-label="Category actions">
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem
                    onClick={() => {
                      setEditingCategory(cat);
                      setFormOpen(true);
                    }}
                  >
                    <Pencil className="h-4 w-4" />
                    Edit category
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => setDeletingCategory(cat)}
                    className="text-destructive focus:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                    Delete category
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </PermissionGate>
          );
        },
      },
    ],
    [],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Categories"
        description="Manage course categories shown in the catalog and course editor."
        actionPermission={PERMISSIONS.COURSES_PUBLISH}
        action={
          <Button
            onClick={() => {
              setEditingCategory(null);
              setFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Create Category
          </Button>
        }
      />

      <DataTable
        columns={columns}
        data={categories}
        isLoading={isLoading}
        searchPlaceholder="Filter categories..."
        emptyMessage="No categories found."
      />

      <CategoryFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        category={editingCategory}
      />

      <ConfirmDialog
        open={Boolean(deletingCategory)}
        onOpenChange={(open) => !open && setDeletingCategory(null)}
        title="Delete Category"
        description={`Are you sure you want to delete "${deletingCategory?.title}"?`}
        confirmLabel="Delete Category"
        isLoading={isDeleting}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
