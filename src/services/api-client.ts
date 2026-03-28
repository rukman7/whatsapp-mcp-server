import { API_VERSION, BASE_URL } from "../constants.js";
import type { WhatsAppConfig, WhatsAppErrorResponse } from "../types.js";

let config: WhatsAppConfig | null = null;

export function getConfig(): WhatsAppConfig {
  if (!config) {
    const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
    const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;

    if (!accessToken) {
      throw new Error(
        "WHATSAPP_ACCESS_TOKEN environment variable is required. " +
        "Get your token from https://developers.facebook.com → Your App → WhatsApp → API Setup."
      );
    }
    if (!phoneNumberId) {
      throw new Error(
        "WHATSAPP_PHONE_NUMBER_ID environment variable is required. " +
        "Find your Phone Number ID in the WhatsApp API Setup panel."
      );
    }

    config = {
      accessToken,
      phoneNumberId,
      apiVersion: process.env.WHATSAPP_API_VERSION || API_VERSION,
      baseUrl: BASE_URL,
    };
  }
  return config;
}

export function getWabaId(): string {
  const wabaId = process.env.WHATSAPP_BUSINESS_ACCOUNT_ID;
  if (!wabaId) {
    throw new Error(
      "WHATSAPP_BUSINESS_ACCOUNT_ID environment variable is required for this operation. " +
      "Find your WABA ID in the WhatsApp API Setup panel."
    );
  }
  return wabaId;
}

function buildUrl(path: string): string {
  const cfg = getConfig();
  return `${cfg.baseUrl}/${cfg.apiVersion}/${path}`;
}

function buildPhoneUrl(subpath: string): string {
  const cfg = getConfig();
  return buildUrl(`${cfg.phoneNumberId}/${subpath}`);
}

export async function makeApiRequest<T>(
  url: string,
  method: "GET" | "POST" | "DELETE" = "GET",
  body?: Record<string, unknown>
): Promise<T> {
  const cfg = getConfig();
  const options: RequestInit = {
    method,
    headers: {
      Authorization: `Bearer ${cfg.accessToken}`,
      "Content-Type": "application/json",
    },
  };

  if (body && (method === "POST" || method === "DELETE")) {
    options.body = JSON.stringify(body);
  }

  const response = await fetch(url, options);

  if (!response.ok) {
    const errorData = (await response.json().catch(() => null)) as WhatsAppErrorResponse | null;
    const errorMsg = errorData?.error?.message || `HTTP ${response.status}: ${response.statusText}`;
    const errorCode = errorData?.error?.code;

    let suggestion = "";
    if (response.status === 401) {
      suggestion = " Check that WHATSAPP_ACCESS_TOKEN is valid and not expired.";
    } else if (response.status === 400 && errorCode === 131030) {
      suggestion = " The recipient phone number may not be a valid WhatsApp number.";
    } else if (response.status === 400 && errorCode === 131026) {
      suggestion = " Message could not be delivered. The recipient may not have opted in.";
    } else if (response.status === 429) {
      suggestion = " Rate limit exceeded. Wait and retry.";
    }

    throw new Error(`WhatsApp API Error: ${errorMsg}${suggestion}`);
  }

  return (await response.json()) as T;
}

// Convenience helpers for common URL patterns
export function messagesUrl(): string {
  return buildPhoneUrl("messages");
}

export function mediaUrl(mediaId?: string): string {
  if (mediaId) {
    return buildUrl(mediaId);
  }
  return buildPhoneUrl("media");
}

export function businessProfileUrl(): string {
  return buildPhoneUrl("whatsapp_business_profile");
}

export function templatesUrl(wabaId: string): string {
  return buildUrl(`${wabaId}/message_templates`);
}

export function phoneNumbersUrl(wabaId: string): string {
  return buildUrl(`${wabaId}/phone_numbers`);
}
