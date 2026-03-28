export interface WhatsAppConfig {
  accessToken: string;
  phoneNumberId: string;
  apiVersion: string;
  baseUrl: string;
}

export interface WhatsAppMessageResponse {
  messaging_product: string;
  contacts?: Array<{ input: string; wa_id: string }>;
  messages?: Array<{ id: string }>;
}

export interface WhatsAppErrorResponse {
  error?: {
    message: string;
    type: string;
    code: number;
    error_subcode?: number;
    fbtrace_id?: string;
  };
}

export interface TemplateComponent {
  type: string;
  parameters?: Array<{
    type: string;
    text?: string;
    image?: { link: string };
    document?: { link: string; filename?: string };
    video?: { link: string };
  }>;
}

export interface WhatsAppBusinessProfile {
  data?: Array<{
    about?: string;
    address?: string;
    description?: string;
    email?: string;
    websites?: string[];
    vertical?: string;
    profile_picture_url?: string;
  }>;
}

export interface WhatsAppTemplate {
  name: string;
  status: string;
  category: string;
  language: string;
  id: string;
  components?: Array<{
    type: string;
    text?: string;
    format?: string;
  }>;
}

export interface WhatsAppTemplateResponse {
  data?: WhatsAppTemplate[];
  paging?: {
    cursors?: { before: string; after: string };
    next?: string;
  };
}
