import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  users: defineTable({
    name: v.string(),
    email: v.string(),
    /** Profile picture URL */
    avatarUrl: v.optional(v.string()),
    tokenIdentifier: v.optional(v.string()),
    createdAt: v.number(),
    lastSeenAt: v.optional(v.number()),
    username: v.optional(v.string()),
    userRole: v.optional(v.union(v.literal("vendor"), v.literal("buyer"))),
    /** For vendor-role users: the vendor company they represent */
    vendorId: v.optional(v.id("vendors")),
    /** For buyer-role users: the vendor currently assigned to them */
    assignedVendorId: v.optional(v.id("vendors")),
    /** Display / job role (not chat admin/member; see conversationMembers.role) */
    role: v.optional(v.string()),
    location: v.optional(v.string()),
    bio: v.optional(v.string()),
    phone: v.optional(v.string()),
    website: v.optional(v.string()),
    responseTime: v.optional(v.string()),
    preferences: v.optional(
      v.object({
        theme: v.optional(
          v.union(v.literal("light"), v.literal("dark"), v.literal("system")),
        ),
        emailNotifications: v.optional(v.boolean()),
      }),
    ),
    companyName: v.optional(v.string()),
    companyDescription: v.optional(v.string()),
  })
    .index("by_email", ["email"])
    .index("by_token", ["tokenIdentifier"])
    .index("by_vendorId", ["vendorId"])
    .index("by_assignedVendorId", ["assignedVendorId"]),

  conversations: defineTable({
    title: v.optional(v.string()),
    isGroup: v.boolean(),
    createdBy: v.id("users"),
    createdAt: v.number(),
    lastMessageAt: v.optional(v.number()),
    lastMessagePreview: v.optional(v.string()),
  })
    .index("by_createdBy", ["createdBy"])
    .index("by_lastMessageAt", ["lastMessageAt"]),

  conversationMembers: defineTable({
    conversationId: v.id("conversations"),
    userId: v.id("users"),
    joinedAt: v.number(),
    role: v.union(v.literal("admin"), v.literal("member")),
  })
    .index("by_conversationId", ["conversationId"])
    .index("by_userId", ["userId"])
    .index("by_userId_and_conversationId", ["userId", "conversationId"]),

  messages: defineTable({
    conversationId: v.id("conversations"),
    senderId: v.id("users"),
    content: v.string(),
    contentType: v.union(
      v.literal("text"),
      v.literal("image"),
      v.literal("file"),
      v.literal("system"),
    ),
    attachmentId: v.optional(v.id("attachments")),
    createdAt: v.number(),
    editedAt: v.optional(v.number()),
    isDeleted: v.boolean(),
    // Email sync fields — set when a message arrives via inbound email
    source: v.optional(v.union(v.literal("app"), v.literal("email"))),
    senderEmail: v.optional(v.string()),
    emailMessageId: v.optional(v.string()),
  })
    .index("by_conversationId", ["conversationId"])
    .index("by_conversationId_and_createdAt", ["conversationId", "createdAt"])
    .index("by_senderId", ["senderId"])
    .index("by_emailMessageId", ["emailMessageId"]),

  messageReads: defineTable({
    conversationId: v.id("conversations"),
    userId: v.id("users"),
    lastReadMessageId: v.optional(v.id("messages")),
    lastReadAt: v.number(),
  })
    .index("by_userId", ["userId"])
    .index("by_conversationId_and_userId", ["conversationId", "userId"]),

  attachments: defineTable({
    messageId: v.optional(v.id("messages")),
    uploadedBy: v.id("users"),
    storageId: v.string(),
    fileName: v.string(),
    mimeType: v.string(),
    
    sizeBytes: v.number(),
    createdAt: v.number(),
  })
    .index("by_messageId", ["messageId"])
    .index("by_uploadedBy", ["uploadedBy"]),

  // Inbound emails that were rejected (unknown sender, invalid thread, etc.)
  rejectedEmails: defineTable({
    receivedAt: v.number(),
    fromEmail: v.string(),
    toAddress: v.string(),
    subject: v.string(),
    reason: v.string(),
    rawThreadId: v.optional(v.string()),
  }).index("by_receivedAt", ["receivedAt"]),
  
  vendors: defineTable({
    name: v.string(),
    slug: v.string(),
    activeContractCount: v.optional(v.number()),
    location: v.optional(v.string()),
    specialties: v.optional(v.array(v.string())),
    description: v.optional(v.string()),
    responseTimeSummary: v.optional(v.string()),
    offersGovernmentPricing: v.optional(v.boolean()),
    // Legacy URL-era rows (optional so old deployment data validates until `vendors:seed` runs)
    supplierPageUrl: v.optional(v.string()),
    requestShortId: v.optional(v.string()),
    requestId: v.optional(v.string()),
    searchQuery: v.optional(v.string()),
    zipCode: v.optional(v.string()),
    pageNavigationSource: v.optional(v.string()),
  }).index("by_slug", ["slug"]),

  // AI-generated suggested questions, cached per vendor to avoid repeated LLM calls
  suggestedQuestions: defineTable({
    vendorKey: v.string(),
    questions: v.array(v.string()),
    generatedAt: v.number(),
  }).index("by_vendorKey", ["vendorKey"]),
});
