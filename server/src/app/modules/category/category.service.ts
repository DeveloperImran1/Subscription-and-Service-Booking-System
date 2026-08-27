import httpStatus from 'http-status';
import prisma from '../../../shared/prisma';
import ApiError from '../../errors/ApiError';

const createCategory = async (payload: { name: string; description?: string; icon?: string }) => {
  const slug = payload.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');

  const existing = await prisma.category.findFirst({
    where: {
      OR: [{ name: payload.name }, { slug }],
    },
  });

  if (existing) {
    throw new ApiError(httpStatus.CONFLICT, 'Category with this name already exists!');
  }

  return prisma.category.create({
    data: {
      name: payload.name,
      slug,
      description: payload.description,
      icon: payload.icon,
    },
  });
};

const getAllCategories = async () => {
  return prisma.category.findMany({
    include: {
      _count: {
        select: { services: true },
      },
    },
    orderBy: { name: 'asc' },
  });
};

const getCategoryById = async (id: string) => {
  const category = await prisma.category.findUnique({
    where: { id },
    include: {
      services: true,
    },
  });

  if (!category) {
    throw new ApiError(httpStatus.NOT_FOUND, 'Category not found!');
  }

  return category;
};

const updateCategory = async (id: string, payload: { name?: string; description?: string; icon?: string }) => {
  const category = await prisma.category.findUnique({ where: { id } });
  if (!category) {
    throw new ApiError(httpStatus.NOT_FOUND, 'Category not found!');
  }

  let slug = category.slug;
  if (payload.name && payload.name !== category.name) {
    slug = payload.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
  }

  return prisma.category.update({
    where: { id },
    data: {
      ...payload,
      slug,
    },
  });
};

const deleteCategory = async (id: string) => {
  const serviceCount = await prisma.service.count({ where: { categoryId: id } });
  if (serviceCount > 0) {
    throw new ApiError(httpStatus.BAD_REQUEST, 'Cannot delete category with associated services!');
  }

  return prisma.category.delete({ where: { id } });
};

export const CategoryService = {
  createCategory,
  getAllCategories,
  getCategoryById,
  updateCategory,
  deleteCategory,
};
