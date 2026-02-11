// controllers/categoryController.js
// Handles category management operations

import Category from "../models/Category.js";
import Campaign from "../models/Campaign.js";
import ActivityLog from "../models/ActivityLog.js";

/**
 * Get all categories
 * GET /api/admin/categories
 */
export const getAllCategories = async (req, res) => {
  try {
    const categories = await Category.find().sort({ name: 1 });
    res.json({ success: true, categories });
  } catch (error) {
    console.error("Error fetching categories:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

/**
 * Create new category
 * POST /api/admin/categories
 */
export const createCategory = async (req, res) => {
  try {
    const { name, description } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: "Category name is required" });
    }

    const existingCategory = await Category.findOne({ name: name.trim() });
    if (existingCategory) {
      return res.status(400).json({ success: false, message: "Category already exists" });
    }

    const newCategory = new Category({
      name: name.trim(),
      description: description || "",
    });

    await newCategory.save();

    // Log activity
    await ActivityLog.create({
      userType: "admin",
      userId: req.body.adminId || "system",
      userName: req.body.adminName || "Admin",
      action: "Category Created",
      details: `Created category: ${name}`,
      resourceType: "category",
      resourceId: newCategory._id.toString(),
    });

    res.json({
      success: true,
      message: "Category created successfully",
      category: newCategory,
    });
  } catch (error) {
    console.error("Error creating category:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

/**
 * Update category
 * PUT /api/admin/categories/:id
 */
export const updateCategory = async (req, res) => {
  try {
    const { name, description, isActive } = req.body;

    const category = await Category.findById(req.params.id);
    if (!category) {
      return res.status(404).json({ success: false, message: "Category not found" });
    }

    if (name && name.trim() !== category.name) {
      const existingCategory = await Category.findOne({ name: name.trim() });
      if (existingCategory) {
        return res.status(400).json({
          success: false,
          message: "Category name already exists",
        });
      }
      category.name = name.trim();
    }

    if (description !== undefined) category.description = description;
    if (isActive !== undefined) category.isActive = isActive;

    await category.save();

    // Log activity
    await ActivityLog.create({
      userType: "admin",
      userId: req.body.adminId || "system",
      userName: req.body.adminName || "Admin",
      action: "Category Updated",
      details: `Updated category: ${category.name}`,
      resourceType: "category",
      resourceId: category._id.toString(),
    });

    res.json({
      success: true,
      message: "Category updated successfully",
      category,
    });
  } catch (error) {
    console.error("Error updating category:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

/**
 * Delete category
 * DELETE /api/admin/categories/:id
 */
export const deleteCategory = async (req, res) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) {
      return res.status(404).json({ success: false, message: "Category not found" });
    }

    // Check if category is used in campaigns
    const campaignsUsingCategory = await Campaign.countDocuments({
      category: category.name,
    });
    if (campaignsUsingCategory > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete category. It is used in ${campaignsUsingCategory} campaign(s).`,
      });
    }

    await Category.findByIdAndDelete(req.params.id);

    // Log activity
    await ActivityLog.create({
      userType: "admin",
      userId: req.body.adminId || "system",
      userName: req.body.adminName || "Admin",
      action: "Category Deleted",
      details: `Deleted category: ${category.name}`,
      resourceType: "category",
      resourceId: category._id.toString(),
    });

    res.json({ success: true, message: "Category deleted successfully" });
  } catch (error) {
    console.error("Error deleting category:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};
