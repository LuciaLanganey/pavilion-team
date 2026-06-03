import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

const vendorContact = v.object({
  _id: v.id("users"),
  name: v.string(),
  email: v.string(),
  avatarUrl: v.optional(v.string()),
  role: v.optional(v.string()),
  location: v.optional(v.string()),
  bio: v.optional(v.string()),
  phone: v.optional(v.string()),
  website: v.optional(v.string()),
  responseTime: v.optional(v.string()),
  companyName: v.optional(v.string()),
  companyDescription: v.optional(v.string()),
});

const vendorSummary = v.object({
  _id: v.id("vendors"),
  _creationTime: v.number(),
  name: v.string(),
  slug: v.string(),
  activeContractCount: v.optional(v.number()),
  location: v.optional(v.string()),
  specialties: v.optional(v.array(v.string())),
  description: v.optional(v.string()),
  responseTimeSummary: v.optional(v.string()),
  offersGovernmentPricing: v.optional(v.boolean()),
  supplierPageUrl: v.optional(v.string()),
  requestShortId: v.optional(v.string()),
  requestId: v.optional(v.string()),
  searchQuery: v.optional(v.string()),
  zipCode: v.optional(v.string()),
  pageNavigationSource: v.optional(v.string()),
  contacts: v.array(vendorContact),
});

const DEMO_VENDORS = [
  {
    name: "Office Depot",
    slug: "office-depot",
    activeContractCount: 142,
    location: "Boca Raton, FL (nationwide fulfillment)",
    specialties: [
      "Office supplies",
      "School supplies",
      "Technology",
      "Furniture",
      "Facilities maintenance",
    ],
    description:
      "National retailer with cooperative purchasing programs for education and public sector, including classroom essentials, printers, and workspace furniture.",
    responseTimeSummary: "Typically responds within 1 business day",
    offersGovernmentPricing: true,
  },
  {
    name: "Global Industrial",
    slug: "global-industrial",
    activeContractCount: 89,
    location: "Port Washington, NY",
    specialties: [
      "Material handling",
      "Storage and shelving",
      "Safety equipment",
      "Maintenance and repair",
      "Janitorial supplies",
    ],
    description:
      "Industrial supply partner focused on warehouses, schools, and municipal facilities with volume pricing on MRO and safety categories.",
    responseTimeSummary: "Usually within 24–48 hours",
    offersGovernmentPricing: true,
  },
  {
    name: "Demco",
    slug: "demco",
    activeContractCount: 56,
    location: "Madison, WI",
    specialties: [
      "Library supplies",
      "School supplies",
      "STEM and makerspace",
      "Learning furniture",
      "Early childhood",
    ],
    description:
      "Education-focused supplier serving libraries and K–12 with curriculum support, learning environments, and literacy programs.",
    responseTimeSummary: "Often same-day on active bids",
    offersGovernmentPricing: true,
  },
];

export const getAll = query({
  args: {},
  returns: v.array(vendorSummary),
  handler: async (ctx) => {
    const vendors = await ctx.db.query("vendors").order("asc").collect();
    return await Promise.all(
      vendors.map(async (vendor) => {
        const users = await ctx.db
          .query("users")
          .withIndex("by_vendorId", (q) => q.eq("vendorId", vendor._id))
          .collect();
        const contacts = users
          .filter((user) => user.userRole === "vendor")
          .map(
            ({
              _id,
              name,
              email,
              avatarUrl,
              role,
              location,
              bio,
              phone,
              website,
              responseTime,
              companyName,
              companyDescription,
            }) => ({
              _id,
              name,
              email,
              avatarUrl,
              role,
              location,
              bio,
              phone,
              website,
              responseTime,
              companyName,
              companyDescription,
            }),
          );
        return { ...vendor, contacts };
      }),
    );
  },
});

export const getById = query({
  args: { id: v.id("vendors") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.id);
  },
});

export const getBySlug = query({
  args: { slug: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("vendors")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug))
      .unique();
  },
});

/** Clears vendor rows and inserts demo data (fixes legacy URL-shaped rows too). */
export const seed = mutation({
  args: {},
  handler: async (ctx) => {
    const existing = await ctx.db.query("vendors").collect();
    for (const doc of existing) {
      await ctx.db.delete(doc._id);
    }
    for (const row of DEMO_VENDORS) {
      await ctx.db.insert("vendors", row);
    }
  },
});
