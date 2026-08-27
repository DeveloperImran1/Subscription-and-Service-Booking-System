"use client";

import React, { useEffect, useState } from "react";
import { ICategory } from "@/types";
import { ManagementTable, Column } from "@/components/table/ManagementTable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { Plus, Edit2, Trash2 } from "lucide-react";
import { clientFetch } from "@/services/clientFetch";

export const dynamic = "force-dynamic";

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<ICategory[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isDialogOpen, setIsDialogOpen] = useState<boolean>(false);
  const [editingCategory, setEditingCategory] = useState<ICategory | null>(null);
  const [formData, setFormData] = useState({ name: "", description: "" });

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    setIsLoading(true);
    try {
      const res = await clientFetch("/categories");
      const data = await res.json();
      if (data.success) setCategories(data.data || []);
    } catch {
      toast.error("Failed to load categories");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return toast.error("Category name is required");

    try {
      const url = editingCategory
        ? `/categories/${editingCategory.id}`
        : "/categories";
      const method = editingCategory ? "PATCH" : "POST";

      const res = await clientFetch(url, {
        method,
        body: JSON.stringify(formData),
      });
      const data = await res.json();

      if (data.success) {
        toast.success(editingCategory ? "Category updated!" : "Category created!");
        setIsDialogOpen(false);
        setEditingCategory(null);
        setFormData({ name: "", description: "" });
        fetchCategories();
      } else {
        toast.error(data.message || "Failed to save category");
      }
    } catch {
      toast.error("Network error");
    }
  };

  const handleDelete = async (cat: ICategory) => {
    if (!confirm(`Are you sure you want to delete "${cat.name}"?`)) return;

    try {
      const res = await clientFetch(`/categories/${cat.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (data.success) {
        toast.success("Category deleted");
        fetchCategories();
      } else {
        toast.error(data.message || "Cannot delete category in use");
      }
    } catch {
      toast.error("Network error");
    }
  };

  const columns: Column<ICategory>[] = [
    { header: "Category Name", accessor: "name", className: "font-bold text-slate-900" },
    { header: "Slug", accessor: "slug", className: "text-slate-500 font-mono text-xs" },
    {
      header: "Description",
      accessor: (row: ICategory) => (
        <span className="text-xs text-slate-600 line-clamp-1 max-w-xs">
          {row.description || "—"}
        </span>
      ),
    },
    {
      header: "Created Date",
      accessor: (row: ICategory) => new Date(row.createdAt).toLocaleDateString(),
      className: "text-xs text-slate-500",
    },
    {
      header: "Actions",
      accessor: (row: ICategory) => (
        <div className="flex items-center justify-end gap-2">
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setEditingCategory(row);
              setFormData({ name: row.name, description: row.description || "" });
              setIsDialogOpen(true);
            }}
            className="h-8 w-8 p-0"
          >
            <Edit2 className="h-4 w-4 text-slate-600" />
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => handleDelete(row)}
            className="h-8 w-8 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ),
      className: "text-right",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            Service Categories
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Organize services into distinct catalog classifications
          </p>
        </div>
        <Button
          onClick={() => {
            setEditingCategory(null);
            setFormData({ name: "", description: "" });
            setIsDialogOpen(true);
          }}
          className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs"
        >
          <Plus className="h-4 w-4 mr-1.5" />
          Add Category
        </Button>
      </div>

      <ManagementTable
        columns={columns}
        data={categories}
        isLoading={isLoading}
        searchKey="name"
        emptyMessage="No categories found. Click 'Add Category' to create one."
      />

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-md p-6 rounded-3xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-slate-900">
              {editingCategory ? "Edit Category" : "Add New Category"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4 pt-2">
            <div className="space-y-1">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Name *
              </label>
              <Input
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g. Electrical & Wiring"
                className="h-10"
                required
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Description
              </label>
              <Input
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Short description of this category"
                className="h-10"
              />
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsDialogOpen(false)}
                className="rounded-xl"
              >
                Cancel
              </Button>
              <Button type="submit" className="rounded-xl bg-blue-600 hover:bg-blue-700 font-bold">
                {editingCategory ? "Update" : "Save"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
