import { z } from "zod";

// --- Shared ---
const phoneNumber = z
  .string()
  .min(7, "Phone number too short")
  .max(20, "Phone number too long")
  .describe("Recipient phone number in international format (e.g. '353851234567' or '+353851234567')");

const responseFormat = z
  .enum(["json", "markdown"])
  .default("markdown")
  .describe("Output format: 'markdown' for human-readable or 'json' for structured data");

// --- Send Text Message ---
export const SendTextMessageSchema = z
  .object({
    to: phoneNumber,
    body: z
      .string()
      .min(1)
      .max(4096, "Message body must not exceed 4096 characters")
      .describe("The text message content to send"),
    preview_url: z
      .boolean()
      .default(false)
      .describe("Whether to show a URL preview if the message contains a link"),
    response_format: responseFormat,
  })
  .strict();

// --- Send Template Message ---
export const SendTemplateMessageSchema = z
  .object({
    to: phoneNumber,
    template_name: z
      .string()
      .min(1)
      .describe("Name of the approved message template"),
    language_code: z
      .string()
      .default("en_US")
      .describe("Template language code (e.g. 'en_US', 'es', 'pt_BR')"),
    components: z
      .string()
      .optional()
      .describe(
        "JSON string of template components array for dynamic parameters. " +
        'Example: \'[{"type":"body","parameters":[{"type":"text","text":"John"}]}]\''
      ),
    response_format: responseFormat,
  })
  .strict();

// --- Send Image Message ---
export const SendImageMessageSchema = z
  .object({
    to: phoneNumber,
    image_url: z.string().url("Must be a valid URL").describe("Public URL of the image to send"),
    caption: z
      .string()
      .max(1024)
      .optional()
      .describe("Optional caption for the image (max 1024 characters)"),
    response_format: responseFormat,
  })
  .strict();

// --- Send Document Message ---
export const SendDocumentMessageSchema = z
  .object({
    to: phoneNumber,
    document_url: z
      .string()
      .url("Must be a valid URL")
      .describe("Public URL of the document to send"),
    filename: z.string().optional().describe("Display filename for the document"),
    caption: z
      .string()
      .max(1024)
      .optional()
      .describe("Optional caption for the document"),
    response_format: responseFormat,
  })
  .strict();

// --- Send Location Message ---
export const SendLocationMessageSchema = z
  .object({
    to: phoneNumber,
    latitude: z.number().min(-90).max(90).describe("Latitude of the location"),
    longitude: z.number().min(-180).max(180).describe("Longitude of the location"),
    name: z.string().optional().describe("Name of the location"),
    address: z.string().optional().describe("Address of the location"),
    response_format: responseFormat,
  })
  .strict();

// --- Send Contact Message ---
export const SendContactMessageSchema = z
  .object({
    to: phoneNumber,
    first_name: z.string().min(1).describe("Contact's first name"),
    last_name: z.string().optional().describe("Contact's last name"),
    phone: z.string().min(7).describe("Contact's phone number"),
    email: z.string().email().optional().describe("Contact's email address"),
    response_format: responseFormat,
  })
  .strict();

// --- Send Reaction ---
export const SendReactionSchema = z
  .object({
    to: phoneNumber,
    message_id: z
      .string()
      .min(1)
      .describe("The wamid of the message to react to"),
    emoji: z
      .string()
      .min(1)
      .max(10)
      .describe("Emoji character to react with (e.g. '👍', '❤️')"),
    response_format: responseFormat,
  })
  .strict();

// --- Send Interactive Buttons ---
export const SendInteractiveButtonsSchema = z
  .object({
    to: phoneNumber,
    body_text: z.string().min(1).max(1024).describe("Main body text of the message"),
    buttons: z
      .string()
      .describe(
        'JSON string of buttons array (max 3). Example: \'[{"id":"btn1","title":"Yes"},{"id":"btn2","title":"No"}]\''
      ),
    header_text: z.string().max(60).optional().describe("Optional header text"),
    footer_text: z.string().max(60).optional().describe("Optional footer text"),
    response_format: responseFormat,
  })
  .strict();

// --- Send Interactive List ---
export const SendInteractiveListSchema = z
  .object({
    to: phoneNumber,
    body_text: z.string().min(1).max(1024).describe("Main body text of the message"),
    button_text: z.string().min(1).max(20).describe("Text for the list menu button"),
    sections: z
      .string()
      .describe(
        'JSON string of sections array. Example: \'[{"title":"Section 1","rows":[{"id":"row1","title":"Option 1","description":"Desc"}]}]\''
      ),
    header_text: z.string().max(60).optional().describe("Optional header text"),
    footer_text: z.string().max(60).optional().describe("Optional footer text"),
    response_format: responseFormat,
  })
  .strict();

// --- Mark Message as Read ---
export const MarkAsReadSchema = z
  .object({
    message_id: z.string().min(1).describe("The wamid of the message to mark as read"),
    response_format: responseFormat,
  })
  .strict();

// --- List Templates ---
export const ListTemplatesSchema = z
  .object({
    limit: z.number().int().min(1).max(100).default(20).describe("Max templates to return"),
    status: z
      .enum(["APPROVED", "PENDING", "REJECTED", ""])
      .default("")
      .describe("Filter by template status (leave empty for all)"),
    response_format: responseFormat,
  })
  .strict();

// --- Get Business Profile ---
export const GetBusinessProfileSchema = z
  .object({
    response_format: responseFormat,
  })
  .strict();

// --- Update Business Profile ---
export const UpdateBusinessProfileSchema = z
  .object({
    about: z.string().max(139).optional().describe("About text for the business profile"),
    address: z.string().optional().describe("Business address"),
    description: z.string().max(512).optional().describe("Business description"),
    email: z.string().email().optional().describe("Business email address"),
    websites: z
      .string()
      .optional()
      .describe('JSON array of website URLs as a string. Example: \'["https://example.com"]\''),
    vertical: z
      .string()
      .optional()
      .describe("Industry vertical (e.g. 'RETAIL', 'EDUCATION', 'HEALTH')"),
    response_format: responseFormat,
  })
  .strict();
