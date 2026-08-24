import type { Request, Response } from "express";
import { z } from "zod";
import { prisma } from "../../config/prisma";
import { AppError } from "../../middleware/errorHandler";

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export async function adminGetProduct(req: Request, res: Response) {
  const product = await prisma.product.findUnique({ where: { id: req.params.id } });
  if (!product) throw new AppError("Product not found", 404);
  res.json({ product });
}

export async function adminListProducts(req: Request, res: Response) {
  const page = Number(req.query.page ?? 1);
  const limit = Number(req.query.limit ?? 20);
  const q = typeof req.query.q === "string" ? req.query.q : undefined;

  const where = q ? { name: { contains: q, mode: "insensitive" as const } } : {};

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      include: { category: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.product.count({ where }),
  ]);

  res.json({ products, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
}

export const productInputSchema = z.object({
  name: z.string().min(2),
  slug: z.string().min(2).optional(),
  description: z.string().optional(),
  price: z.number().int().min(0),
  discountPrice: z.number().int().min(0).optional(),
  stock: z.number().int().min(0).default(0),
  images: z.array(z.string()).default([]),
  categoryId: z.string(),
  isFeatured: z.boolean().default(false),
  isActive: z.boolean().default(true),
});

export async function adminCreateProduct(req: Request, res: Response) {
  const data = req.body as z.infer<typeof productInputSchema>;
  const slug = data.slug ? slugify(data.slug) : slugify(data.name);

  const product = await prisma.product.create({ data: { ...data, slug } });
  res.status(201).json({ product });
}

export async function adminUpdateProduct(req: Request, res: Response) {
  const data = req.body as Partial<z.infer<typeof productInputSchema>>;
  const product = await prisma.product
    .update({
      where: { id: req.params.id },
      data: { ...data, ...(data.slug ? { slug: slugify(data.slug) } : {}) },
    })
    .catch(() => null);
  if (!product) throw new AppError("Product not found", 404);
  res.json({ product });
}

// Soft delete: keeps historical OrderItem rows intact and simply hides
// the product from the storefront.
export async function adminDeleteProduct(req: Request, res: Response) {
  const product = await prisma.product
    .update({ where: { id: req.params.id }, data: { isActive: false } })
    .catch(() => null);
  if (!product) throw new AppError("Product not found", 404);
  res.json({ message: "Product deactivated" });
}
