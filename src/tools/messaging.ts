import { z } from "zod";
import {
  makeApiRequest,
  messagesUrl,
} from "../services/api-client.js";
import { formatPhoneNumber } from "../services/formatting.js";
import type {
  WhatsAppMessageResponse,
  TemplateComponent,
} from "../types.js";
import {
  SendTextMessageSchema,
  SendTemplateMessageSchema,
  SendImageMessageSchema,
  SendDocumentMessageSchema,
  SendLocationMessageSchema,
  SendContactMessageSchema,
  SendReactionSchema,
  SendInteractiveButtonsSchema,
  SendInteractiveListSchema,
  MarkAsReadSchema,
} from "../schemas/tool-schemas.js";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

// ---------- Shared helpers ----------

function successContent(
  response: WhatsAppMessageResponse,
  description: string,
  format: string
): { content: Array<{ type: "text"; text: string }> } {
  const msgId = response.messages?.[0]?.id ?? "unknown";
  const waId = response.contacts?.[0]?.wa_id ?? "unknown";

  if (format === "json") {
    return {
      content: [{ type: "text" as const, text: JSON.stringify(response, null, 2) }],
    };
  }

  return {
    content: [
      {
        type: "text" as const,
        text: `✅ ${description}\n- **Message ID**: ${msgId}\n- **WhatsApp ID**: ${waId}`,
      },
    ],
  };
}

async function sendMessage(
  body: Record<string, unknown>
): Promise<WhatsAppMessageResponse> {
  return makeApiRequest<WhatsAppMessageResponse>(messagesUrl(), "POST", body);
}

// ---------- Registration ----------

