import { z } from "zod";
import {
  makeApiRequest,
  businessProfileUrl,
  templatesUrl,
  getWabaId,
} from "../services/api-client.js";
import type {
  WhatsAppBusinessProfile,
  WhatsAppTemplateResponse,
} from "../types.js";
import {
  ListTemplatesSchema,
  GetBusinessProfileSchema,
  UpdateBusinessProfileSchema,
} from "../schemas/tool-schemas.js";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

export function registerAccountTools(server: McpServer): void {
  // 1. Get Business Profile
  server.registerTool(
    "whatsapp_get_business_profile",
    {
      title: "Get WhatsApp Business Profile",
      description: `Retrieve the WhatsApp Business Profile for the configured phone number.

Returns:
  Business profile fields: about, address, description, email, websites, vertical, and profile picture URL.`,
      inputSchema: GetBusinessProfileSchema,
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: true,
      },
    },
    async (params: z.infer<typeof GetBusinessProfileSchema>) => {
      const url = `${businessProfileUrl()}?fields=about,address,description,email,websites,vertical,profile_picture_url`;
      const data = await makeApiRequest<WhatsAppBusinessProfile>(url);
      const profile = data.data?.[0];

      if (!profile) {
        return {
          content: [{ type: "text" as const, text: "No business profile data found." }],
        };
      }

      if (params.response_format === "json") {
        return {
          content: [{ type: "text" as const, text: JSON.stringify(profile, null, 2) }],
        };
      }

      const lines = [
        "## WhatsApp Business Profile",
        "",
        `**About**: ${profile.about || "Not set"}`,
        `**Description**: ${profile.description || "Not set"}`,
        `**Address**: ${profile.address || "Not set"}`,
        `**Email**: ${profile.email || "Not set"}`,
        `**Vertical**: ${profile.vertical || "Not set"}`,
        `**Websites**: ${profile.websites?.join(", ") || "None"}`,
        `**Profile Picture**: ${profile.profile_picture_url || "Not set"}`,
      ];

      return { content: [{ type: "text" as const, text: lines.join("\n") }] };
    }
  );

  // 2. Update Business Profile
  server.registerTool(
    "whatsapp_update_business_profile",
    {
      title: "Update WhatsApp Business Profile",
      description: `Update the WhatsApp Business Profile fields.

Args:
  - about (string, optional): About text (max 139 chars)
  - address (string, optional): Business address
  - description (string, optional): Description (max 512 chars)
  - email (string, optional): Contact email
  - websites (string, optional): JSON array of website URLs
  - vertical (string, optional): Industry vertical

Returns:
  Confirmation of update.`,
      inputSchema: UpdateBusinessProfileSchema,
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: true,
      },
    },
    async (params: z.infer<typeof UpdateBusinessProfileSchema>) => {
      const body: Record<string, unknown> = {
        messaging_product: "whatsapp",
      };

      if (params.about !== undefined) body.about = params.about;
      if (params.address !== undefined) body.address = params.address;
      if (params.description !== undefined) body.description = params.description;
      if (params.email !== undefined) body.email = params.email;
      if (params.vertical !== undefined) body.vertical = params.vertical;

      if (params.websites) {
        try {
          body.websites = JSON.parse(params.websites);
        } catch {
          return {
            isError: true,
            content: [
              {
                type: "text" as const,
                text: "Error: 'websites' must be a valid JSON array. Example: '[\"https://example.com\"]'",
              },
            ],
          };
        }
      }

      await makeApiRequest(businessProfileUrl(), "POST", body);

      const text =
        params.response_format === "json"
          ? JSON.stringify({ success: true, updated_fields: Object.keys(body).filter((k) => k !== "messaging_product") })
          : "✅ Business profile updated successfully.";

      return { content: [{ type: "text" as const, text }] };
    }
  );

  // 3. List Message Templates
  server.registerTool(
    "whatsapp_list_templates",
    {
      title: "List WhatsApp Message Templates",
      description: `List message templates for the WhatsApp Business Account. Requires WHATSAPP_BUSINESS_ACCOUNT_ID env var.

Args:
  - limit (number): Max results (default: 20, max: 100)
  - status (string, optional): Filter by APPROVED, PENDING, or REJECTED

Returns:
  List of templates with name, status, category, language, and components.`,
      inputSchema: ListTemplatesSchema,
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: true,
      },
    },
    async (params: z.infer<typeof ListTemplatesSchema>) => {
      const wabaId = getWabaId();
      let url = `${templatesUrl(wabaId)}?limit=${params.limit}`;
      if (params.status) {
        url += `&status=${params.status}`;
      }

      const data = await makeApiRequest<WhatsAppTemplateResponse>(url);
      const templates = data.data || [];

      if (!templates.length) {
        return {
          content: [{ type: "text" as const, text: "No templates found matching the criteria." }],
        };
      }

      if (params.response_format === "json") {
        return {
          content: [
            {
              type: "text" as const,
              text: JSON.stringify(
                {
                  total: templates.length,
                  templates: templates.map((t) => ({
                    name: t.name,
                    status: t.status,
                    category: t.category,
                    language: t.language,
                    id: t.id,
                  })),
                  has_more: !!data.paging?.next,
                },
                null,
                2
              ),
            },
          ],
        };
      }

      const lines = [
        `## Message Templates (${templates.length} found)`,
        "",
        ...templates.map(
          (t) =>
            `- **${t.name}** (${t.language}) — Status: ${t.status}, Category: ${t.category}, ID: ${t.id}`
        ),
      ];

      if (data.paging?.next) {
        lines.push("", "_More templates available. Increase limit to see more._");
      }

      return { content: [{ type: "text" as const, text: lines.join("\n") }] };
    }
  );
}
