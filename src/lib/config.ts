// Single place to change the product name later.
export const APP_NAME = "नया RATE";
export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "hello@example.com";
export const DEFAULT_COUNTRY_CODE = "91";
export const LANGS = ["en", "hi"] as const;
export type Lang = (typeof LANGS)[number];