export function registerMessagingTools(server: McpServer): void {
  // 1. Send Text Message
  server.registerTool(
    "whatsapp_send_text",
    {
      title: "Send WhatsApp Text Message",
      description: `Send a text message to a WhatsApp user.

Args:
  - to (string): Recipient phone number in international format
  - body (string): Message text (max 4096 chars)
  - preview_url (boolean): Show URL preview (default: false)

Returns:
  Message ID and delivery status.

Examples:
  - "Send hello to +353851234567" → to="+353851234567", body="hello"`,
      inputSchema: SendTextMessageSchema,
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: false,
        openWorldHint: true,
      },
    },
    async (params: z.infer<typeof SendTextMessageSchema>) => {
      const response = await sendMessage({
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to: formatPhoneNumber(params.to),
        type: "text",
        text: { preview_url: params.preview_url, body: params.body },
      });
      return successContent(response, "Text message sent", params.response_format);
    }
  );

  // 2. Send Template Message
  server.registerTool(
    "whatsapp_send_template",
    {
      title: "Send WhatsApp Template Message",
      description: `Send an approved template message. Templates are the only way to initiate conversations outside the 24-hour window.

Args:
  - to (string): Recipient phone number
  - template_name (string): Approved template name
  - language_code (string): Template language (default: "en_US")
  - components (string, optional): JSON string of template components for dynamic values

Returns:
  Message ID and delivery status.

Examples:
  - "Send welcome template to user" → template_name="hello_world", language_code="en_US"`,
      inputSchema: SendTemplateMessageSchema,
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: false,
        openWorldHint: true,
      },
    },
    async (params: z.infer<typeof SendTemplateMessageSchema>) => {
      let components: TemplateComponent[] | undefined;
      if (params.components) {
        try {
          components = JSON.parse(params.components) as TemplateComponent[];
        } catch {
          return {
            isError: true,
            content: [
              {
                type: "text" as const,
                text: "Error: 'components' must be valid JSON. Example: '[{\"type\":\"body\",\"parameters\":[{\"type\":\"text\",\"text\":\"John\"}]}]'",
              },
            ],
          };
        }
      }

      const templateObj: Record<string, unknown> = {
        name: params.template_name,
        language: { code: params.language_code },
      };
      if (components) {
        templateObj.components = components;
      }

      const response = await sendMessage({
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to: formatPhoneNumber(params.to),
        type: "template",
        template: templateObj,
      });
      return successContent(response, "Template message sent", params.response_format);
    }
  );

  // 3. Send Image Message
  server.registerTool(
    "whatsapp_send_image",
    {
      title: "Send WhatsApp Image",
      description: `Send an image to a WhatsApp user via a public URL.

Args:
  - to (string): Recipient phone number
  - image_url (string): Public URL of the image
  - caption (string, optional): Image caption (max 1024 chars)

Returns:
  Message ID and delivery status.`,
      inputSchema: SendImageMessageSchema,
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: false,
        openWorldHint: true,
      },
    },
    async (params: z.infer<typeof SendImageMessageSchema>) => {
      const imageObj: Record<string, unknown> = { link: params.image_url };
      if (params.caption) imageObj.caption = params.caption;

      const response = await sendMessage({
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to: formatPhoneNumber(params.to),
        type: "image",
        image: imageObj,
      });
      return successContent(response, "Image sent", params.response_format);
    }
  );

  // 4. Send Document Message
  server.registerTool(
    "whatsapp_send_document",
    {
      title: "Send WhatsApp Document",
      description: `Send a document (PDF, DOCX, etc.) to a WhatsApp user via a public URL.

Args:
  - to (string): Recipient phone number
  - document_url (string): Public URL of the document
  - filename (string, optional): Display filename
  - caption (string, optional): Document caption

Returns:
  Message ID and delivery status.`,
      inputSchema: SendDocumentMessageSchema,
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: false,
        openWorldHint: true,
      },
    },
    async (params: z.infer<typeof SendDocumentMessageSchema>) => {
      const docObj: Record<string, unknown> = { link: params.document_url };
      if (params.filename) docObj.filename = params.filename;
      if (params.caption) docObj.caption = params.caption;

      const response = await sendMessage({
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to: formatPhoneNumber(params.to),
        type: "document",
        document: docObj,
      });
      return successContent(response, "Document sent", params.response_format);
    }
  );

  // 5. Send Location Message
  server.registerTool(
    "whatsapp_send_location",
    {
      title: "Send WhatsApp Location",
      description: `Send a location pin to a WhatsApp user.

Args:
  - to (string): Recipient phone number
  - latitude (number): Latitude (-90 to 90)
  - longitude (number): Longitude (-180 to 180)
  - name (string, optional): Location name
  - address (string, optional): Location address

Returns:
  Message ID and delivery status.`,
      inputSchema: SendLocationMessageSchema,
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: false,
        openWorldHint: true,
      },
    },
    async (params: z.infer<typeof SendLocationMessageSchema>) => {
      const locationObj: Record<string, unknown> = {
        latitude: params.latitude,
        longitude: params.longitude,
      };
      if (params.name) locationObj.name = params.name;
      if (params.address) locationObj.address = params.address;

      const response = await sendMessage({
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to: formatPhoneNumber(params.to),
        type: "location",
        location: locationObj,
      });
      return successContent(response, "Location sent", params.response_format);
    }
  );

  // 6. Send Contact Message
  server.registerTool(
    "whatsapp_send_contact",
    {
      title: "Send WhatsApp Contact",
      description: `Send a contact card to a WhatsApp user.

Args:
  - to (string): Recipient phone number
  - first_name (string): Contact first name
  - last_name (string, optional): Contact last name
  - phone (string): Contact phone number
  - email (string, optional): Contact email

Returns:
  Message ID and delivery status.`,
      inputSchema: SendContactMessageSchema,
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: false,
        openWorldHint: true,
      },
    },
    async (params: z.infer<typeof SendContactMessageSchema>) => {
      const name: Record<string, string> = {
        first_name: params.first_name,
        formatted_name: params.last_name
          ? `${params.first_name} ${params.last_name}`
          : params.first_name,
      };
      if (params.last_name) name.last_name = params.last_name;

      const contact: Record<string, unknown> = {
        name,
        phones: [{ phone: params.phone, type: "CELL" }],
      };
      if (params.email) {
        contact.emails = [{ email: params.email, type: "WORK" }];
      }

      const response = await sendMessage({
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to: formatPhoneNumber(params.to),
        type: "contacts",
        contacts: [contact],
      });
      return successContent(response, "Contact card sent", params.response_format);
    }
  );

  // 7. Send Reaction
  server.registerTool(
    "whatsapp_send_reaction",
    {
      title: "React to WhatsApp Message",
      description: `Send a reaction emoji to an existing message.

Args:
  - to (string): Phone number of the conversation
  - message_id (string): wamid of the message to react to
  - emoji (string): Emoji character (e.g. '👍')

Returns:
  Confirmation of reaction sent.`,
      inputSchema: SendReactionSchema,
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: false,
        openWorldHint: true,
      },
    },
    async (params: z.infer<typeof SendReactionSchema>) => {
      const response = await sendMessage({
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to: formatPhoneNumber(params.to),
        type: "reaction",
        reaction: { message_id: params.message_id, emoji: params.emoji },
      });
      return successContent(response, "Reaction sent", params.response_format);
    }
  );

  // 8. Send Interactive Buttons
  server.registerTool(
    "whatsapp_send_buttons",
    {
      title: "Send Interactive Buttons",
      description: `Send a message with up to 3 reply buttons.

Args:
  - to (string): Recipient phone number
  - body_text (string): Main message body
  - buttons (string): JSON array of buttons: [{"id":"btn1","title":"Yes"},{"id":"btn2","title":"No"}]
  - header_text (string, optional): Header text
  - footer_text (string, optional): Footer text

Returns:
  Message ID and delivery status.`,
      inputSchema: SendInteractiveButtonsSchema,
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: false,
        openWorldHint: true,
      },
    },
    async (params: z.infer<typeof SendInteractiveButtonsSchema>) => {
      let buttons: Array<{ id: string; title: string }>;
      try {
        buttons = JSON.parse(params.buttons) as Array<{ id: string; title: string }>;
      } catch {
        return {
          isError: true,
          content: [
            {
              type: "text" as const,
              text: "Error: 'buttons' must be valid JSON array. Example: '[{\"id\":\"b1\",\"title\":\"Yes\"}]'",
            },
          ],
        };
      }

      const interactive: Record<string, unknown> = {
        type: "button",
        body: { text: params.body_text },
        action: {
          buttons: buttons.map((b) => ({
            type: "reply",
            reply: { id: b.id, title: b.title },
          })),
        },
      };
      if (params.header_text) interactive.header = { type: "text", text: params.header_text };
      if (params.footer_text) interactive.footer = { text: params.footer_text };

      const response = await sendMessage({
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to: formatPhoneNumber(params.to),
        type: "interactive",
        interactive,
      });
      return successContent(response, "Interactive buttons sent", params.response_format);
    }
  );

  // 9. Send Interactive List
  server.registerTool(
    "whatsapp_send_list",
    {
      title: "Send Interactive List",
      description: `Send a message with a menu list of options.

Args:
  - to (string): Recipient phone number
  - body_text (string): Main message body
  - button_text (string): Text on the list menu button
  - sections (string): JSON array of sections with rows
  - header_text (string, optional): Header text
  - footer_text (string, optional): Footer text

Returns:
  Message ID and delivery status.`,
      inputSchema: SendInteractiveListSchema,
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: false,
        openWorldHint: true,
      },
    },
    async (params: z.infer<typeof SendInteractiveListSchema>) => {
      let sections: unknown;
      try {
        sections = JSON.parse(params.sections);
      } catch {
        return {
          isError: true,
          content: [
            {
              type: "text" as const,
              text: "Error: 'sections' must be valid JSON. Example: '[{\"title\":\"Menu\",\"rows\":[{\"id\":\"r1\",\"title\":\"Option 1\"}]}]'",
            },
          ],
        };
      }

      const interactive: Record<string, unknown> = {
        type: "list",
        body: { text: params.body_text },
        action: { button: params.button_text, sections },
      };
      if (params.header_text) interactive.header = { type: "text", text: params.header_text };
      if (params.footer_text) interactive.footer = { text: params.footer_text };

      const response = await sendMessage({
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to: formatPhoneNumber(params.to),
        type: "interactive",
        interactive,
      });
      return successContent(response, "Interactive list sent", params.response_format);
    }
  );

  // 10. Mark as Read
  server.registerTool(
    "whatsapp_mark_as_read",
    {
      title: "Mark Message as Read",
      description: `Mark a received WhatsApp message as read (shows blue checkmarks).

Args:
  - message_id (string): The wamid of the message to mark as read

Returns:
  Confirmation.`,
      inputSchema: MarkAsReadSchema,
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: true,
      },
    },
    async (params: z.infer<typeof MarkAsReadSchema>) => {
      await makeApiRequest(messagesUrl(), "POST", {
        messaging_product: "whatsapp",
        status: "read",
        message_id: params.message_id,
      });

      const text =
        params.response_format === "json"
          ? JSON.stringify({ success: true, message_id: params.message_id })
          : `✅ Message \`${params.message_id}\` marked as read.`;

      return { content: [{ type: "text" as const, text }] };
    }
  );
}
