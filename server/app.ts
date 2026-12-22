import { hasLegacyNotes } from "./legacy-notes.ts";
import { createFolder, provision as provisionDrive, readDriveText, syncConfig as syncDriveConfig, syncPostFiles as syncDrivePosts, trashFile } from "./google.ts";
import { driveDesignVersions, demoDesignVersions } from "./design-versions.ts";
import { googleCallbackPath } from "../shared/brand.ts";
import { headerCopyKeys } from "../shared/storefront-copy.ts";
import { customerStartPane, storefrontScreenAvailable } from "../shared/navigation.ts";
import { forEachConcurrent } from "./concurrency.ts";
import { shopExport, exportRows, exportCsv, exportColumns, type ExportTable } from "./data-export.ts";
import { proposeSettings, settingsChanges, type SettingsProposal } from "./settings-ai.ts";
import { proposePhoneRules } from "./phone-rules-ai.ts";
import { phoneRulesProposalSchema, type PhoneRulesProposal } from "../shared/phone.ts";
import { renderLanding } from "./landing.ts";
import { renderLegal } from "./legal.ts";
import { localizeShell } from "../shared/html.ts";
import { tr, intlLocale, getLocale, listSeparator } from "../shared/i18n.ts";
import { localeForRequest, requestLocale, regionForRequest } from "./i18n.ts";
import { paypalGateway, type PaymentGateway } from "./paypal.ts";
import { ShopLogs, customerLogKey, loggedPaymentGateway, logRoute, pageViewShopLimit, pageViewAnonymousLimit } from "./shop-logs.ts";
import { customerScreens } from "../shared/customer-activity.ts";
import { bookingSteps } from "../shared/booking-analytics.ts";
import { analyticsDates, bookingAnalytics } from "./booking-analytics.ts";
import { type ArticleAccessDays, type ArticleAccessResult, type SiteTrafficResult, type MonthlyTrafficResult } from "../shared/article-access.ts";
import { articleKinds } from "../shared/article-features.ts";
import { paymentService, checkoutView, type Checkout } from "./payments.ts";
import { transferService, buyerBusy, type Transfer, type TransferEvent } from "./transfers.ts";
import { maxWishesPerCustomer, queueWaitlistNotices, readWaitlistOpenings, slotWishInputSchema, waitlistBaseline, wishError, type SlotWish, type WaitlistListing } from "./waitlist.ts";
import { refundTiersSchema, policyText, refundQuote } from "./payment-domain.ts";
import { articleFiles, articleToolContext } from "./article-files.ts";
import { postImageIds, publishedPostImageIds, wikiPaths } from "./post-images.ts";
import { articleInputSchema, articleMetadataSchema, generateArticleMetadata } from "./post-metadata.ts";
import { staffAccounts, staffAccountKey, type StaffAccount, type StaffMember } from "./staff-accounts.ts";
import type { InquiryInteraction } from "./inquiries.ts";
import { createPublicInquiry, inquiryMailRecipient, maxInquiryMailAttempts, readInquiries, stageInquiryFiles, stagePublicInquiry, writeInquiry } from "./inquiry-service.ts";
import type { InquiryFileStorage } from "./inquiry-files.ts";
import { visualGenerationTimeoutMs, visualModelTimeoutMs, type VisualGenerationProgress, type VisualStage } from "../shared/visual-progress.ts";
import { answerConsultation, appendVoiceConsultation, deleteConsultation, consultationVoiceSchema } from "./consultations.ts";
import { conversations, createConversation, readConversation, searchConversationHistory, conversationContext, appendChatMessage, attachChatPlan, conversationInputSchema, chatReferenceSchema, chatMessageId, type ShopConversation, type ShopChatMessage, type ChatReference, type ChatGeneration } from "./shop-chat.ts";
import { answeredFinalDetails, finalDetailsQuestion, initialInterviewFacts, requestIntentSchema, requestIntentInstruction } from "./request-intent.ts";
import { customerProfileSchema, memberProfile } from "./customer-profile.ts";
import { platformMailer, type PlatformMailer } from "./platform-mail.ts";
import { ownerEmailLogin, isSalon } from "./owner-email-login.ts";
import { zip } from "./zip.ts";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { shopStorage } from "./shop-storage.ts";
import { storageDesignVersions } from "./storage-versions.ts";
import { emailLogin, type LoginMailer } from "./email-login.ts";
import { parentLogin, proxyPathAllowed } from "./parent-login.ts";
import { issueCoupons, hasActiveCoupons, campaignEnabled, couponWallet, applyCoupon, syncCouponUse, validateCouponRule, grantManualCoupons } from "./coupons.ts";
import { proposeCoupon } from "./coupon-ai.ts";
import { couponRuleSchema, type CouponCampaign, type CouponGrant } from "../shared/coupons.ts";
import { listedBookingIds, queueBookingReminders, reminderCurrent, type BookingReminder } from "./booking-reminders.ts";
import { integrationAlerts, type IntegrationErrorClass, type IntegrationMailKind, type IntegrationTerminalReason } from "./integration-alerts.ts";
import {
  createServer,
  type IncomingMessage,
  type ServerResponse,
} from "node:http";
import { randomBytes, randomUUID, createHash } from "node:crypto";
import { AsyncResource } from "node:async_hooks";
import { resolveTxt } from "node:dns/promises";
import { currentDomainConnection, domainReady } from "./custom-domain.ts";
import type { DomainConnection } from "../shared/custom-domain.ts";
import { readFile } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";
import { z } from "zod";
import { Store, bookingLockKey, mailLockKey, postLockKey, isArchivedShop, type Shop, type User } from "./store.ts";
import { resetShop } from "./shop-reset.ts";
import { blocksPublication } from "../shared/theme-proposal.ts";
import { listOnParent, removeFromParent } from "./hybrid-registry.ts";
import { parentListingEnabled, parentListingPending, syncParentListing } from "./parent-registry.ts";
import { preserveDesignVersion, retireDesignVersions, pruneDesignVersions, nextDesignPublication, currentDesignPublication, restoreDesign, sameDesign, parseTargetKey, targetKey, versionsFor, targetLabel, indexedDesignVersions, hasCurrentDesignIndex, sameAsCurrent } from "./design-versions.ts";
import { createInitialTheme, initialThemeConfig, initialIntroductionPages, initialThemePreview, type ThemeRun } from "./initial-theme.ts";
import { publicAi, memoryAiState } from "./public-ai.ts";
import { createPublicLiveUpgrade } from "./public-live.ts";
import { lateReleaseMinutes } from "../shared/seating.ts";
import { aggregateCustomers, customerSummaries, phoneCustomerSchema, phoneKey, ensurePhoneCustomer, savePhoneCustomer, customerFilterSchema, customerSince, customerImages, customerAttachmentSchema, normalizeEmail, type CustomerNote, type CustomerAttachment, type Inquiry, type CustomerRecord } from "./customers.ts";
import { attachmentUnavailable, googleCustomerFiles, memoryCustomerFiles, readAttachment, type CustomerFiles } from "./customer-files.ts";
import { uploadMenuImage, readMenuImage, menuImageResource, validateMenuImages, validateImageIds, menuImageSnapshot, type ImageUpload } from "./menu-images.ts";
import { listImages, updateImage, archiveImage, generateLibraryImage } from "./image-library.ts";
import { generateImage } from "./image-generation.ts";
import { managedImageIds } from "./image-references.ts";
import { generateImageSchema, requestImageIdsSchema, requestImageCountLimit, requestImageTotalLimit } from "./image-library-domain.ts";
import { readRequestImages, validateProposedImages, validatePageImage, type RequestImage } from "./request-images.ts";
import { addCustomerNote, touchCustomer } from "./customer-notes.ts";
import {
  shopSchema,
  slots,
  sample,
  bookableMenus,
  emptyShop,
  documents,
  planSummary,
  bookingDates,
  bookingStaff,
  bookingStaffName,
  bookingTransferable,
  menuSelection,
  bookingMenuName,
  ownerStaffId,
  seatOnlyMenuId,
  canPublishShop,
  bookingContactEmail,
  restaurantReservations,
  reservationsEnabled,
  allowsGuestInquiries,
  type ShopConfig,
  type Booking,
} from "./domain.ts";
import { agenticSite, appSite, clientAddress, parentSite, storefrontAssistant, supportsShopAgent } from "./agentic.ts";
/** Reservations one address may make at a restaurant in an hour, and upcoming ones one phone number may hold there. */
const guestBookingsPerHour = 10, guestBookingsPerPhone = 3;
import { canSeat, durationFor, reservableCourse, seatAvailability, seatProblemText, seatingProblem, seatsFor } from "./seats.ts";
import {
  oauth,
  clients,
  encrypt,
  sendMail,
} from "./google.ts";
import { fromMinor, toMinor, regionOf, currencyOf, dateIn, formatMinor, formatMoney, zonedDate } from "../shared/region.ts";
import { themeImageIds, type Theme } from "../shared/presentation.ts";
import { judgeActive, judgeInvite, judgeUntil, judgeAiLimit, judgeEmailDomain, judgeCallerNumber, judgePhoneSettings, judgePhonePin, isJudgeEmail, isJudgeCustomerEmail, isAdmin, accessPasswordEnabled, accessPasswordMatches, secretMatches, demoGoogleUnavailable, type DemoGoogle, type JudgeMail, type JudgeUsage } from "./judge.ts";
import { converse, draftText, type ShopData } from "./assistant.ts";
import { paypalOps, relevantProposals } from "./paypal-ops.ts";
import { attachAssistantLive, liveConfigured, type LiveConnector } from "./assistant-live.ts";
import { callerNumber, createPhoneUpgrade, normalizeNumber, phoneLiveConfigured, phoneSettingsOf, phoneSettingsSchema, phoneStreamContext, phoneStreamToken, requirePhoneMenuSelection, samePhoneNumber, spokenPhonePin, twilioCredentials, twimlConnect, twimlGatherPin, twimlSay, validTwilioSignature, withinPhoneHours, type PhoneConnector, type PhoneHost } from "./phone-reception.ts";
import { vertexProject } from "./vertex.ts";
import { aiUsage, setProviderResolver, currentProvider, providerReady, testProvider, openAiStatus, vertexStatus, generateJson, withAiDeadline, currentAiSignal, type AiProvider } from "./llm.ts";
import {
  session,
  login,
  cookie,
  digest,
  equal,
  checkOrigin,
  configuredOrigin,
  origin,
  demoEnabled,
  demoCustomerEmail,
  demoShoppersEnabled,
  appendCookie,
} from "./auth.ts";

import {
  propose,
  proposeArticle,
  identifyVisual,
  explainSystem,
} from "./ai.ts";
import { shopSystem, systemSvg } from "./shop-system.ts";
import { visualMessagesSchema, withVisualConversation } from "../shared/visual-conversation.ts";
import { generateReviewedVisual, reviewRenderedVisual, checkInitialThemeContrast, type VisualReviewInput } from "./visual-review.ts";
import { visualPreviewOptionsSchema } from "./visual-browser.ts";
import {
  mediaSchema,
  visualTargets,
  validateVisualChange,
  proposeVisualAppearance,
  type VisualRequest,
} from "./visual.ts";
import { artifacts, checklist, renderShop } from "./artifacts.ts";
import {
  postContentSchema,
  postCategorySchema,
  postLabel,
  postAddress,
  postKey,
  postPath,
  validatePostAddress,
  uniquePostSlug,
  publicPosts,
  summarizePost,
  type Post,
} from "./post-domain.ts";
import { liveValue, updateLiveValue, type LiveSection, type AiSection } from "./live-settings.ts";
import { editorIndex, contentHash } from "./editor-sync.ts";
import { createPageWithAI, mergePageWithAI, messageSchema, profileSchema, themeProfileSchema } from "./page-ai.ts";
import { pageSchema, headerPartSchema, footerPartSchema } from "./pages.ts";
import { buildStorefront, canonicalBase, storefrontAssetName, storefrontAssetObject, storefrontAssetType, storefrontFile, storefrontGarbage, storefrontObject, storefrontRenderer, storefrontRetainedReleases, storefrontShell, writeStorefront, translatedPosts, type StorefrontTranslation, type StorefrontRelease } from "./storefront-build.tsx";
import { bucketStorefrontFiles, memoryStorefrontFiles, type StorefrontFiles } from "./storefront-files.ts";
import { releaseScopeSchema, scopedSource, scopedConfig, same, type ReleaseScope } from "./pages.ts";
import { calendarGateway, calendarScope, connections, connectOwnerCalendar, bookingCalendars, availableSlots, nextAvailableSlots, type CalendarConnection, type CalendarGateway } from "./calendar.ts";
/**
 * Images attached anywhere in a conversation plus the current ones, newest first within the request limits.
 * Earlier images that were since removed (or would exceed the size limit) are skipped; current ones stay strict.
 */
async function conversationImageIds(store: Store, shop: Shop, chat: { messages: { role: string; detail: { imageIds?: string[] } }[] } | undefined, current: string[]) {
  const earlier = (chat?.messages.filter(message => message.role === "user").flatMap(message => message.detail.imageIds || []) || []).filter(id => !current.includes(id));
  const kept: string[] = [];
  let total = 0;
  for (const id of current) total += (await store.get<ImageUpload>("menuImageUpload", id))?.size || 0;
  for (const id of [...new Set(earlier)].reverse()) {
    if (kept.length + current.length >= requestImageCountLimit) break;
    const record = await store.get<ImageUpload>("menuImageUpload", id);
    if (!record?.complete || record.archived || record.shopId !== shop.id || total + record.size > requestImageTotalLimit) continue;
    kept.unshift(id); total += record.size;
  }
  return [...kept, ...current];
}
function fail(status: number, message: string): never {
  throw Object.assign(new Error(message), { status });
}
const emailSchema = z.email().transform((s) => s.toLowerCase());
type Plan = {
  id: string;
  shopId: string;
  base: number;
  config: ShopConfig;
  summary: string[];
  approved: boolean;
  requiresSetup?: boolean;
  themeRunId?: string;
  themeReview?: { attempts: number; approved: boolean; rendered?: boolean };
  /** The shop's own AI design is being made separately and will be offered once ready. */
  themeProposal?: true;
  chat?: ChatReference;
  local?: boolean;
  settingsSection?: LiveSection;
  scope?: ReleaseScope;
  createdAt: number;
  checklist: string[];
  source?: ShopConfig | null;
  /** The owner's request text, recorded in history.md when the plan is published. */
  request?: string;
};
/** The shop's own AI design, generated after the shop opens with the built-in design. */
type ThemeProposal = {
  shopId: string;
  status: "generating" | "ready" | "failed" | "dismissed" | "applied";
  themeRunId: string;
  planId?: string;
  request: string;
  imageIds: string[];
  config: ShopConfig;
  theme?: Theme;
  startedAt: number;
  updatedAt: number;
  error?: string;
};
/** A job that has not reported for this long was lost (for example, to a restart) and can be retried. */
const themeProposalStaleMs = 30 * 60 * 1000;
type Job = {
  id: string;
  shopId: string;
  type: "mail" | "posts";
  postId?: string;
  to?: string;
  cc?: string[];
  subject?: string;
  body?: string;
  error?: string;
  attempts: number;
  locale?: "ja" | "en";
  reminder?: BookingReminder;
  wishId?: string;
  inquiryInteractionId?: string;
  inquiryId?: string;
  mailKind?: IntegrationMailKind | string;
  bookingId?: string;
  bookingStart?: string;
  createdAt?: string;
  firstFailedAt?: string;
  lastAttemptAt?: string;
  lastErrorCode?: string;
  lastErrorClass?: IntegrationErrorClass;
  terminalReason?: IntegrationTerminalReason;
  incidentId?: string;
  incidentIds?: string[];
  attachments?: CustomerAttachment[];
};
async function body(req: IncomingMessage, limit = 65536) {
  const raw = await rawBody(req, limit);
  try {
    return JSON.parse(raw || "{}");
  } catch {
    return fail(400, tr("入力形式が不正です"));
  }
}
async function rawBody(req: IncomingMessage, limit = 65536) {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) fail(413, tr("入力が長すぎます"));
    chunks.push(Buffer.from(chunk));
  }
  return Buffer.concat(chunks).toString("utf8");
}
async function formBody(req: IncomingMessage, limit = 131072) {
  const params: Record<string, string> = {};
  for (const [key, value] of new URLSearchParams(await rawBody(req, limit))) params[key] = value;
  return params;
}
function json(res: ServerResponse, data: unknown, status = 200) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(JSON.stringify(data));
}
function siteAdmin(user?: User) {
  return user?.role === "owner" && !user.proxyShopId && !user.accessPending && isAdmin(user.email) ? user : undefined;
}
function languageUrl(to: string) {
  if (getLocale() !== "en") return to;
  const url = new URL(to, origin());
  url.searchParams.set("lang", "en");
  return to.startsWith("/") ? url.pathname + url.search + url.hash : url.href;
}
function redirect(res: ServerResponse, to: string) {
  // External OAuth URLs retain Google's own query parameters.
  if (to.startsWith("/") || new URL(to, origin()).pathname === "/auth/complete") to = languageUrl(to);
  res.writeHead(302, { Location: to });
  res.end();
}
const useDemoAi = () => demoEnabled() && !vertexProject() && !vertexStatus().apiKey;

export function useCloudFiles(store: Pick<Store, "memory">, objects?: StorefrontFiles) {
  const backend = process.env.SHOP_STORAGE;
  if (backend && backend !== "drive" && backend !== "gcs") throw new Error("SHOP_STORAGE must be drive or gcs");
  return backend ? backend === "gcs" : store.memory || !!objects || !!process.env.SHOP_FILES_BUCKET;
}

export function createApp(
  backend: Store | { store: Store; fictionalDemo: boolean; town?: import("./town.ts").Town;
    englishStorefronts?: ReadonlyMap<string, StorefrontTranslation> } = new Store(),
  intelligence: {
    propose: typeof propose;
    proposeArticle: typeof proposeArticle;
    identifyVisual: typeof identifyVisual;
    explainSystem: typeof explainSystem;
    createPage?: typeof createPageWithAI;
    mergePage?: typeof mergePageWithAI;
    generateImage?: typeof generateImage;
    articleMetadata?: typeof generateArticleMetadata;
    assistant?: typeof converse;
    initialTheme?: typeof createInitialTheme;
    settings?: typeof proposeSettings;
    phoneRules?: typeof proposePhoneRules;
    visualAppearance?: typeof proposeVisualAppearance;
    visualReview?: typeof reviewRenderedVisual;
    themeContrast?: typeof checkInitialThemeContrast;
  } = { propose, proposeArticle, identifyVisual, explainSystem, visualAppearance: proposeVisualAppearance },
  calendar: CalendarGateway = calendarGateway,
  customerFiles?: CustomerFiles,
  paymentGateway: PaymentGateway = paypalGateway(),
  liveConnector?: LiveConnector,
  loginMailer?: LoginMailer,
  storefrontFiles?: StorefrontFiles,
  phoneConnector?: PhoneConnector,
  platformSend?: PlatformMailer,
  shopObjects?: StorefrontFiles,
  englishStorefronts?: ReadonlyMap<string, StorefrontTranslation>,
) {
  const fictionalDemo = "fictionalDemo" in backend && backend.fictionalDemo === true;
  const town = "store" in backend ? backend.town : undefined;
  const store = "store" in backend ? backend.store : backend;
  if ("store" in backend) englishStorefronts ??= backend.englishStorefronts;
  const translationFor = (shopId: string) => getLocale() === "en" ? englishStorefronts?.get(shopId) : undefined;
  const logs = new ShopLogs(store);
  const parentOwnerLogin = parentLogin(store);
  const managedAi = publicAi({ ...(store.memory ? { state: memoryAiState() } : {}) });
  paymentGateway = loggedPaymentGateway(paymentGateway, logs);
  const reportError = (error: unknown) => { logs.error(error); console.error(error); };
  const integration = integrationAlerts({ store, appOrigin: () => origin(), log: (event, data) => console.error(JSON.stringify({ event, ...data })) });
  const fileStorage = shopStorage(store, shopObjects);
  // Production shops keep Drive unless the deployment explicitly uses Cloud Storage.
  // A bucket for published storefronts alone must never switch private file storage.
  const cloudFiles = useCloudFiles(store, shopObjects);
  const syncConfig = cloudFiles ? fileStorage.syncConfig : syncDriveConfig;
  const syncPostFiles = cloudFiles ? fileStorage.syncPostFiles : syncDrivePosts;
  const connection = (shop: Shop) => cloudFiles ? shop.storage : shop.google;
  const fileToken = async (shop: Shop) => cloudFiles || store.memory ? "" :
    await store.ownerToken(shop) || fail(503, tr("店主の Google 再接続が必要です"));
  const designVersions = (shop: Shop, token: string) => cloudFiles ? storageDesignVersions(shop, fileStorage) :
    token ? driveDesignVersions(token) : demoDesignVersions(store);
  const crmFiles = customerFiles || (cloudFiles ? fileStorage.customerFiles : store.memory ? memoryCustomerFiles(store) : googleCustomerFiles);
  const inquiryStorage = (shop: Shop): InquiryFileStorage => async () => ({ files: crmFiles, token: await fileToken(shop) });
  const pageFiles = storefrontFiles || (store.memory ? memoryStorefrontFiles(store) : bucketStorefrontFiles());
  const ownerToken = (shop: Shop) => store.ownerToken(shop);
  // This server also runs beside real storefronts with a shared, live mail relay.
  const demoMailDisabled = async () => { throw Object.assign(new Error("Email is unavailable in the fictional demo."), { status: 503 }); };
  const serviceMail = fictionalDemo ? demoMailDisabled : platformSend || platformMailer();
  const ownerLogin = ownerEmailLogin(store, serviceMail, process.env.OWNER_EMAIL_ENTRY_PATH);
  const operatorMailReady = () => !fictionalDemo && !!(platformSend || process.env.PARENT_MAIL_URL || process.env.PLATFORM_GMAIL_REFRESH_TOKEN);
  const mailReady = async (shop: Shop) => !fictionalDemo && (operatorMailReady() || !!await ownerToken(shop));
  const mailForShop = async (shop: Shop, to: string, subject: string, text: string, cc: string[] = [], attachments: import("./google.ts").MailAttachment[] = []) => {
    if (fictionalDemo) return demoMailDisabled();
    if (operatorMailReady()) return serviceMail(to, subject, text, cc, attachments);
    const token = await ownerToken(shop);
    if (!token) throw Object.assign(new Error(tr("運営側のGmail送信設定が必要です。")), { status: 503 });
    await sendMail(token, to, subject, text, cc, attachments);
  };
  /** The demo customer arrives already registered, so a demo booking skips the member form. */
  const ensureDemoCustomer = async (customer: User, shopId: string) => {
    const key = `${shopId}:${customer.email}`;
    if (await store.get("customer", key)) return;
    await store.put("customer", key, {
      shopId, email: customer.email, name: customer.name, birthDate: "1990-01-01", gender: "not_specified", updatedBy: customer.email, updatedAt: new Date().toISOString(),
    });
  };
  const customerLoginLog = async (user: User) => {
    if (user.role !== "customer" || !user.shopId) return;
    try {
      const shop = await store.shop(user.shopId);
      if (shop && !isArchivedShop(shop) && !await operator(user, shop)) logs.activity(shop.id, user.email, "login");
    } catch { console.warn(JSON.stringify({ event: "customer_login_log_failed", shopId: user.shopId })); }
  };
  const customerEmailLogin = emailLogin(store, fictionalDemo ? demoMailDisabled : loginMailer || (async (shop, to, subject, text) => {
    if (shop.judge) { await enqueue(shop, "mail", { to, subject, body: text }); return; }
    await mailForShop(shop, to, subject, text);
  }));
  async function imageResponse(req: IncomingMessage, res: ServerResponse, shop: Shop, imageId: string, url: URL) {
    const view = z.enum(["original", "display", "thumbnail"]).parse(url.searchParams.get("view") || "original");
    const image = await menuImageResource(store, shop, imageId, crmFiles, () => fileToken(shop), view);
    res.setHeader("Cache-Control", "private, max-age=0, must-revalidate");
    res.setHeader("ETag", image.etag);
    const tags = String(req.headers["if-none-match"] || "").split(",").map(tag => tag.trim().replace(/^W\//, ""));
    if (tags.includes(image.etag) || tags.includes("*")) { res.writeHead(304); res.end(); return; }
    const data = await image.read();
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.end(JSON.stringify(data));
  }
  // The administrator's provider choice applies to every shop; a short cache keeps model calls cheap.
  type ProviderSetting = { provider: AiProvider; changedAt: string; changedBy: string };
  let providerCache: { value: AiProvider; at: number } | undefined;
  setProviderResolver(async () => {
    if (providerCache && Date.now() - providerCache.at < 10000) return providerCache.value;
    const value = (await store.get<ProviderSetting>("setting", "aiProvider"))?.provider || "vertex";
    providerCache = { value, at: Date.now() };
    return value;
  });
  /** Judge AI usage: one quota per judge, never restored by a reset. */
  const chargeJudge = (email: string) => store.locked(`judge-usage:${email}`, async () => {
    const usage = await store.get<JudgeUsage>("judgeUsage", email) || { email, count: 0 };
    if (usage.count >= judgeAiLimit()) fail(429, tr("審査用のAI利用回数の上限に達しました"));
    await store.put("judgeUsage", email, { ...usage, count: usage.count + 1, lastUsedAt: new Date().toISOString() });
  });
  /** Judge shops nest under the operator's "gemihub judges/<judge>" Drive folder. */
  async function judgeParent(shop: Shop, token: string) {
    if (!shop.judge) return undefined;
    const existing = await store.get<{ id: string }>("judgeFolder", shop.owner);
    if (existing) return existing.id;
    return store.locked("judge-folders", async () => {
      const again = await store.get<{ id: string }>("judgeFolder", shop.owner);
      if (again) return again.id;
      const connection = await store.get<DemoGoogle>("demoGoogle", "current") || fail(503, demoGoogleUnavailable());
      let root = connection.rootFolderId;
      if (!root) {
        root = await createFolder(token, "gemihub judges");
        await store.put("demoGoogle", "current", { ...connection, rootFolderId: root });
      }
      const id = await createFolder(token, shop.owner.split("@")[0], root);
      await store.put("judgeFolder", shop.owner, { id });
      return id;
    });
  }
  /** Read the stored documents when available, or generate them from the settings. */
  async function shopDocuments(shop: Shop) {
    const generated = documents(await effective(shop), shop.history);
    const files = connection(shop);
    if (!files) return generated;
    try {
      const token = await fileToken(shop);
      const read = (id: string) => cloudFiles ? fileStorage.readText(shop, id) : readDriveText(token, id);
      const [spec, history] = await Promise.all([read(files.specId), read(files.historyId)]);
      return { spec: spec.trim() ? spec : generated.spec, history: history.trim() ? history : generated.history };
    } catch (error) {
      reportError(error);
      return generated;
    }
  }
  /** Read-only material for the assistant's research layer: documents and operator-visible records. */
  async function shopData(shop: Shop): Promise<ShopData> {
    const config = await effective(shop);
    const now = new Date();
    const paypalTools = await paypal.toolsFor(shop);
    if (paypalTools) {
      const invoke = paypalTools.invoke;
      paypalTools.invoke = (name, args) => logs.forShop(shop.id, () => invoke(name, args));
    }
    return {
      documents: await shopDocuments(shop),
      today: dateIn(now, regionOf(config).timeZone),
      logs: logs.toolsFor(shop.id, days => articleAccess(shop, days), days => dailyTraffic(shop, days), days => conversionAnalytics(shop, days), days => monthlyTraffic(shop, days)),
      ...(paypalTools ? { paypal: paypalTools } : {}),
      records: async kind => {
        if (kind === "bookings") return (await store.bookings(shop.id)).map(booking => ({
          id: booking.id, start: booking.start, end: booking.end, status: booking.status,
          menu: bookingMenuName(config, booking),
          staff: bookingStaffName(config, booking.staffId),
          customer: booking.name, email: booking.customer, price: booking.price, ...(booking.phone ? { phoneBooking: true } : {}),
          ...(booking.payment ? { paid: booking.payment.amount, refund: booking.payment.cancellation ? { amount: booking.payment.cancellation.amount, status: booking.payment.cancellation.status } : undefined } : {}),
          ...(booking.transfers?.length ? { transfers: booking.transfers.map(entry => ({ at: entry.at, from: entry.from.name, to: entry.to.name, price: entry.price, discountPercent: entry.discountPercent, refundToPreviousHolder: { amount: entry.refund.amount, status: entry.refund.status } })) } : {}),
        }));
        if (kind === "inquiries") return (await inquiries(shop)).map(inquiry => ({ at: inquiry.at, name: inquiry.name, email: inquiry.email, phone: inquiry.phone, subject: inquiry.subject, status: inquiry.status, message: inquiry.message.slice(0, 500), replied: !!inquiry.reply, interactions: inquiry.interactions?.slice(-20).map(entry => ({ kind: entry.kind, at: entry.at, text: entry.text.slice(0, 500), delivery: entry.delivery })), historyTruncated: (inquiry.interactions?.length || 0) > 20 }));
        return customerSummaries(aggregateCustomers(await store.bookings(shop.id), await inquiries(shop, false), await store.records<CustomerNote>("customerNote", shop), now, undefined, await store.records<import("./customers.ts").CustomerRecord>("customer", shop)));
      },
    };
  }
  async function provisionShop(shop: Shop, config: ShopConfig, token: string) {
    if (cloudFiles) shop.storage = await fileStorage.provision(shop, config, token);
    else {
      if (shop.storage) fail(409, "Cloud Storage is required for this shop");
      shop.google = await provisionDrive(shop, config, token, await judgeParent(shop, token));
    }
  }
  const operator = async (user: User | undefined, shop: Shop) => {
    if (user?.proxyShopId && user.proxyShopId !== shop.id) return false;
    if (!user || user.authMethod === "email" || isArchivedShop(shop)) return false;
    if (user.authMethod === "owner-email" && isSalon((shop.published || shop.draft || sample).industry)) return false;
    if (user.email === shop.owner) return true;
    const account = await store.get<StaffAccount>("staffAccount", staffAccountKey(shop.id, user.email));
    if (account && !shop.published?.staff.some(staff => staff.id === account.staffId)) return false;
    const member = await store.get<StaffMember>("member", `${shop.id}:${user.email}`);
    return member?.accepted === true && member.status !== "revoked";
  };
  const assertOperator = async (user: User | undefined, shop: Shop) => {
    if (!(await operator(user, shop)))
      fail(403, tr("運営メンバーのみ利用できます"));
  };
  const assertOwner = (user: User | undefined, shop: Shop) => {
    if (user?.proxyShopId && user.proxyShopId !== shop.id) fail(403, tr("店主のみ利用できます"));
    if (isArchivedShop(shop) || user?.authMethod === "email" || user?.authMethod === "owner-email" && isSalon((shop.published || shop.draft || sample).industry) || user?.email !== shop.owner) fail(403, tr("店主のみ利用できます"));
  };
  const inquiries = (shop: Shop, history = true) => readInquiries(store, shop, history);
  const customersFor = async (shop: Shop, url: URL, history = true) => {
    const filter = customerFilterSchema.parse({ period: url.searchParams.get("period") ?? undefined, since: url.searchParams.get("since") ?? undefined });
    const now = new Date();
    return aggregateCustomers(await store.bookings(shop.id), await inquiries(shop, history), await store.records<CustomerNote>("customerNote", shop), now, customerSince(filter, now, regionOf(shop.published).timeZone), await store.records<import("./customers.ts").CustomerRecord>("customer", shop), regionOf(shop.published).timeZone);
  };
  // The owner answering the phone may take today's remaining slots, whatever online cut-offs apply.
  const phoneRules = (config: ShopConfig): ShopConfig => ({ ...config, rules: { ...config.rules, sameDay: true, leadMinutes: 0 } });
  // With prepayment on, cash stays same-day so it cannot hold later slots unpaid. Without it, online
  // bookings are unpaid too, so the phone may book any date they could.
  const phoneDate = (config: ShopConfig, requested?: string) => {
    const today = dateIn(new Date(), regionOf(config).timeZone);
    return config.rules.payment?.enabled ? today : requested || today;
  };
  const postsFor = async (shop: Shop) => (await store.records<Post>("post", shop)).filter(post => !post.deletedAt);
  const legacyArticleIds = new Map<string, Record<string, string>>();
  async function publishedArticleId(shop: Shop, category: string | undefined, key: string | undefined) {
    if (!category || !key || !articleKinds(shop.published).includes(category as "blogs" | "announcements")) fail(404, tr("記事がありません"));
    const path = `${category}/${key}`, release = shop.storefrontRelease;
    if (release && !release.paths.includes(storefrontFile(path, false, "ja"))) fail(404, tr("記事がありません"));
    if (release?.posts) return release.posts[path] || fail(404, tr("記事がありません"));
    // Compatibility for old releases: resolve their article IDs once, until the normal worker
    // rebuilds the release with its immutable route-to-ID manifest. New releases need no post reads.
    const cacheKey = `${shop.id}:${release?.id || "legacy"}`;
    let ids = legacyArticleIds.get(cacheKey);
    if (!ids) {
      ids = Object.fromEntries(publicPosts(await postsFor(shop)).map(post => [`${post.category}/${postKey(post)}`, post.id]));
      legacyArticleIds.set(cacheKey, ids);
      if (legacyArticleIds.size > 64) legacyArticleIds.delete(legacyArticleIds.keys().next().value!);
    }
    return ids[path] || fail(404, tr("記事がありません"));
  }
  async function articleAccess(shop: Shop, days: ArticleAccessDays): Promise<ArticleAccessResult> {
    const now = Date.now(), from = new Date(now - days * 86400000).toISOString(), to = new Date(now).toISOString();
    const posts = publicPosts(await postsFor(shop)).filter(post => articleKinds(shop.published).includes(post.category));
    const rows: ArticleAccessResult["rows"] = [];
    // Server-side count aggregations avoid downloading traffic logs or silently sampling busy shops.
    // Limit concurrent RPCs while counting every published article.
    for (let offset = 0; offset < posts.length; offset += 8) {
      rows.push(...await Promise.all(posts.slice(offset, offset + 8).map(async post => {
        const [views, uniqueBrowsers] = await Promise.all([store.countPostViews(shop.id, post.id, from, to), store.countPostVisitors(shop.id, post.id, from, to)]);
        return { postId: post.id, category: post.category, title: post.title, path: postPath(`/s/${shop.slug}`, post), views, uniqueBrowsers };
      })));
    }
    rows.sort((a, b) => b.views - a.views || a.postId.localeCompare(b.postId));
    const byCategory = { blogs: 0, announcements: 0 };
    for (const row of rows) byCategory[row.category] += row.views;
    return { days, from, to, total: byCategory.blogs + byCategory.announcements, byCategory, rows };
  }
  async function dailyTraffic(shop: Shop, days: ArticleAccessDays): Promise<SiteTrafficResult> {
    const timeZone = regionOf(shop.published).timeZone;
    const today = dateIn(new Date(), timeZone), dates: string[] = [];
    for (let offset = 0; offset < days; offset++) {
      const day = new Date(`${today}T00:00:00Z`);
      day.setUTCDate(day.getUTCDate() - offset); dates.push(day.toISOString().slice(0, 10));
    }
    const rows: SiteTrafficResult["rows"] = [];
    for (let offset = 0; offset < dates.length; offset += 8) rows.push(...await Promise.all(dates.slice(offset, offset + 8).map(day => store.countDailyTraffic(shop.id, day))));
    return { days, timeZone, totalViews: rows.reduce((sum, row) => sum + row.views, 0), rows };
  }
  async function conversionAnalytics(shop: Shop, days: ArticleAccessDays) {
    const config = await effective(shop), now = new Date();
    // Read each relevant kind independently so routine access logs cannot crowd out outcomes.
    const first = analyticsDates(days, now, regionOf(config).timeZone)[0];
    const from = new Date(Date.parse(`${first}T00:00:00Z`) - 86400000).toISOString();
    const groups = await Promise.all((["page_view", "booking_step", "activity"] as const).map(kind => store.queryShopLogs(shop.id, from, now.toISOString(), 20001, undefined, { kind })));
    return bookingAnalytics(config, await store.bookings(shop.id), groups.flat(), days, now, groups.some(rows => rows.length > 20000));
  }
  async function monthlyTraffic(shop: Shop, days: ArticleAccessDays): Promise<MonthlyTrafficResult> {
    const now = new Date(), timeZone = regionOf(shop.published).timeZone;
    const first = analyticsDates(days, now, timeZone)[0], from = zonedDate(first, "00:00", timeZone).toISOString(), to = now.toISOString();
    const [daily, logs] = await Promise.all([dailyTraffic(shop, days), store.queryShopLogs(shop.id, from, to, 20001, undefined, { kind: "page_view" })]);
    const uniqueCountsAvailable = logs.length <= 20000;
    const months = new Map<string, { date: string; views: number; visitors: Set<string> }>();
    for (const row of [...daily.rows].reverse()) {
      const date = row.date.slice(0, 7), month = months.get(date) || { date, views: 0, visitors: new Set<string>() };
      month.views += row.views; months.set(date, month);
    }
    if (uniqueCountsAvailable) for (const log of logs) {
      if (log.visitorKey) months.get((log.day || dateIn(new Date(log.at), timeZone)).slice(0, 7))?.visitors.add(log.visitorKey);
    }
    return { days, unit: "month", from: first, to, timeZone, totalViews: daily.totalViews, uniqueCountsAvailable,
      rows: [...months.values()].reverse().map(({ date, views, visitors }) => ({ date, views, uniqueBrowsers: uniqueCountsAvailable ? visitors.size : null })),
    };
  }
  // A missing or unreadable image is left out of the public page instead of blocking every save.
  async function storefrontImages(shop: Shop, posts: Post[]) {
    const token = await fileToken(shop);
    const images: Record<string, import("./menu-image-domain.ts").MenuImageData> = {};
    await forEachConcurrent([...new Set([...managedImageIds(shop.published!), ...publishedPostImageIds(posts)])], 4, async id => {
      try { images[id] = await readMenuImage(store, shop, id, crmFiles, token, "display"); }
      catch (error) { console.warn(`Storefront ${shop.id}: image ${id} left out of the public page`, error); }
    });
    return images;
  }
  const themeJobs = new Map<string, number>();
  // A job recorded before this server started cannot still be running here.
  const serverStartedAt = Date.now();
  // Runs the shop's first AI design outside any request; progress is saved so a retry can resume it.
  async function runThemeProposal(proposal: ThemeProposal) {
    if (themeJobs.get(proposal.shopId) === proposal.startedAt) return;
    themeJobs.set(proposal.shopId, proposal.startedAt);
    const finish = (update: Partial<ThemeProposal>, run?: ThemeRun) => store.locked(proposal.shopId, async () => {
      const latest = await store.get<ThemeProposal>("themeProposal", proposal.shopId);
      const shop = await store.shop(proposal.shopId);
      // A newer job or a reset supersedes this one's checkpoints and final result.
      if (!latest || latest.startedAt !== proposal.startedAt || latest.status !== "generating" || !shop || isArchivedShop(shop)) return;
      await store.transaction(async () => {
        if (run) await store.put("initialThemeRun", proposal.themeRunId, run);
        await store.put("themeProposal", proposal.shopId, { ...latest, ...update, updatedAt: Date.now() });
      });
    });
    try {
      const shop = await store.shop(proposal.shopId);
      if (!shop || isArchivedShop(shop)) return;
      const run = await withAiDeadline(visualGenerationTimeoutMs, async () => {
        const images = await readRequestImages(store, shop, proposal.imageIds, crmFiles, proposal.imageIds.length ? await fileToken(shop) : "");
        return (intelligence.initialTheme || createInitialTheme)({ config: proposal.config, request: proposal.request, images }, {
          state: await store.get<ThemeRun>("initialThemeRun", proposal.themeRunId),
          save: state => finish({}, state),
          checkContrast: candidate => (intelligence.themeContrast || checkInitialThemeContrast)(candidate, images),
        });
      });
      if (!run.candidate) throw new Error(tr("デザインを作成できませんでした"));
      await finish({ status: "ready", theme: run.candidate });
    } catch (error) {
      const message = error instanceof Error ? error.message.slice(0, 600) : tr("デザインを作成できませんでした");
      console.error(JSON.stringify({ event: "theme_proposal_failed", shopId: proposal.shopId, error: message }));
      await finish({ status: "failed", error: message }).catch(reportError);
    } finally {
      if (themeJobs.get(proposal.shopId) === proposal.startedAt) themeJobs.delete(proposal.shopId);
    }
  }
  async function startThemeProposal(input: Omit<ThemeProposal, "status" | "startedAt" | "updatedAt">) {
    const previous = await store.get<ThemeProposal>("themeProposal", input.shopId);
    const now = Date.now();
    const proposal: ThemeProposal = { ...input, status: "generating", startedAt: Math.max(now, (previous?.startedAt ?? 0) + 1), updatedAt: now };
    // Start only after the plan and its linked proposal are saved.
    await store.put("themeProposal", proposal.shopId, proposal);
    store.afterCommit(() => { void runThemeProposal(proposal).catch(reportError); });
    return proposal;
  }
  const proposalMatchesPlan = (proposal: ThemeProposal | undefined, plan: Plan) =>
    !!proposal && !!plan.themeProposal && proposal.themeRunId === plan.themeRunId && (!proposal.planId || proposal.planId === plan.id);
  async function themeProposalFor(shopId: string, planId: string | null) {
    if (planId === null) return store.get<ThemeProposal>("themeProposal", shopId);
    const [proposal, plan] = await Promise.all([
      store.get<ThemeProposal>("themeProposal", shopId),
      store.get<Plan>("plan", planId),
    ]);
    return plan?.shopId === shopId && proposalMatchesPlan(proposal, plan) ? proposal : undefined;
  }
  function themeProposalView(proposal: ThemeProposal | undefined) {
    if (!proposal || proposal.status === "dismissed" || proposal.status === "applied") return { status: "none" as const };
    const lost = proposal.status === "generating" && themeJobs.get(proposal.shopId) !== proposal.startedAt && (proposal.updatedAt < serverStartedAt || Date.now() - proposal.updatedAt > themeProposalStaleMs);
    return { status: lost ? "failed" as const : proposal.status, startedAt: proposal.startedAt, ...(proposal.status === "ready" ? { theme: proposal.theme } : {}), ...(lost ? { error: tr("デザインの作成が中断されました。もう一度作成できます。") } : proposal.error ? { error: proposal.error } : {}) };
  }
  async function assertPublicDesignDecided(shop: Shop) {
    if (shop.published && shop.publication !== "provisional") return;
    const proposal = await store.get<ThemeProposal>("themeProposal", shop.id);
    if (blocksPublication(themeProposalView(proposal).status)) fail(409, tr("お店専用のデザインを決めてから本番公開してください。"));
  }
  async function savePublicShop(shop: Shop, appliedTheme?: ThemeProposal) {
    const initial = await store.shop(shop.id);
    let previousBookings = await store.hasPreviousBookings(shop);
    const dropped: StorefrontRelease[] = [];
    async function prepareRelease() {
      if (!shop.published) return;
      try {
        const posts = await postsFor(shop);
        const build = buildStorefront(shop, publicPosts(posts), configuredOrigin(), await storefrontShell(), await storefrontImages(shop, posts), previousBookings, englishStorefronts?.get(shop.id));
        return await writeStorefront(pageFiles, shop.id, build, shop.storefrontRelease);
      } catch (error) {
        reportError(error);
        fail(503, tr("公開ページの保存に失敗しました。以前の公開ページは保持しています。同じ操作を再試行してください。"));
      }
    }
    let release = await prepareRelease();
    async function currentShop() {
      const current = await store.shop(shop.id);
      if (!current) fail(404, tr("お店がありません"));
      if (JSON.stringify(current.published) !== JSON.stringify(initial?.published) || current.publication !== initial?.publication)
        fail(409, tr("お店の状態が変わりました。画面を読み直してください。"));
      return current;
    }
    const current = await currentShop();
    // Only a changed configuration needs to commit between booking operations.
    // Refreshing files for the same configuration remains independent.
    const firstPublicRelease = shop.publication === "public" && !!shop.published &&
      (!current?.published || current.publication === "provisional");
    if (firstPublicRelease && !shop.judge && parentListingEnabled()) shop.parentListing = "pending";
    const save = async () => {
      if (release) {
        const releaseId = release.id;
        const history = [shop.storefrontRelease, ...shop.storefrontPrevious || []].filter((item): item is StorefrontRelease => !!item && item.id !== releaseId);
        shop.storefrontPrevious = history.slice(0, storefrontRetainedReleases);
        dropped.push(...history.slice(storefrontRetainedReleases));
        shop.storefrontRelease = release;
      }
      if (appliedTheme) await store.transaction(async () => {
        await store.saveShop(shop);
        await store.put("themeProposal", shop.id, { ...appliedTheme, status: "applied", updatedAt: Date.now() });
      });
      else await store.saveShop(shop);
      storefrontRetry.delete(shop.id);
    };
    if (JSON.stringify(current.published) === JSON.stringify(shop.published)) await save();
    else await store.locked(bookingLockKey(shop.id), async () => {
      await currentShop();
      // A customer's first booking can commit while the reservation shutdown page is being built.
      if (!previousBookings && await store.hasPreviousBookings(shop)) {
        previousBookings = true;
        if (release) dropped.push(release);
        release = await prepareRelease();
      }
      await save();
    });
    if (parentListingPending(shop)) scheduleParentListing(shop.id);
    // Only releases older than the retained ones are removed; a failed cleanup is retried on the next release.
    if (dropped.length) {
      const kept = [shop.storefrontRelease!, ...shop.storefrontPrevious || []];
      await forEachConcurrent(storefrontGarbage(shop.id, kept, dropped), 4, async path => { await pageFiles.remove(path).catch(error => console.warn(`Storefront ${shop.id}: could not delete ${path}`, error)); });
    }
  }
  function scheduleParentListing(shopId: string) {
    store.afterCommit(() => {
      logs.run(shopId, () => { void syncParentListing(store, shopId).catch(reportError); }, "sync_parent_listing");
    });
  }
  // Shops without a release from the current generator are rebuilt by the background loop; failures back off.
  const storefrontRetry = new Map<string, { at: number; delay: number }>();
  const storefrontCurrent = (shop: Shop) => !!shop.storefrontRelease && shop.storefrontRelease.renderer === storefrontRenderer;
  async function ensureStorefront(shop: Shop) {
    if (!shop.published || storefrontCurrent(shop) || shop.publishingPlanId) return;
    const retry = storefrontRetry.get(shop.id);
    if (retry && retry.at > Date.now()) return;
    try { await savePublicShop(shop); }
    catch (error) {
      if ((error as { status?: number })?.status === 409) throw error;
      const delay = Math.min((retry?.delay || 30000) * 2, 3600000);
      storefrontRetry.set(shop.id, { at: Date.now() + delay, delay });
      throw error;
    }
  }
  const effective = async (shop: Shop) => {
    if (shop.publishingPlanId)
      fail(503, tr("予約ページを更新中です。しばらくしてからお試しください。"));
    return shop.published!;
  };
  async function initialPlanFacts(plan: Plan, shop: Shop): Promise<Plan> {
    if (shop.published || !plan.requiresSetup || !plan.chat) return plan;
    const chat = await readConversation(store, shop, shop.owner, plan.chat.id).catch(error => { if (error?.status === 404) return undefined; throw error; });
    if (!chat) return plan;
    const reply = chat.messages.find(message => message.role === "assistant" && message.requestId === plan.chat!.requestId);
    if (!reply) return plan;
    const facts = initialInterviewFacts(chat.messages.filter(message => message.sequence <= reply.sequence), { industry: shop.draft?.industry });
    let config = plan.config;
    if (facts.reservationsEnabled !== undefined) config = { ...config, reservationsEnabled: facts.reservationsEnabled };
    if (facts.articles) config = { ...config, appearance: { accent: "sage", layout: "standard", imageUrl: "", ...config.appearance, articles: facts.articles } };
    config = initialIntroductionPages(config, facts.introductions);
    return JSON.stringify(config) === JSON.stringify(plan.config) ? plan : { ...plan, config, summary: planSummary(null, config) };
  }
  async function reviewVisual(shop: Shop, input: Omit<VisualReviewInput, "renderImages">, cache: VisualReviewInput["renderImages"] = {}) {
    const wholeFrame = input.screen === "theme" || input.screen === "initial-theme";
    const frameIds = (config: ShopConfig) => [...themeImageIds(config.appearance?.theme), ...(config.header.imageId ? [config.header.imageId] : [])];
    const pageId = input.screen.startsWith("page:") ? input.screen.slice(5) : undefined;
    const visibleIds = (config: ShopConfig) => pageId ? managedImageIds({ ...config, pages: config.pages.filter(page => page.id === pageId), menus: [], staff: [], screens: {} }) : managedImageIds(config);
    const required = new Set(wholeFrame ? [...frameIds(input.before), ...frameIds(input.after)] : [...visibleIds(input.before), ...visibleIds(input.after), ...(!pageId ? input.preview?.fixtures?.posts.flatMap(post => postImageIds(post.body)) || [] : [])]);
    const renderImages = { ...cache, ...Object.fromEntries(input.images.filter(image => required.has(image.id)).map(image => [image.id, { mimeType: image.mimeType, data: image.data }])) };
    const ids = [...required].filter(id => !renderImages[id]);
    const token = ids.length ? await fileToken(shop) : "";
    await forEachConcurrent(ids, 4, async id => { currentAiSignal()?.throwIfAborted();renderImages[id] = await readMenuImage(store, shop, id, crmFiles, token, "display"); });
    Object.assign(cache, renderImages);
    return (intelligence.visualReview || reviewRenderedVisual)({ ...input, renderImages });
  }
  async function enqueue(
    shop: Shop,
    type: Job["type"],
    data: Partial<Job> = {},
    id: string = randomUUID(),
  ) {
    // Judge access records mail without sending it.
    if (shop.judge && type === "mail") {
      if (await store.get("judgeMail", id)) return;
      await store.put("judgeMail", id, { id, shopId: shop.id, owner: shop.owner, to: data.to || "", ...(data.cc?.length ? { cc: data.cc } : {}), subject: data.subject || "", body: data.body || "", at: new Date().toISOString() } satisfies JudgeMail);
      return;
    }
    if (fictionalDemo && type === "mail") return;
    if (type === "posts" && !connection(shop)) {
      // Keep the intent visible as a blocked integration instead of silently discarding it.
      if (!store.memory) store.afterCommit(() => { void integration.recordBlocked({ shop, type: "drive", ...(data.mailKind ? { mailKind: data.mailKind } : {}) }).catch(reportError); });
      return;
    }
    if(await store.get("job",id))return;
    const mailKind = data.mailKind ?? (type === "mail" ? data.inquiryInteractionId ? "inquiry_reply" : data.reminder ? "reminder" : data.wishId ? "waitlist" : "booking" : undefined);
    await store.put("job", id, {
      id,
      shopId: shop.id,
      type,
      attempts: 0,
      createdAt: new Date().toISOString(),
      locale: getLocale(),
      ...(mailKind ? { mailKind } : {}),
      ...data,
    });
  }
  async function flushJobs(shop: Shop, type: Job["type"]) {
    if (type === "posts" && !connection(shop) || type === "mail" && !await mailReady(shop)) return;
    const token = await fileToken(shop);
    // Delivery state is informational: a failed save must not change whether mail is resent or stop later jobs.
    const markDelivery = async (id: string | undefined, delivery: NonNullable<InquiryInteraction["delivery"]>, to?: string) => {
      if (!id) return;
      try {
        const entry = await store.get<InquiryInteraction>("inquiryInteraction", id);
        if (entry?.shopId === shop.id) await store.put("inquiryInteraction", entry.id, { ...entry, delivery, ...(to ? { to } : {}) });
      } catch (error) { reportError(error); }
    };
    const recordObsolete = async (job: Job) => {
      job.terminalReason = "obsolete";
      await store.delete("job", job.id);
      await integration.recordObsolete({ shop, job }).catch(reportError);
    };
    let reminderState: Promise<[Booking[], Set<string>]> | undefined;
    for (const job of (await store.list<Job>("job")).filter(
      // Post pages wait for an in-flight publish/restore; mail is never held back by it.
      (j) => j.shopId === shop.id && j.type === type && !(shop.publishingPlanId && j.type === "posts"),
    )) {
      await requestLocale.run(job.locale || "ja", async () => {
        let attachmentsRead = false;
        try {
          if (job.wishId) {
            const wish = await store.get<SlotWish>("slotWish", job.wishId);
            if (!wish || wish.shopId !== shop.id || wish.customer !== job.to) {
              await recordObsolete(job);
              return;
            }
          }
          if (job.reminder) {
            const [bookings, listed] = await (reminderState ??= Promise.all([store.bookings(shop.id), listedBookingIds(store, shop)]));
            if (!shop.published || !reminderCurrent(bookings.find(b => b.id === job.reminder!.bookingId), job.reminder, listed)) {
              await recordObsolete(job);
              return;
            }
          }
          if (job.type === "posts") {
            const posts=await postsFor(shop);
            await syncPostFiles(shop,posts,token,async()=>await store.saveShop(shop),config=>menuImageSnapshot(store,shop,config,crmFiles,token,publishedPostImageIds(posts)),job.postId);
          } else {
            const to = job.inquiryInteractionId ? await inquiryMailRecipient(store, shop, job.inquiryInteractionId) : job.to!;
            if (!to) {
              job.terminalReason = "unavailable";
              await markDelivery(job.inquiryInteractionId, "failed");
              await integration.recordFailure({ shop, job, error: Object.assign(new Error("recipient missing"), { code: "RECIPIENT_MISSING" }), final: true }).catch(reportError);
              await store.delete("job", job.id);
              return;
            }
            const attachments = await Promise.all((job.attachments || []).map(async file => ({ name: file.name, mimeType: file.mimeType, data: await readAttachment(crmFiles, shop, token, file) })));
            attachmentsRead = true;
            await mailForShop(shop, to, job.subject!, job.body!, job.cc, attachments);
            await markDelivery(job.inquiryInteractionId, "sent", to);
          }
          job.terminalReason = "sent";
          await store.delete("job", job.id);
          await integration.recordSuccess({ shop, job }).catch(reportError);
        } catch (err) {
          const at = new Date().toISOString();
          const firstFailure = !job.firstFailedAt;
          job.error = err instanceof Error ? err.message : tr("連携エラー");
          job.attempts++;
          job.lastAttemptAt = at;
          if (firstFailure) job.firstFailedAt = at;
          const attached = !!job.attachments?.length;
          const final = !!((job.inquiryInteractionId || attached) && (job.attempts >= maxInquiryMailAttempts || attached && !attachmentsRead && attachmentUnavailable(err)));
          const result = await integration.recordFailure({ shop, job, error: err, final }).catch(error => { reportError(error); return undefined; });
          if (result) {
            job.lastErrorClass = result.errorClass;
            job.lastErrorCode = result.errorCode;
            job.incidentId = result.incident.id;
            job.incidentIds = result.incidentIds;
          }
          if (final) {
            reportError(err);
            job.terminalReason = "failed_final";
            await markDelivery(job.inquiryInteractionId, "failed");
            await store.delete("job", job.id);
            return;
          }
          await markDelivery(job.inquiryInteractionId, "retrying");
          await store.put("job", job.id, job);
        }
      });
    }
  }
  // File exports mutate object IDs also used by publication, so their callers
  // retain the configuration lock. Delivery never runs file-export jobs.
  const flushFiles = (shop: Shop) => flushJobs(shop, "posts");
  /** Scheduled runs also queue reminders and opening alerts. Failing to queue them must never hold back mail already waiting. */
  const flushMail = async (shop: Shop, scheduled = false) => {
    const latest = scheduled ? await store.shop(shop.id) : undefined;
    const openings = latest ? await readWaitlistOpenings(store, latest, wish => availableSlots(store, latest, latest.published!, wish.date, wish.menuId, wish.staffId, calendar, undefined, wish.optionIds)).catch(error => { reportError(error); }) : undefined;
    await store.locked(mailLockKey(shop.id), async () => {
      const fresh = await store.shop(shop.id);
      if (!fresh) return;
      const queueMail = (id: string, mail: Partial<Job>) => enqueue(fresh, "mail", mail, id);
      if (scheduled) await queueBookingReminders(store, fresh, queueMail).catch(error => { reportError(error); });
      if (openings) await queueWaitlistNotices(store, fresh, { openings, listings: () => waitlistListings(fresh), enqueue: queueMail }).catch(error => { reportError(error); });
      await flushJobs(fresh, "mail");
    });
  };
  async function notify(
    shop: Shop,
    config: ShopConfig,
    to: string,
    subject: string,
    text: string,
    cc?: string[],
    attachments?: CustomerAttachment[],
    meta: Partial<Job> = {},
  ) {
    if (cc) {
      const recipients = new Map(cc.map(address => [address.toLowerCase(), address]));
      recipients.delete(to.toLowerCase());
      await enqueue(shop, "mail", { to, cc: [...recipients.values()], subject, body: text, ...meta, ...(attachments?.length ? { attachments } : {}) });
      return;
    }
    for (const address of new Set([to, config.notificationEmail]))
      await enqueue(shop, "mail", { to: address, subject, body: text, ...meta, ...(attachments?.length ? { attachments } : {}) });
  }
  const payments = paymentService(store, paymentGateway, async (booking, event) => {
    const shop = await store.shop(booking.shopId);
    if (!shop?.published) return;
    const config = shop.published;
    // Reconciliation also runs without an HTTP request (and from another user's UI language).
    const locale = booking.locale || shop.locale || (await store.get<{ locale: "ja" | "en" }>("shopLocale", shop.id))?.locale || getLocale();
    return requestLocale.run(locale, async () => {
      const key = `${booking.id}:${event}`;
      const activity = () => {
        if (event === "paid" && !booking.transfers?.length) logs.activity(booking.shopId, booking.customer, "booking_completed", booking.id);
        else if (booking.status === "cancelled") logs.activity(booking.shopId, booking.customer, "booking_cancelled", booking.id);
      };
      if (await store.get("paymentNotice", key)) { activity(); return; }
      const refund = booking.payment?.cancellation;
      const status = refund ? { completed: tr("返金完了"), pending: tr("返金確認中"), awaiting_funds: tr("お店で返金手続きの確認中"), retrying: tr("返金処理中（自動で再確認します）"), not_required: tr("返金なし"), manual_review: tr("返金の確認が必要です。お店にお問い合わせください") }[refund.status] : booking.status === "no_show" ? tr("無断キャンセルを記録しました（返金なし）") : tr("支払い完了・予約確定");
      await store.transaction(async () => {
        await notify(shop, config, booking.customer, `${config.name} ${refund ? tr("予約キャンセル・返金") : booking.status === "no_show" ? tr("予約の状態が変更されました") : tr("ご予約を承りました")}`,
          tr("{0} 様\n予約: {1}\nメニュー: {2}{3}\n支払額: {4}\n{5}{6}", booking.name, new Date(booking.start).toLocaleString(intlLocale(), { timeZone: regionOf(config).timeZone, timeZoneName: "short" }), bookingMenuName(config, booking), booking.message ? tr("\nメッセージ: {0}", booking.message) : "", formatMinor(booking.payment!.amount, booking.payment!.currency, intlLocale()), status, refund ? tr("\n返金額: {0}", formatMinor(refund.amount, booking.payment!.currency, intlLocale())) : tr("\n返金条件: {0}", policyText(booking.payment!.policy))), event === "paid" ? [shop.owner, config.notificationEmail] : undefined, undefined, { mailKind: refund ? "cancellation" : booking.status === "no_show" ? "booking" : "booking_confirmation", bookingId: booking.id, bookingStart: booking.start });
        await store.put("paymentNotice", key, { at: new Date().toISOString() });
        activity();
      });
    });
  });
  const shopWhen = (config: ShopConfig, at: string) => new Date(at).toLocaleString(intlLocale(), { timeZone: regionOf(config).timeZone, timeZoneName: "short" });
  async function transferNotice(transfer: Transfer, booking: Booking, event: TransferEvent) {
    const key = `transfer:${transfer.id}:${event}`;
    const activity = () => {
      if (event === "listed") logs.activity(transfer.shopId, transfer.seller, "booking_cancellation_requested", booking.id, transfer.id);
      else if (event === "sold") {
        const recipient = booking.transfers?.find(entry => entry.id === transfer.id)?.to.customer || transfer.buyer?.customer;
        if (recipient) logs.activity(transfer.shopId, recipient, "booking_completed", booking.id, transfer.id);
      } else logs.activity(transfer.shopId, transfer.seller, "booking_cancelled", booking.id);
    };
    if (await store.get("paymentNotice", key)) { activity(); return; }
    const shop = await store.shop(transfer.shopId);
    if (!shop?.published) return;
    const config = shop.published;
    const money = (amount: number) => formatMinor(amount, transfer.currency, intlLocale());
    const visit = tr("予約: {0}\nメニュー: {1}", shopWhen(config, booking.start), bookingMenuName(config, booking));
    await store.transaction(async () => {
      if (event === "listed")
        await notify(shop, config, transfer.seller, tr("{0} キャンセルを受け付けました", config.name),
          tr("{0} 様\n{1}\n返金予定額: {6}（{5}%）\n代わりに利用する方が見つかると、返金額が{2}に増えます。\n空き枠の割引率: {3}%\n受付期限: {4}\n予約が入るか受付期限を過ぎると、返金額が確定します。期限前に始まった支払いの確認を待つ場合があります。\nほかの方の支払い開始前なら、マイページからキャンセルを取り消して元の予約に戻せます。", transfer.sellerName, visit, money(transfer.price), transfer.discountPercent, shopWhen(config, transfer.deadline), transfer.unsold.percent, money(transfer.unsold.amount)), []);
      else if (event === "sold") {
        const entry = booking.transfers?.find(entry => entry.id === transfer.id);
        // A delayed notice may run after another transfer; address the holder from this sale.
        const recipient = entry?.to || { customer: transfer.buyer?.customer || "", name: transfer.buyer?.name || "" };
        const refund = entry ? { completed: tr("返金完了"), pending: tr("返金確認中"), awaiting_funds: tr("お店で返金手続きの確認中"), retrying: tr("返金処理中（自動で再確認します）"), manual_review: tr("返金の確認が必要です。お店にお問い合わせください") }[entry.refund.status] : "";
        await notify(shop, config, transfer.seller, tr("{0} 代わりの予約が入りました", config.name),
          tr("{0} 様\n{1}\n代わりに利用する方の予約が入り、返金額が増えました。\n返金額: {2}\n{3}", transfer.sellerName, visit, money(transfer.price), refund), []);
        // A cash replacement has no account to notify, and the operator who took the call made the change.
        if (transfer.replacedBy) {
          await store.put("paymentNotice", key, { at: new Date().toISOString() });
          return;
        }
        await notify(shop, config, recipient.customer, tr("{0} ご予約を承りました（お得な空き枠）", config.name),
          tr("{0} 様\n{1}\n支払額: {2}\nお得な空き枠からのご予約が確定しました。\n返金条件（お支払い額に対して）: {3}", recipient.name, visit, money(transfer.price), policyText(transfer.policy)), []);
        await notify(shop, config, config.notificationEmail, tr("{0} 代わりの予約が入りました", config.name),
          tr("{0}\n{1} 様 → {2} 様\n支払額: {3}（新しい支払いと同額を元の予約者へ返金。お店の受取総額は変わりません）", visit, transfer.sellerName, recipient.name, money(transfer.price)), [shop.owner]);
        // Booking operations never wait for file/configuration work. Keep the
        // history intent in the same transaction as the notices; apply it later
        // under the configuration lock so publication cannot overwrite it.
        await store.put("transferHistory", transfer.id, { shopId: shop.id, entry: { at: entry?.at || new Date().toISOString(), summary: tr("キャンセル枠の予約が成立：{0} {1}（{2} 様 → {3} 様、{4}を支払い・同額を返金）", shopWhen(config, booking.start), bookingMenuName(config, booking), transfer.sellerName, recipient.name, money(transfer.price)) } });
        await enqueue(shop, "posts", {}, `transfer-history:${transfer.id}`);
      } else
        await notify(shop, config, transfer.seller, tr("{0} キャンセルの返金額が確定しました", config.name),
          tr("{0} 様\n{1}\n受付期限を過ぎたため、キャンセル受付時の返金予定額（{2}%返金・{3}）で確定しました。返金の状況は別のメールとマイページでお知らせします。", transfer.sellerName, visit, transfer.unsold.percent, money(transfer.unsold.amount)), []);
      await store.put("paymentNotice", key, { at: new Date().toISOString() });
      activity();
    });
  }
  const transfers = transferService(store, paymentGateway, payments, transferNotice);
  /** Open discounted listings for matching wishes; the seller's identity never reaches a notice. */
  async function waitlistListings(shop: Shop) {
    const config = shop.published!, now = Date.now(), listings: WaitlistListing[] = [];
    for (const t of await transfers.forShop(shop.id)) {
      const booking = t.phase === "listed" && Date.parse(t.deadline) > now ? (await store.get<Checkout>("checkout", t.bookingId))?.booking : undefined;
      if (booking?.status === "active") listings.push({ id: t.id, bookingId: t.bookingId, seller: t.seller, start: booking.start, end: booking.end, menuId: booking.menuId, staffId: booking.staffId, menu: bookingMenuName(config, booking), price: t.price, currency: t.currency, discountPercent: t.discountPercent, deadline: t.deadline, busy: buyerBusy(t, now) });
    }
    return listings;
  }
  /** Customers never see earlier holders' identities or payment IDs. */
  const customerBooking = (booking: Booking): Booking => {
    const { transfers: history, requestKey: _requestKey, ...rest } = booking;
    return history?.length ? { ...rest, message: "", transferredIn: true } : rest;
  };
  async function cancellationQuote(c: Checkout, config: ShopConfig, at = new Date().toISOString()) {
    const p = c.booking.payment!;
    if (p.cancellation) return p.cancellation;
    const listed = await transfers.active(c.shopId, c.booking.id);
    if (listed) return { ...listed.unsold, transfer: { id: listed.id, price: listed.price, deadline: listed.deadline } };
    const quote = refundQuote(p.amount, c.booking.start, at, p.policy, "customer");
    const { terms } = reservationsEnabled(config) && bookingTransferable(config, c.booking) ? await transfers.quote(c, at) : {};
    return { ...quote, ...(terms ? { transfer: { price: terms.price, deadline: terms.deadline } } : {}) };
  }
  const transferCheckoutView = (t: Transfer) => ({ id: t.id, phase: t.buyer?.phase || "expired", expires: t.buyer?.expires || 0, approvalUrl: t.buyer?.phase === "awaiting_approval" ? t.buyer.approvalUrl : undefined, review: !!t.buyer?.review, amount: t.price, currency: t.currency });
  async function operatorTransfers(shopId: string) {
    return (await transfers.forShop(shopId)).map(t => ({ id: t.id, bookingId: t.bookingId, phase: t.phase, price: t.price, currency: t.currency, discountPercent: t.discountPercent, deadline: t.deadline, buying: buyerBusy(t), review: !!t.buyer?.review, unsold: t.unsold.amount }));
  }
  const reconcilePayments = (shopId: string) => store.locked(bookingLockKey(shopId), async () => {
    if (await store.shop(shopId)) { await payments.reconcile(shopId); await transfers.reconcile(shopId); }
  });
  const paypal = paypalOps({
    store,
    gateway: paymentGateway,
    reconcile: async shopId => {
      if (!await store.shop(shopId)) return;
      await payments.reconcile(shopId);
      await transfers.reconcile(shopId);
    },
    closeTransfer: async (shopId, transferId) => {
      const transfer = (await transfers.forShop(shopId)).find(item => item.id === transferId);
      if (!transfer) fail(404, tr("この空き枠の受付は終了しています"));
      await transfers.close(transfer);
    },
    sync: checkout => payments.sync(checkout),
    recordHistory: async (shopId, entry) => {
      await store.put("paypalHistory", digest(`${shopId}:${entry.at}:${entry.summary}`), { shopId, entry });
    },
    notifyOwner: async (shop, subject, body) => {
      if (shop.judge) return;

      const config = shop.published;
      const cc = config?.notificationEmail && config.notificationEmail.toLowerCase() !== shop.owner.toLowerCase() ? [config.notificationEmail] : undefined;
      await enqueue(shop, "mail", { to: shop.owner, ...(cc ? { cc } : {}), subject, body });
    },
    summarize: async (items, locale) => {
      const payload = items.map(item => ({
        kind: item.kind, severity: item.severity, target: item.target, amount: item.amount, currency: item.currency,
        paypalId: item.paypalId, elapsedHours: item.elapsedHours, since: item.since,
      }));
      try {
        const raw = await generateJson({
          system: tr("お店のPayPal対応アラートを、店主向けに2〜4文で簡潔に要約してください。対象の選定・金額・操作の可否は変えず、渡された項目だけを説明する。実行は提案せず、必要な確認を短く伝える。回答はJSONのみ。"),
          contents: [{ role: "user", parts: [{ text: JSON.stringify(payload) }] }],
          schema: { type: "object", properties: { text: { type: "string", maxLength: 1200 } }, required: ["text"] },
          timeoutMs: 15000,
        });
        const text = JSON.parse(raw).text;
        return typeof text === "string" ? text : undefined;
      } catch { return undefined; }
    },
    appOrigin: origin,
  });
  async function applyPaymentHistory(shop: Shop) {
    type Pending = { shopId: string; entry: Shop["history"][number]; applied?: boolean };
    const pending = (await Promise.all(["transferHistory", "paypalHistory"].map(async collection =>
      (await store.entries<Pending>(collection, shop)).filter(row => !row.value.applied).map(row => ({ ...row, collection }))
    ))).flat();
    if (!pending.length) return;
    await store.transaction(async () => {
      shop.history.push(...pending.map(row => row.value.entry));
      await store.saveShop(shop);
      for (const row of pending) await store.put(row.collection, row.id, { ...row.value, applied: true });
    });
  }
  const syncPaymentHistory = (shopId: string) => store.locked(shopId, async () => {
    const shop = await store.shop(shopId);
    if (shop) await applyPaymentHistory(shop);
  });
  const syncFiles = (shopId: string) => store.locked(shopId, async () => {
    const fresh = await store.shop(shopId);
    if (!fresh) return;
    await applyPaymentHistory(fresh);
    await flushFiles(fresh);
    // Converts old publications and refreshes releases from an older generator.
    await ensureStorefront(fresh).catch(error => console.error(`Storefront ${fresh.id}: background release failed`, error));
  });
  async function publishConfiguration(fresh: Shop, plan: Plan, publication = fresh.publication || (fresh.published ? "public" : "provisional"), menusOnly = false, actor?: User, appliedTheme?: ThemeProposal) {
    if (cloudFiles && fresh.google && !fresh.storage) fail(409, tr("既存のDriveファイルをCloud Storageへ移行してください。"));
    const timed = async <T,>(phase: string, work: () => Promise<T>): Promise<T> => {
      const started = Date.now();
      if (!store.memory) console.info(JSON.stringify({ event: "publication_phase", shopId: fresh.id, planId: plan.id, phase, state: "started" }));
      try { return await work(); }
      finally { if (!store.memory) console.info(JSON.stringify({ event: "publication_phase", shopId: fresh.id, planId: plan.id, phase, state: "finished", durationMs: Date.now() - started })); }
    };
    if (fresh.lastPublishedPlanId === plan.id) return { ok: true, url: `/s/${fresh.slug}` };
    if (plan.base !== fresh.revision) fail(409, tr("本番の内容が変わりました。最新の内容を読み直してください"));
    if (!plan.approved) fail(409, tr("先にプランを承認してください"));
    if (publication === "public") await assertPublicDesignDecided(fresh);
    if (publication === "public" && !canPublishShop(plan.config)) fail(400, fresh.publication === "public" ? tr("公開中のお店には、予約できるメニューが1件以上必要です。") : tr("本番公開する前に、予約できるメニューを1件以上登録してください。"));
    if (
      fresh.published && connection(fresh) &&
      !fresh.publishingPlanId &&
      JSON.stringify(plan.source) !==
        JSON.stringify(await effective(fresh))
    )
      fail(
        409,
        tr("お店の設定が更新されています。最新の内容でプランを作り直してください"),
      );
    if (fresh.publishingPlanId && fresh.publishingPlanId !== plan.id)
      fail(409, tr("公開中のプランを先に完了してください"));
    if (isSalon(plan.config.industry) && actor?.authMethod === "owner-email") fail(403, tr("サロンの公開にはGoogleログインが必要です。"));
    await validateMenuImages(store, fresh, plan.config);
    const history = [
      ...fresh.history,
      {
        at: new Date().toISOString(),
        summary: plan.summary.join(listSeparator("、")),
        ...(plan.request ? { request: plan.request } : {}),
      },
    ];
    // Operational saves (menus, hours, staff…) leave the design untouched and must not consume version slots.
    const designChanged = !fresh.published || !sameDesign(fresh.published, plan.config);
    const token = await fileToken(fresh);
    const versions = designVersions(fresh, token);
    if (cloudFiles || token) {
      fresh.publishingPlanId = plan.id;
      await store.saveShop(fresh);
      try {
        await provisionShop(fresh, plan.config, token);
        await store.saveShop(fresh);
        if (designChanged) await timed("backup", () => preserveDesignVersion(fresh, plan.id, versions, async () => store.saveShop(fresh)));
        await timed("storage", async () => syncConfig(
          { ...fresh, history },
          plan.config,
          token,
          async () => await store.saveShop(fresh),
          menusOnly && !designChanged ? { kind: "menus" } : plan.scope,
          await menuImageSnapshot(store, fresh, plan.config, crmFiles, token),
        ));
      } catch (error) {
        fresh.publishingError =
          error instanceof Error ? error.message : tr("保存処理のエラー");
        await store.saveShop(fresh);
        reportError(error);
        fail(
          503,
          tr("保存・反映を完了できませんでした。同じ画面から再試行してください。処理中は予約受付を停止しています。"),
        );
      }
      delete fresh.publishingPlanId;
      delete fresh.publishingError;
    } else if (designChanged) {
      await preserveDesignVersion(fresh, plan.id, versions, async () => store.saveShop(fresh));
    }
    const entry = history.at(-1)!;
    if (designChanged) nextDesignPublication(fresh, entry.at, entry.summary);
    fresh.published = plan.config;
    fresh.publication = publication;
    fresh.draft = null;
    fresh.history = history;
    fresh.revision++;
    fresh.lastPublishedPlanId = plan.id;
    retireDesignVersions(fresh);
    await timed("storefront", () => savePublicShop(fresh, appliedTheme));
    await pruneDesignVersions(fresh, versions, async () => store.saveShop(fresh)).catch(reportError);
    if (!menusOnly && (!plan.scope || plan.scope.kind === "shared" || plan.scope.kind === "theme" || plan.scope.kind === "content")) await enqueue(fresh, "posts");
    // The public release and the complete design snapshot are committed. Article exports retry in the durable worker.
    return { ok: true, url: `/s/${fresh.slug}` };
  }
  const rate = new Map<
    string,
    {
      n: number;
      until: number;
    }
  >();
  const telemetryAllowed = (key: string, limit: number) => {
    const now = Date.now(), name = `telemetry:${key}`, current = rate.get(name);
    const entry = current && current.until > now ? current : { n: 0, until: now + 60000 };
    rate.set(name, entry);
    if (rate.size > 10000) for (const [id, value] of rate) if (value.until <= now) rate.delete(id);
    return ++entry.n <= limit;
  };
  const agentic = agenticSite({ fictionalDemo, bookings: shopId => store.bookings(shopId), allowed: telemetryAllowed });
  const limitTelemetry = (key: string) => {
    if (!telemetryAllowed(key, 240)) fail(429, tr("少し時間をおいてお試しください"));
  };

  const phoneLocale = async (shop: Shop) => shop.locale || (await store.get<{ locale: "ja" | "en" }>("shopLocale", shop.id))?.locale || "ja";
  /**
   * Deterministic side of an AI phone call. The model only chooses words and tool arguments;
   * this host enforces the same availability, menu prices and booking rules as the operator form.
   */
  const phoneHostFor = (shop: Shop, config: ShopConfig, settings: ReturnType<typeof phoneSettingsOf>, caller: string, callSid: string, existingCustomerKey?: string): PhoneHost => {
    const customerKey = existingCustomerKey || phoneKey(caller);
    const customerEmail = customerKey.startsWith("tel:") ? undefined : customerKey;
    const timeZone = regionOf(config).timeZone;
    const today = () => dateIn(new Date(), timeZone);
    // Mail goes out right away, but the caller never waits on Gmail. The scheduled run retries a failure.
    const sendNow = () => { void flushMail(shop).catch(reportError); };
    // The model may rewrite the start it was given, with an offset or as shop-local time.
    const instantOf = (value: string) => {
      const local = value.match(/^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2})(?::\d{2}(?:\.\d+)?)?$/);
      const time = local ? zonedDate(local[1], local[2], timeZone).getTime() : Date.parse(value);
      return Number.isFinite(time) ? new Date(time).toISOString() : value;
    };
    const requestedDate = (requested?: string) => {
      const allowed = config.rules.payment?.enabled ? today() : requested || today();
      return z.iso.date().safeParse(allowed).success ? allowed : today();
    };
    const resultOf = (fresh: ShopConfig, booking: Booking) => ({
      ok: true as const, bookingId: booking.id, start: booking.start, menuName: bookingMenuName(fresh, booking),
      staffName: bookingStaffName(fresh, booking.staffId), price: booking.price, currency: currencyOf(regionOf(fresh)), cash: true as const,
    });
    return {
      async availability(input) {
        if (!settings.cashBookings) fail(409, tr("電話での現金予約は現在受け付けていません。オンライン予約をご案内ください。"));
        const selection = requirePhoneMenuSelection(config, input.menuId, input.optionIds || []);
        const date = requestedDate(input.date);
        const slots = await availableSlots(store, shop, phoneRules(config), date, input.menuId, input.staffId, calendar, undefined, input.optionIds || []);
        return {
          date, today: today(), prepayment: !!config.rules.payment?.enabled,
          selection: { menuId: input.menuId, optionIds: selection.optionIds, names: selection.items.map(item => item.name), price: selection.price, duration: selection.duration },
          slots: slots.map(slot => ({ ...slot, staffName: bookingStaffName(config, slot.staffId), label: new Date(slot.start).toLocaleString(intlLocale(), { timeZone, timeZoneName: "short" }) })),
        };
      },
      async book(requested, actionId) {
        const input = { ...requested, start: instantOf(requested.start) };
        if (!settings.cashBookings) fail(409, tr("電話での現金予約は現在受け付けていません。オンライン予約をご案内ください。"));
        const result = await store.locked(bookingLockKey(shop.id), async () => {
          const fresh = await store.shop(shop.id) || fail(404, tr("お店がありません"));
          const freshConfig = fresh.published || fail(409, tr("先にお店を公開してください"));
          const selection = requirePhoneMenuSelection(freshConfig, input.menuId, input.optionIds || []);
          const sameOptions = (booking: Booking) => JSON.stringify([...(booking.optionIds || [])].sort()) === JSON.stringify([...(input.optionIds || [])].sort());
          const details = JSON.stringify([input.name, input.menuId, input.start, input.staffId || "", [...(input.optionIds || [])].sort()]);
          const requestKey = `phone-ai:${callSid}:${actionId || digest(details)}`;
          const id = digest(`${fresh.id}:${requestKey}`), existing = await store.get<Booking>("booking", id);
          if (existing) {
            if (existing.status !== "active" || existing.name !== input.name || existing.menuId !== input.menuId || existing.start !== input.start || (input.staffId && existing.staffId !== input.staffId) || !sameOptions(existing)) fail(409, tr("空き枠の内容が変わりました。空き状況を確認し直してください。"));
            return resultOf(freshConfig, existing);
          }
          // The model may repeat a booking under a new tool-call ID; one call never holds it twice.
          const repeated = (await store.bookings(fresh.id)).find(booking => booking.status === "active" && booking.requestKey?.startsWith(`phone-ai:${callSid}:`) && booking.name === input.name && booking.menuId === input.menuId && booking.start === input.start && (!input.staffId || booking.staffId === input.staffId) && sameOptions(booking));
          if (repeated) return resultOf(freshConfig, repeated);
          const now = new Date().toISOString(), actor = `phone-ai:${callSid}`;
          const date = requestedDate(dateIn(input.start, timeZone));
          const slot = (await availableSlots(store, fresh, phoneRules(freshConfig), date, input.menuId, input.staffId, calendar, undefined, input.optionIds || [])).find(item => item.start === input.start);
          if (!slot) fail(409, tr("この時間は予約できません。空き状況を更新してください"));
          const booking: Booking = {
            id, requestKey, shopId: fresh.id, customer: customerKey, name: input.name, phone: caller, message: input.message || "",
            menuId: input.menuId, price: selection!.price, ...(selection!.optionIds.length ? { optionIds: selection!.optionIds, items: selection!.items } : {}),
            ...slot!, status: "active", createdAt: now, updatedBy: actor, updatedAt: now,
          };
          await store.transaction(async () => {
            await store.saveBooking(booking);
            if (!customerEmail) await ensurePhoneCustomer(store, fresh.id, input.name, caller, actor);
          });
          logs.activity(fresh.id, customerKey, "booking_completed", booking.id);
          await notify(fresh, freshConfig, freshConfig.notificationEmail, tr("AI電話で現金予約を受け付けました"),
            tr("{0} 様\n{1} {2}\nメニュー: {3}\n支払い: 来店時に現金 {4}\n折り返し先: {5}", input.name, new Date(booking.start).toLocaleString(intlLocale(), { timeZone, timeZoneName: "short" }), bookingStaffName(freshConfig, booking.staffId), bookingMenuName(freshConfig, booking), formatMoney(booking.price, currencyOf(regionOf(freshConfig)), intlLocale()), caller) + (input.message ? tr("\nメッセージ: {0}", input.message) : ""), []).catch(reportError);
          return resultOf(freshConfig, booking);
        });
        sendNow();
        return result;
      },
      async inquire(input) {
        // The same message within one call is one inquiry, whatever tool-call ID repeats it.
        const key = digest(JSON.stringify([callSid, input.name, input.reason]));
        const requestId = `${key.slice(0, 8)}-${key.slice(8, 12)}-4${key.slice(13, 16)}-8${key.slice(17, 20)}-${key.slice(20, 32)}`;
        const actor = `phone-ai:${callSid}`;
        const { created, repeated } = await store.locked(shop.id, async () => {
          const repeated = !!await store.get("inquiryCreateRequest", digest(`${shop.id}:manual-inquiry:${requestId}`));
          const created = await writeInquiry(store, shop, actor, undefined, "create", {
            requestId, name: input.name, email: customerEmail || "", phone: caller, subject: tr("AI電話受付"), message: input.reason, source: "phone",
          }, async () => undefined);
          if (!customerEmail) await ensurePhoneCustomer(store, shop.id, input.name, caller, actor);
          return { created, repeated };
        });
        const inquiry = "inquiry" in created ? created.inquiry : undefined;
        if (!inquiry) fail(500, tr("お問い合わせを記録できませんでした"));
        if (repeated) return { ok: true, inquiryId: inquiry.id };
        await notify(shop, config, config.notificationEmail, tr("AI電話でお問い合わせを受け付けました"),
          tr("{0} 様\n折り返し先: {1}\n用件: {2}\nあとで折り返してください。", input.name, caller, input.reason), []).catch(reportError);
        sendNow();
        return { ok: true, inquiryId: inquiry.id };
      },
      async cancel(input) {
        const actor = `phone-ai:${callSid}`;
        const result = await store.locked(bookingLockKey(shop.id), async () => {
          const fresh = await store.shop(shop.id) || fail(404, tr("お店がありません"));
          const published = fresh.published || fail(409, tr("先にお店を公開してください"));
          const now = new Date();
          const start = input.start && instantOf(input.start);
          const candidates = (await store.bookings(fresh.id)).filter(booking =>
            !booking.payment && samePhoneNumber(booking.phone, caller) &&
            (!input.start || booking.start === start || dateIn(booking.start, timeZone) === input.start) &&
            (input.bookingId ? booking.id === input.bookingId : booking.status === "active" && Date.parse(booking.start) > now.getTime()));
          if (!candidates.length) return { ok: false as const, message: tr("この番号で受け付けた現金予約が見つかりません。オンライン予約の変更・キャンセルはオンラインでお願いします。") };
          if (!input.bookingId) return {
            ok: false as const, message: tr("キャンセルする予約の日時とメニューを確認し、お客様の了承を得てください。"),
            choices: candidates.map(booking => ({ bookingId: booking.id, start: booking.start, menuName: bookingMenuName(published, booking), staffName: bookingStaffName(published, booking.staffId) })),
          };
          const booking = candidates[0];
          const cancelled = { ok: true as const, bookingId: booking.id, message: tr("予約をキャンセルしました。返金はありません。") };
          if (booking.status === "cancelled" && booking.updatedBy === actor) return cancelled;
          if (booking.status !== "active" || Date.parse(booking.start) <= now.getTime()) return { ok: false as const, message: tr("この予約はすでに処理済みです。") };
          booking.status = "cancelled"; booking.updatedBy = actor; booking.updatedAt = now.toISOString();
          await store.transaction(async () => {
            await store.saveBooking(booking);
            await syncCouponUse(store, booking);
            await notify(fresh, published, published.notificationEmail, tr("AI電話で現金予約のキャンセルを受け付けました"),
              tr("{0} 様\n{1}\nこの予約はキャンセルされました。返金はありません。", booking.name, new Date(booking.start).toLocaleString(intlLocale(), { timeZone, timeZoneName: "short" })), []).catch(reportError);
            const recipient = normalizeEmail(booking.customer);
            if (z.email().safeParse(recipient).success && recipient !== normalizeEmail(published.notificationEmail)) {
              await notify(fresh, published, recipient, `${published.name} ${tr("予約をキャンセルしました")}`,
                tr("{0} 様\n予約: {1}\nメニュー: {2}", booking.name, new Date(booking.start).toLocaleString(intlLocale(), { timeZone, timeZoneName: "short" }), bookingMenuName(published, booking)) + "\n" + tr("予約をキャンセルしました。返金はありません。"), []).catch(reportError);
            }
          });
          logs.activity(fresh.id, booking.customer, "booking_cancelled", booking.id);
          return cancelled;
        });
        if (result.ok) sendNow();
        return result;
      },
      async recordCall(result) {
        logs.forShop(shop.id, () => logs.record({
          kind: "phone", ok: result.outcome !== "error", operation: "phone_call",
          outcome: result.outcome, transcript: result.transcript.slice(0, 10000), callId: result.callSid,
          customerKey: customerLogKey(shop.id, customerKey),
          ...(result.bookingId ? { bookingId: result.bookingId } : {}), ...(result.inquiryId ? { inquiryId: result.inquiryId } : {}),
          durationMs: Math.max(0, Date.parse(result.endedAt) - Date.parse(result.startedAt)),
          ...(result.error ? { issue: result.error.slice(0, 300) } : {}),
        }, digest(`${shop.id}:phone-call:${result.callSid}`)));
        if (result.inquiryId) {
          const transcript = result.transcript.trim() || tr("AIが電話を受け付けました。");
          // The parts share a time and read from the start, whichever way a view sorts by time.
          let part = 0;
          for (let offset = 0; offset < transcript.length;) {
            let end = Math.min(offset + 5000, transcript.length);
            if (end < transcript.length && /[\uD800-\uDBFF]/.test(transcript[end - 1])) end--;
            const text = transcript.slice(offset, end);
            offset = end;
            if (!text.trim()) continue;
            const position = part++;
            await store.locked(shop.id, () => writeInquiry(store, shop, `phone-ai:${callSid}`, result.inquiryId, "interactions", {
              requestId: randomUUID(), kind: "phone", text,
            }, async () => undefined, result.endedAt, position)).catch(reportError);
          }
        }
        if (result.outcome !== "booking" && result.outcome !== "inquiry" && result.outcome !== "answered" && result.outcome !== "cancelled") {
          await notify(shop, config, config.notificationEmail, tr("AI電話で対応できなかった着信がありました"),
            tr("発信者: {0}\n結果: {1}\n{2}", caller, result.outcome, [result.error, result.transcript.slice(0, 500)].filter(Boolean).join("\n")), []).catch(reportError);
          sendNow();
        }
      },
    };
  };

  const server = createServer((req, res) => logs.run(undefined, () => requestLocale.run(localeForRequest(req), async () => {
    const started = Date.now();
    const route = logRoute((req.url || "/").split("?")[0]);
    const operation = `${["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"].includes(req.method || "") ? req.method : "OTHER"} ${route}`;
    logs.setOperation(operation);
    // close covers both completed and aborted responses, once, in the request's async context.
    res.once("close", AsyncResource.bind(() => logs.record({ kind: "access", operation, ok: res.writableFinished && res.statusCode < 400, status: res.writableFinished ? res.statusCode : 499, durationMs: Date.now() - started })));
    res.setHeader("Content-Language", getLocale());
    res.setHeader("Vary", "Cookie, X-Gemihub-Language, Accept-Language");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "same-origin");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader(
      "Content-Security-Policy",
      "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; connect-src 'self'; frame-src https://www.google.com https://maps.google.com; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
    );
    try {
      const url = new URL(req.url || "/", origin());
      const path = url.pathname;
      const method = req.method || "GET";
      const host = (req.headers.host || "").split(":")[0].toLowerCase();
      const appHost = new URL(origin()).hostname;
      if (town && host === town.sampleHost) return await town.sample(req, res);
      if (town && host === town.host) {
        if (await managedAi.handle(req, res, [town.origin])) return;
        return await town.serve(req, res, url);
      }
      if (town && host === appHost && (path === "/town" || path === "/town/") && ["GET", "HEAD"].includes(method)) {
        return redirect(res, town.origin + "/" + url.search);
      }
      if (path === "/favicon.ico" && (method === "GET" || method === "HEAD")) {
        res.setHeader("Cache-Control", "no-cache");
        return redirect(res, "/assets/gemihub-mark.png");
      }
      if (path === "/lp" && host === appHost && (method === "GET" || method === "HEAD")) {
        let shell: string;
        try { shell = await readFile(resolve("dist/index.html"), "utf8"); }
        catch { fail(404, tr("画面を表示するには npm run build を実行してください")); }
        res.setHeader("Content-Type", "text/html; charset=utf-8");
        res.setHeader("Cache-Control", "no-cache");
        res.end(method === "HEAD" ? undefined : renderLanding(shell!));
        return;
      }
      // The LP demo video and its poster frame. Like the LP itself, they need no database.
      if (/^\/lp\/[a-z0-9-]+\.(?:mp4|jpg)$/.test(path) && host === appHost && (method === "GET" || method === "HEAD")) {
        let data: Buffer;
        try { data = await readFile(resolve("dist", `.${path}`)); }
        catch { fail(404, tr("見つかりません")); }
        const video = path.endsWith(".mp4");
        res.setHeader("Content-Type", video ? "video/mp4" : "image/jpeg");
        res.setHeader("Cache-Control", "no-cache");
        // Safari plays a video only from a server that answers byte-range requests.
        const range = video ? /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || "") : null;
        if (video) res.setHeader("Accept-Ranges", "bytes");
        if (range && (range[1] || range[2])) {
          const size = data!.length;
          const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
          const end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
          if (start > end || start >= size) { res.writeHead(416, { "Content-Range": `bytes */${size}` }); res.end(); return; }
          res.writeHead(206, { "Content-Range": `bytes ${start}-${end}/${size}`, "Content-Length": end - start + 1 });
          res.end(method === "HEAD" ? undefined : data!.subarray(start, end + 1));
          return;
        }
        res.end(method === "HEAD" ? undefined : data!);
        return;
      }
      if (path === "/sw.js" && host === appHost && (method === "GET" || method === "HEAD")) {
        res.setHeader("Content-Type", "application/javascript; charset=utf-8");
        res.setHeader("Cache-Control", "no-store");
        res.setHeader("Service-Worker-Allowed", "/");
        res.end(method === "HEAD" ? undefined : await readFile(resolve("dist/sw.js"), "utf8"));
        return;
      }
      if ((path === "/policy" || path === "/terms") && host === appHost && (method === "GET" || method === "HEAD")) {
        res.setHeader("Content-Type", "text/html; charset=utf-8");
        res.setHeader("Cache-Control", "no-cache");
        res.end(method === "HEAD" ? undefined : renderLegal(path === "/policy" ? "policy" : "terms", cloudFiles));
        return;
      }
      // Judge shops disappear when judge access ends; a reset archives the previous shop.
      const allShops = (await store.list<Shop>("shop")).filter(shop => !isArchivedShop(shop) && (!shop.judge || judgeActive()));
      if (path === "/.well-known/gemihub-domain" && method === "GET" && host !== appHost) {
        const domainShop = allShops.find(s => s.domainVerified && s.domain === host);
        if (domainShop) {
          res.setHeader("Cache-Control", "no-store");
          return json(res, { shopId: domainShop.id, domain: host });
        }
      }
      const hosted =
        host !== appHost
          ? allShops.find(
              (s) =>
                s.published &&
                ((s.domainVerified && s.domain === host) ||
                  (process.env.SITE_DOMAIN &&
                    host === `${s.slug}.${process.env.SITE_DOMAIN}`)),
            )
          : undefined;
      if (host !== appHost && !hosted) fail(404, tr("お店が見つかりません"));
      const publicHost = !!hosted;
      if (await managedAi.handle(req, res, [publicHost ? `https://${host}` : origin(), ...(!publicHost && process.env.AGENT_PARENT_URL ? [new URL(process.env.AGENT_PARENT_URL).origin] : [])])) return;
      const ownerLogId = path.match(/^\/api\/shops\/([^/]+)(?:\/|$)/)?.[1];
      const publicLogSlug = path.match(/^\/(?:api\/public|s)\/([^/]+)(?:\/|$)/)?.[1];
      const logShop = hosted || allShops.find(shop => ownerLogId ? shop.id === ownerLogId : !!publicLogSlug && shop.slug === publicLogSlug && !!shop.published);
      if (logShop) logs.bind(logShop.id);
      // A shop's agent bundle and read-only MCP server. Public, and answered
      // before any session is read: other origins fetch these without credentials.
      const agentRoute = agentic.route(path, publicHost);
      if (agentRoute) {
        const agentShop = publicHost ? hosted : allShops.find(shop => shop.slug === agentRoute.slug);
        if (agentShop?.published && supportsShopAgent(agentShop.published) && agentShop.publication !== "provisional")
          return await agentic.handle(req, res, { id: agentShop.id, slug: agentShop.slug, config: translationFor(agentShop.id)?.config || agentShop.published }, agentRoute, publicHost ? { origin: `https://${host}`, base: "" } : appSite(origin(), agentShop.slug));
        // On a shop's own host these paths may belong to its other pages; under /s/<slug> nothing else lives here.
        if (!publicHost) return json(res, { error: tr("見つかりません") }, 404);
      }
      if (path === "/phone/incoming" && method === "POST") {
        const params = await formBody(req);
        const credentials = twilioCredentials();
        const signature = String(req.headers["x-twilio-signature"] || "");
        const verify = (process.env.TWILIO_SKIP_SIGNATURE === "true" && process.env.NODE_ENV !== "production") || (!!credentials.token && validTwilioSignature(credentials.token, origin() + (req.url || ""), params, signature));
        const reply = (xml: string) => { res.writeHead(200, { "Content-Type": "text/xml; charset=utf-8", "Cache-Control": "no-store" }); res.end(xml); };
        if (!verify) { res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" }); res.end("invalid signature"); return; }
        const to = params.To || "", from = params.From || "", callSid = params.CallSid || randomUUID();
        const japaneseLine = judgePhoneSettings("ja"), englishLine = judgePhoneSettings("en");
        const judgeLine = samePhoneNumber(japaneseLine?.twilioNumber, to) ? japaneseLine
          : samePhoneNumber(englishLine?.twilioNumber, to) ? englishLine : undefined;
        const japaneseForward = samePhoneNumber(params.ForwardedFrom, japaneseLine?.twilioNumber);
        const caller = judgeLine ? judgeCallerNumber(from) : callerNumber(from);
        const originalShops = judgeLine
          ? allShops.filter(candidate => !candidate.judge && samePhoneNumber(phoneSettingsOf(candidate).twilioNumber, to)) : [];
        let pinAccess = false;
        let originalAccess = false;
        let shop = judgeLine ? undefined : allShops.find(candidate => samePhoneNumber(phoneSettingsOf(candidate).twilioNumber, to));
        const originalCaller = judgeCallerNumber(process.env.PHONE_ORIGINAL_CALLER || "");
        // This private operator exception applies only through the configured 050 forwarding line.
        if (judgeLine && japaneseForward && originalCaller && samePhoneNumber(caller, originalCaller)) {
          if (originalShops.length !== 1) return reply(requestLocale.run("ja", () => twimlSay(tr("この電話番号は現在ご利用いただけません。"), "ja-JP")));
          shop = originalShops[0];
          originalAccess = true;
        }
        if (judgeLine && !originalAccess) {
          const locale = judgeLine === japaneseLine || japaneseForward ? "ja" : "en";
          const language = locale === "ja" ? "ja-JP" : "en-US";
          const denied = () => reply(requestLocale.run(locale, () => twimlSay(tr("暗証番号を確認できませんでした。しばらくしてからおかけ直しください。"), language)));
          if (!caller) return reply(requestLocale.run(locale, () => twimlSay(tr("恐れ入りますが、番号を通知しておかけ直しください。"), language)));
          const attemptText = url.searchParams.get("pinAttempt");
          const attempt = attemptText === null ? 0 : /^[1-3]$/.test(attemptText) ? Number(attemptText) : 4;
          const speech = url.searchParams.get("speech") === "1" || attempt > 0 && !params.Digits;
          const gather = (retry: boolean) => reply(requestLocale.run(locale, () => twimlGatherPin(
            `${origin()}/phone/incoming?pinAttempt=${attempt + 1}${speech ? "&speech=1" : ""}`,
            (retry && speech ? tr("キー入力を確認できない場合は、8桁の番号を1桁ずつお話しください。電話のキーでも入力できます。")
              : retry ? tr("暗証番号が違うか、お店が利用できません。8桁の暗証番号をもう一度入力してください。")
              : tr("審査用のお店をご利用の場合は、8桁の暗証番号を電話のキーで入力してください。")), language, speech)));
          if (!attempt) return gather(false);
          if (attempt > 3 || !params.CallSid) return denied();
          if (!params.Digits && !params.SpeechResult) return attempt < 3 ? gather(true) : denied();
          const pin = params.Digits || spokenPhonePin(params.SpeechResult);
          // Bound guesses across calls too. Keys contain only a digest of the caller, never its number or PIN.
          const allowed = await store.locked(`judge-phone-pin:${digest(caller)}`, async () => {
            const key = digest(caller), now = Date.now();
            const previous = await store.get<{ count: number; until: number }>("judgePhonePinAttempts", key);
            const counter = previous && previous.until > now ? previous : { count: 0, until: now + 15 * 60000 };
            if (counter.count >= 10) return false;
            await store.put("judgePhonePinAttempts", key, { ...counter, count: counter.count + 1 });
            return true;
          });
          if (!allowed) return denied();
          const matches = /^\d{8}$/.test(pin || "")
            ? allShops.filter(candidate => candidate.judge && secretMatches(pin!, judgePhonePin(candidate.id))) : [];
          // In the unlikely event of a PIN collision, never select somebody else's shop.
          if (matches.length !== 1) return attempt < 3 ? gather(true) : denied();
          shop = matches[0];
          pinAccess = true;
        }
        // Twilio sends no language preference; the caller hears the shop's language.
        if (shop) requestLocale.enterWith(japaneseForward ? "ja" : await phoneLocale(shop));
        const sayLanguage = getLocale() === "en" ? "en-US" : "ja-JP";
        if (!shop) return reply(twimlSay(tr("この電話番号は現在ご利用いただけません。"), sayLanguage));
        logs.bind(shop.id);
        const settings = originalAccess ? phoneSettingsOf(shop) : judgeLine || phoneSettingsOf(shop);
        const recordOutcome = (outcome: "blocked" | "closed" | "error", transcript = "") => logs.forShop(shop.id, () => logs.record({
          kind: "phone", ok: outcome !== "error", operation: "phone_call", outcome, callId: callSid, transcript,
        }, digest(`${shop.id}:phone-call:${callSid}`)));
        if (!settings.enabled) { recordOutcome("closed"); return reply(twimlSay(tr("この電話番号は現在ご利用いただけません。"), sayLanguage)); }
        if (!shop.published || !phoneLiveConfigured(await currentProvider()) || !credentials.token.trim()) { recordOutcome("error"); return reply(twimlSay(tr("ただいま電話受付をご利用いただけません。お手数ですが、しばらくしてからおかけ直しください。"), sayLanguage)); }
        if (!withinPhoneHours(settings, new Date(), regionOf(shop.published).timeZone)) { recordOutcome("closed"); return reply(twimlSay(tr("ただいま電話受付の時間外です。営業時間内におかけ直しください。"), sayLanguage)); }
        if (!caller) {
          recordOutcome("blocked", tr("非通知または番号不明の着信"));
          return reply(twimlSay(tr("恐れ入りますが、番号を通知しておかけ直しください。"), sayLanguage));
        }
        const base = process.env.PHONE_STREAM_ORIGIN || origin();
        return reply(twimlConnect(base, shop.id, callSid, caller, pinAccess ? "pin" : false, japaneseForward ? "ja" : undefined));
      }
      const adminPage = path === "/admin" || path === "/admin/";
      const townAdmin = path === "/admin/town" || path.startsWith("/admin/town/");
      const adminApi = path.startsWith("/api/admin/") || path === "/admin/google/connect";
      const adminScope = !publicHost && (adminPage || townAdmin || adminApi || path === "/api/session" || path === "/");
      const s = await session(store, req, adminScope ? "admin" : "shop");
      const user = s?.user && ((isJudgeEmail(s.user.email) && !judgeActive()) ||
        (s.user.authMethod === "admin" && !isAdmin(s.user.email))) ? undefined : s?.user;
      if (!proxyPathAllowed(user, path)) fail(403, tr("店主のみ利用できます"));
      const adminUser = siteAdmin(user);
      const pageRequest = method === "GET" || method === "HEAD";
      if (!publicHost && pageRequest) {
        if (adminPage && town && adminUser && url.searchParams.get("next") === "town") return redirect(res, "/admin/town/");
        if (path === "/admin/") return redirect(res, "/admin" + url.search);
        if (path === "/" && user?.authMethod === "admin") return redirect(res, "/admin");
      }
      if (town && !publicHost && townAdmin) {
        if (!adminUser && pageRequest && ["/admin/town", "/admin/town/"].includes(path)) return redirect(res, "/admin?next=town");
        if (!adminUser) fail(404, tr("見つかりません"));
        if (path === "/admin/town") return redirect(res, "/admin/town/");
        return await town.admin(req, res, adminUser.email);
      }
      const savedJudgeOwner = async () => {
        const id = cookie(req, "gemihub_judge_owner");
        if (!id || !judgeActive()) return;
        const saved = await store.get<{ user: User; expires: number }>("session", digest(id));
        if (!saved?.user.judge || saved.expires <= Date.now()) return;
        const owner = await store.get<User>("user", saved.user.email);
        const shop = owner?.shopId ? await store.shop(owner.shopId) : undefined;
        if (!owner?.judge || owner.role !== "owner" || owner.shopId !== saved.user.shopId || !shop?.judge || shop.owner !== owner.email) return;
        if (user && isJudgeCustomerEmail(user.email) && user.shopId !== shop.id) return;
        return { id, expires: saved.expires, owner, shop };
      };
      const rememberJudgeOwner = async (shopId: string) => {
        if (publicHost || !user?.judge || user.role !== "owner" || user.shopId !== shopId) return;
        const owner = await store.get<User>("user", user.email);
        const shop = await store.shop(shopId);
        if (!judgeActive() || !owner?.judge || owner.shopId !== shopId || shop?.owner !== owner.email || !shop.judge) return;
        const expires = Math.min(s!.expires, judgeUntil()!.getTime());
        appendCookie(res, `gemihub_judge_owner=${cookie(req, "gemihub_session")}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${Math.max(0, Math.floor((expires - Date.now()) / 1000))}${origin().startsWith("https:") ? "; Secure" : ""}`);
      };
      if (user?.judge) {
        // Judge AI calls share one quota per judge, charged once per request before the first model call.
        aiUsage.enterWith({ charge: () => chargeJudge(user.email) });
      }
      // A shop published before static releases is converted once; repeated failures wait for the backoff instead of rebuilding per request.
      const firstStorefront = async (id: string, requiredPage?: string) => {
        if ((storefrontRetry.get(id)?.at || 0) > Date.now()) { res.setHeader("Retry-After", "60"); fail(503, tr("公開ページを読み込めません。しばらくしてからお試しください。")); }
        const shop = await store.locked(id, async () => {
          const current = await store.shop(id) || fail(404, tr("お店がありません"));
          assertStorefrontAccess(current);
          if (!current.storefrontRelease || (requiredPage && !current.storefrontRelease.paths.includes(requiredPage))) await ensureStorefront(current);
          return current;
        });
        if (!shop.storefrontRelease) { res.setHeader("Retry-After", "60"); fail(503, tr("公開ページを読み込めません。しばらくしてからお試しください。")); }
        return shop;
      };
      const assertStorefrontAccess = (shop: Shop) => {
        // A judge's own trial customer may use the judge's provisional shop; nobody else may.
        const trialCustomer = !!shop.judge && !!user && isJudgeCustomerEmail(user.email) && user.shopId === shop.id;
        if (shop.publication === "provisional" && (user?.email !== shop.owner || user?.authMethod === "email") && !trialCustomer)
          fail(user ? 403 : 401, tr("仮公開中のため、このページを用意したユーザーのログインが必要です"));
        if (shop.publication === "provisional") {
          res.setHeader("Vary", "Cookie, X-Gemihub-Language, Accept-Language");
          res.setHeader("X-Robots-Tag", "noindex, nofollow");
        }
        if (shop.judge) res.setHeader("X-Robots-Tag", "noindex, nofollow");
      };
      if (method !== "GET" && method !== "HEAD") {
        if (req.headers.origin !== (publicHost ? `https://${host}` : origin()))
          checkOrigin(req);
        if (!/^\/api\/public\/[^/]+\/(?:page-views|activity|booking-events)$/.test(path)) {
          const key = `${req.socket.remoteAddress}:${path}`;
          const current = rate.get(key);
          const entry =
            current && current.until > Date.now()
              ? current
              : { n: 0, until: Date.now() + 60000 };
          if (++entry.n > 60) fail(429, tr("少し時間をおいてお試しください"));
          rate.set(key, entry);
          if (rate.size > 10000)
            for (const [k, v] of rate) if (v.until < Date.now()) rate.delete(k);
        }
      }
      if (path === "/api/parent-login/num05" && method === "POST" && !publicHost) {
        return json(res, await parentOwnerLogin.issue(String(req.headers.authorization || ""), await body(req, 2000), origin()));
      }
      if (path === "/auth/parent-login" && method === "GET" && !publicHost) {
        res.setHeader("Cache-Control", "no-store");
        res.setHeader("Referrer-Policy", "no-referrer");
        return redirect(res, await parentOwnerLogin.redeem(url.searchParams.get("ticket") || "", res));
      }
      if (path === "/health" && (method === "GET" || method === "HEAD")) {
        res.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
        res.end(method === "HEAD" ? undefined : JSON.stringify({ ok: true }));
        return;
      }
      if (cloudFiles && path === "/api/platform/invitations" && method === "POST" && !publicHost) {
        const secret = process.env.PARENT_INTEGRATION_SECRET || "";
        if (secret.length < 32 || !secretMatches(String(req.headers.authorization || ""), `Bearer ${secret}`)) fail(403, tr("招待元を確認できません。"));
        const invitation = z.object({ email: z.email(), name: z.string().min(1).max(100), industry: z.enum(["restaurant", "other", "nail", "hair"]), senderEmail: z.email().optional() }).parse(await body(req, 2000));
        if (isSalon(invitation.industry)) return json(res, await ownerLogin.inviteSalon(invitation, origin(), req.socket.remoteAddress || "unknown", invitation.senderEmail));
        return json(res, await ownerLogin.request(invitation, origin(), req.socket.remoteAddress || "unknown", true, invitation.senderEmail));
      }
      if (cloudFiles && ["/api/owner-login", "/api/owner-login/info", "/api/owner-login/verify"].includes(path) && method === "POST" && !publicHost) {
        const input = await body(req, 2000);
        if (path === "/api/owner-login") return json(res, await ownerLogin.request(input, origin(), req.socket.remoteAddress || "unknown"));
        if (path === "/api/owner-login/info") return json(res, await ownerLogin.info(input, origin()));
        const owner = await ownerLogin.verify(input, origin());
        await login(store, res, owner);
        return json(res, { ok: true, redirectTo: "/" });
      }
      if (path === "/api/session" && method === "GET") {
        const provider = await currentProvider();
        const judgeOwner = !publicHost ? await savedJudgeOwner() : undefined;
        const judgeShop = user?.judge && user.role === "owner" && user.shopId ? await store.shop(user.shopId) : undefined;
        return json(res, {
          user: user
            ? {
                email: user.email,
                name: user.name,
                role: user.role,
                ...(user.authMethod === "owner-email" ? { authMethod: user.authMethod } : {}),
                shopId: user.shopId,
                ...(user.role === "owner" && user.legacyNotes ? { legacyNotes: true } : {}),
                ...(user.role === "owner" && user.accessPending ? { accessPending: true } : {}),
                ...(user.judge ? { judge: true } : {}),
                ...(adminUser ? { admin: true } : {}),
              }
            : null,
          demo: demoEnabled(),
          fileStorage: cloudFiles ? "gcs" : "drive",
          aiName: provider === "openai" ? "GPT" : "Gemini",
          hosted: hosted?.slug,
          invite: accessPasswordEnabled(),
          assistantVoice: liveConfigured(provider),
          ...(user && isJudgeCustomerEmail(user.email) ? { judgeCustomer: true } : {}),
          ...(user?.judge ? { judgePublished: !!(judgeShop?.judge && !judgeShop.judge.archivedAt && judgeShop.owner === user.email && judgeShop.published) } : {}),
          ...(judgeOwner && judgeOwner.owner.email !== user?.email ? { judgeOwnerAvailable: true } : {}),
        });
      }
      if (path === "/api/legacy-notes/check" && method === "POST" && !publicHost) {
        if (cloudFiles) return json(res, { error: tr("旧ノートの引き継ぎ確認は不要です。ログインし直してください。") }, 410);
        if (user?.role !== "owner") fail(403, tr("店主としてログインしてください"));
        const saved = await store.get<User>("user", user.email);
        if (!saved?.refreshToken) fail(403, tr("Google のアクセス権を再承認してください"));
        const { force } = z.object({ force: z.boolean().optional() }).parse(await body(req));
        if (!force) {
          let accessToken: string;
          try { accessToken = (await clients(saved.refreshToken).auth.getAccessToken()).token || ""; }
          catch { fail(401, tr("Google のアクセス権を再承認してください")); }
          if (await hasLegacyNotes(accessToken)) fail(409, tr("旧設定が残っています。kiokuflowでデータの引き継ぎを完了してから、もう一度確認してください。"));
        }
        const own = allShops.find(shop => shop.owner === user.email) || await store.createShop(user.email, regionForRequest(req));
        const updated: User = { ...saved, shopId: own.id, legacyNotes: false, ...(force ? { legacyNotesSkipped: true } : {}) };
        await store.put("user", user.email, updated);
        await login(store, res, updated);
        return json(res, { success: true });
      }
      if (path === "/api/logout" && method === "POST") {
        const id = cookie(req, "gemihub_session");
        if (id) await store.delete("session", digest(id));
        const secure = origin().startsWith("https:") ? "; Secure" : "";
        appendCookie(res, `gemihub_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secure}`);
        appendCookie(res, `gemihub_judge_owner=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secure}`);
        return json(res, { ok: true });
      }
      if (path === "/auth/complete" && method === "GET") {
        const key = digest(url.searchParams.get("ticket") || "");
        const ticket = await store.take<{
          user: User;
          host: string;
          expires: number;
          slug: string;
        }>("ticket", key);
        if (!ticket || ticket.host !== host || ticket.expires < Date.now())
          fail(400, tr("ログインの有効期限が切れました"));
        if (ticket.user.judge) {
          const owner = await store.get<User>("user", ticket.user.email);
          const shop = owner?.shopId ? await store.shop(owner.shopId) : undefined;
          if (publicHost || !judgeActive() || !owner?.judge || owner.role !== "owner" || owner.shopId !== ticket.user.shopId || !shop?.judge || shop.owner !== owner.email)
            fail(400, tr("ログインの有効期限が切れました"));
          await login(store, res, owner, judgeUntil()!.getTime());
          appendCookie(res, `gemihub_judge_owner=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${origin().startsWith("https:") ? "; Secure" : ""}`);
          return redirect(res, "/");
        }
        await login(store, res, ticket.user);
        await customerLoginLog(ticket.user);
        const shop = ticket.user.shopId ? await store.shop(ticket.user.shopId) : undefined;
        return redirect(res, `${publicHost ? "/" : `/s/${ticket.slug}`}?pane=${customerStartPane(shop?.published, shop && await store.hasPreviousBookings(shop))}`);
      }
      const staffLogin = path.match(/^\/api\/staff-login\/([^/]+)$/);
      if (staffLogin && method === "GET" && !publicHost) {
        const shop = allShops.find(s => s.id === staffLogin[1] && s.published) || fail(404, tr("お店がありません"));
        return json(res, { name: shop.published!.name, configured: !!process.env.GOOGLE_CLIENT_ID });
      }
      if (path === "/auth/google" && method === "GET" && !publicHost) {
        if (!process.env.GOOGLE_CLIENT_ID)
          fail(
            503,
            tr("Google ログインはサーバーで設定してください。ローカル確認にはデモモードを利用できます。"),
          );
        const admin = url.searchParams.get("admin");
        if (admin !== null && (!["site", "town"].includes(admin) || ["shop", "host", "staffShop"].some(key => url.searchParams.has(key))))
          fail(400, tr("戻り先が不正です"));
        const staffShopId = url.searchParams.get("staffShop");
        if (staffShopId) {
          const shop = allShops.find(s => s.id === staffShopId && s.published) || fail(404, tr("お店がありません"));
          const state = randomBytes(32).toString("base64url");
          const verifier = randomBytes(48).toString("base64url");
          await store.put("oauth", digest(state), { verifier, locale:getLocale(), staffShopId: shop.id, expires: Date.now() + 600000 });
          res.setHeader("Set-Cookie", `gemihub_oauth=${state}; HttpOnly; SameSite=Lax; Path=/; Max-Age=600${origin().startsWith("https:") ? "; Secure" : ""}`);
          return redirect(res, oauth().generateAuthUrl({ access_type: "offline", prompt: "consent select_account", scope: ["openid", "email", "profile", calendarScope], state, code_challenge: createHash("sha256").update(verifier).digest("base64url"), code_challenge_method: "S256" as never }));
        }
        const slug = url.searchParams.get("shop");
        const shop = slug
          ? allShops.find((s) => s.slug === slug && s.published)
          : undefined;
        if (slug && !shop) fail(404, tr("公開されたお店がありません"));
        let returnHost = appHost;
        const target = url.searchParams.get("host");
        if (target) {
          if (
            !shop ||
            !(
              (shop.domainVerified && shop.domain === target) ||
              (process.env.SITE_DOMAIN &&
                target === `${shop.slug}.${process.env.SITE_DOMAIN}`)
            )
          )
            fail(400, tr("戻り先が不正です"));
          returnHost = target;
        }
        const state = randomBytes(32).toString("base64url");
        const verifier = randomBytes(48).toString("base64url");
        await store.put("oauth", digest(state), {
          verifier,
          locale:getLocale(),
          shopId: shop?.id,
          ...(admin ? { admin } : {}),
          returnHost,
          expires: Date.now() + 600000,
        });
        res.setHeader(
          "Set-Cookie",
          `gemihub_oauth=${state}; HttpOnly; SameSite=Lax; Path=/; Max-Age=600${origin().startsWith("https:") ? "; Secure" : ""}`,
        );
        return redirect(
          res,
          oauth().generateAuthUrl({
            access_type: admin ? "online" : "offline",
            prompt: shop || admin ? "select_account" : "consent",
            scope: shop || admin
              ? ["openid", "email", "profile"]
              : [
                  "openid",
                  "email",
                  "profile",

                  ...(cloudFiles ? [] : ["https://www.googleapis.com/auth/drive.file"]),
                  "https://www.googleapis.com/auth/gmail.send",
                  calendarScope,
                ],
            state,
            code_challenge: createHash("sha256")
              .update(verifier)
              .digest("base64url"),
            code_challenge_method: "S256" as never,
          }),
        );
      }
      if (path === googleCallbackPath && method === "GET" && !publicHost) {
        const state = url.searchParams.get("state") || "";
        if (!state || !equal(state, cookie(req, "gemihub_oauth") || ""))
          fail(400, tr("ログインを最初からやり直してください"));
        const key = digest(state);
        const pending = await store.take<{
          verifier: string;
          locale?: "ja" | "en";
          shopId?: string;
          returnHost: string;
          expires: number;
          staffShopId?: string;
          calendarShopId?: string;
          email?: string;
          staffId?: string;
          adminDemo?: boolean;
          admin?: "site" | "town";
        }>("oauth", key);
        if (!pending || pending.expires < Date.now())
          fail(400, tr("ログインの有効期限が切れました"));
        if (pending.locale) { requestLocale.enterWith(pending.locale); res.setHeader("Content-Language", pending.locale); }
        const adminEntry = pending.admin === "town" ? "/admin?next=town&" : "/admin?";
        if (pending.admin && url.searchParams.has("error")) return redirect(res, adminEntry + "error=cancelled");
        if (url.searchParams.has("error")) fail(400, pending.staffShopId || pending.calendarShopId
          ? tr("Google ログインとカレンダーの利用許可を完了してください。スタッフ用ログインからやり直せます。")
          : tr("Google ログインと必要なアクセスの許可を完了してください。ログインを最初からやり直してください。"));
        if (pending.staffShopId) {
          const identity = await calendar.exchange(url.searchParams.get("code") || "", pending.verifier);
          return await store.locked(pending.staffShopId, async () => {
            const shop = await store.shop(pending.staffShopId!) || fail(404, tr("お店がありません"));
            const key = staffAccountKey(shop.id, identity.email);
            const account = (await staffAccounts(store, shop)).find(account => account.email === identity.email) || fail(403, tr("このGoogleアカウントはスタッフに登録されていません。店主にメールアドレスの登録を依頼してください。"));
            const config = await effective(shop);
            if (!config?.staff.some(staff => staff.id === account.staffId)) fail(403, tr("担当スタッフが削除されています。店主に確認してください。"));
            if ((await connections(store, shop)).some(connection => connection.staffId === account.staffId && connection.email !== identity.email)) fail(409, tr("この担当スタッフは別のアカウントと連携されています。"));
            await store.put("calendar", key, { shopId: shop.id, email: identity.email, staffId: account.staffId, refreshToken: identity.refreshToken });
            if (identity.email !== shop.owner) {
              const member = await store.get<StaffMember>("member", key) || fail(403, tr("スタッフの登録がありません"));
              await store.put("member", key, { ...member, accepted: true, status: "accepted", acceptedAt: member.acceptedAt || new Date().toISOString() });
            }
            await login(store, res, { email: identity.email, name: identity.name || config.staff.find(staff => staff.id === account.staffId)!.name, role: identity.email === shop.owner ? "owner" : "customer", shopId: shop.id });
            return redirect(res, `/?shop=${encodeURIComponent(shop.id)}&tab=bookings&staffLogin=connected`);
          });
        }
        if (pending.calendarShopId) {
          if (!user || user.email !== pending.email) fail(403, tr("連携を開始したアカウントでログインしてください"));
          return await store.locked(pending.calendarShopId, async () => {
            const shop = await store.shop(pending.calendarShopId!) || fail(404, tr("お店がありません"));
            await assertOperator(user, shop);
            const config = await effective(shop);
            if (!config?.staff.some(s => s.id === pending.staffId)) fail(400, tr("担当者を選び直してください"));
            if (pending.staffId === ownerStaffId && user.email !== shop.owner) fail(403, tr("店主のみ利用できます"));
            const identity = await calendar.exchange(url.searchParams.get("code") || "", pending.verifier);
            if (identity.email !== pending.email) fail(403, tr("ログイン中と同じ Google アカウントを選択してください"));
            if ((await connections(store, shop)).some(c => c.staffId === pending.staffId && c.email !== user.email)) fail(409, tr("この担当者は別のメンバーが連携済みです"));
            await store.put("calendar", `${shop.id}:${user.email}`, { shopId: shop.id, email: user.email, staffId: pending.staffId, refreshToken: identity.refreshToken });
            return redirect(res, "/?calendar=connected");
          });
        }
        const auth = oauth();
        const { tokens } = await auth.getToken({
          code: url.searchParams.get("code") || "",
          codeVerifier: pending.verifier,
        });
        if (pending.adminDemo) {
          // The operator's demo Drive/Calendar connection stays separate from their own shop token.
          const user = siteAdmin((await session(store, req, "admin"))?.user);
          if (!user || user.email !== pending.email) fail(403, tr("連携を開始したアカウントでログインしてください"));
          const identity = (await auth.verifyIdToken({ idToken: tokens.id_token!, audience: process.env.GOOGLE_CLIENT_ID })).getPayload();
          if (!identity?.email_verified || !identity.email) fail(403, tr("確認済みの Google アカウントが必要です"));
          if (!tokens.scope?.split(" ").includes(calendarScope)) fail(400, tr("Google Calendar の空き状況へのアクセスを承認してください"));
          if (!tokens.refresh_token) fail(400, tr("Google のアクセス権を再承認してください"));
          const previous = await store.get<DemoGoogle>("demoGoogle", "current");
          const email = identity.email.toLowerCase();
          await store.put("demoGoogle", "current", {
            email, refreshToken: encrypt(tokens.refresh_token), connectedAt: new Date().toISOString(), connectedBy: user.email,
            ...(previous?.email === email && previous.rootFolderId ? { rootFolderId: previous.rootFolderId } : {}),
          } satisfies DemoGoogle);
          return redirect(res, "/admin?google=connected");
        }
        const identity = await auth.verifyIdToken({
          idToken: tokens.id_token!,
          audience: process.env.GOOGLE_CLIENT_ID,
        });
        const profile = identity.getPayload();
        if (!profile?.email_verified || !profile.email)
          fail(403, tr("確認済みの Google アカウントが必要です"));
        const email = profile.email.toLowerCase();
        if (pending.admin) {
          if (!isAdmin(email)) return redirect(res, adminEntry + "error=forbidden");
          // No owner provisioning, invitation, or stored Google grant for operator sign-in.
          await login(store, res, { email, name: profile.name || email, role: "owner", authMethod: "admin" });
          appendCookie(res, `gemihub_judge_owner=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${origin().startsWith("https:") ? "; Secure" : ""}`);
          return redirect(res, town && pending.admin === "town" ? "/admin/town/" : "/admin");
        }
        const existing = await store.get<User>("user", email);
        const u: User = {
          email,
          name: profile.name || email,
          role: pending.shopId ? "customer" : "owner",
          shopId: pending.shopId,
        };
        if (!pending.shopId) {
          if (!tokens.scope?.split(" ").includes("https://www.googleapis.com/auth/gmail.send"))
            fail(400, tr("店主ログインでは、Gmail のメール送信も許可してください。"));
          if (!tokens.scope?.split(" ").includes(calendarScope))
            fail(400, tr("店主ログインでは、Google Calendar の空き状況へのアクセスも許可してください。"));
          u.refreshToken = tokens.refresh_token ? encrypt(tokens.refresh_token) : existing?.refreshToken;
          u.calendarRefreshToken = tokens.refresh_token ? u.refreshToken : existing?.calendarRefreshToken;
          if (!u.refreshToken || !u.calendarRefreshToken)
            fail(400, tr("Google のアクセス権を再承認してください"));
          if (existing?.legacyNotesSkipped) u.legacyNotesSkipped = true;
          u.legacyNotes = !cloudFiles && !u.legacyNotesSkipped && await hasLegacyNotes(tokens.access_token || "");
          // Do not create an empty shop just because an existing note user signed in.
          // While sign-up is invitation-only, a new owner first enters the invitation password.
          const existingShop = allShops.find((s) => s.owner === email);
          const invited = await store.get<{ email: string; name: string; industry: "nail" | "hair"; origin: string; expires: number }>("ownerGoogleInvitation", digest(email));
          const googleInvitation = invited?.email === email && invited.origin === origin() && invited.expires > Date.now() && isSalon(invited.industry) ? invited : undefined;
          if (!existingShop && !u.legacyNotes && accessPasswordEnabled() && !googleInvitation) u.accessPending = true;
          const own = existingShop
            || (!u.legacyNotes && !u.accessPending ? await store.createShop(email, regionForRequest(req)) : undefined);
          u.shopId = own?.id;
          if (own && !existingShop && googleInvitation) await store.locked(own.id, async () => {
            const fresh = await store.shop(own.id);
            if (fresh && !fresh.published && !fresh.draft) {
              fresh.draft = { ...emptyShop(email), industry: googleInvitation.industry, name: googleInvitation.name, description: "", address: "" };
              await store.saveShop(fresh);
            }
          });
          await store.put("user", email, u);
          if (googleInvitation) await store.delete("ownerGoogleInvitation", digest(email));
          if (own?.published && !u.legacyNotes) await store.locked(own.id, async () => {
            const current = await store.shop(own.id);
            if (current?.published && !isArchivedShop(current)) await connectOwnerCalendar(store, current, current.published);
          });
        }
        if (pending.returnHost !== appHost) {
          const ticket = randomBytes(32).toString("base64url");
          await store.put("ticket", digest(ticket), {
            user: u,
            host: pending.returnHost,
            slug: (await store.shop(pending.shopId!))!.slug,
            expires: Date.now() + 60000,
          });
          return redirect(
            res,
            `https://${pending.returnHost}/auth/complete?ticket=${ticket}`,
          );
        }
        if (pending.shopId) await rememberJudgeOwner(pending.shopId);
        await login(store, res, u);
        await customerLoginLog(u);
        if (!pending.shopId && u.legacyNotes) {
          return redirect(res, "/settings/migration");
        }
        const customerShop = pending.shopId ? await store.shop(pending.shopId) : undefined;
        return redirect(res, customerShop ? `/s/${customerShop.slug}?pane=${customerStartPane(customerShop.published, await store.hasPreviousBookings(customerShop))}` : "/");
      }
      const secureCookie = origin().startsWith("https:") ? "; Secure" : "";
      const restoreJudgeOwner = async () => {
        const saved = await savedJudgeOwner();
        if (!saved) return;
        const current = cookie(req, "gemihub_session");
        if (current && current !== saved.id && user && isJudgeCustomerEmail(user.email)) await store.delete("session", digest(current));
        appendCookie(res, `gemihub_session=${saved.id}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${Math.max(0, Math.floor((saved.expires - Date.now()) / 1000))}${secureCookie}`);
        appendCookie(res, `gemihub_judge_owner=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secureCookie}`);
        return saved;
      };
      const failedAttempt = (key: string, limit: number, windowMs: number) => {
        const current = rate.get(key);
        const entry = current && current.until > Date.now() ? current : { n: 0, until: Date.now() + windowMs };
        if (entry.n >= limit) fail(429, tr("少し時間をおいてお試しください"));
        return () => { entry.n++; rate.set(key, entry); };
      };
      if (path === "/api/access/verify" && method === "POST" && !publicHost) {
        if (user?.role !== "owner" || !user.accessPending) fail(403, tr("招待パスワードの入力は不要です"));
        const input = z.object({ password: z.string().min(1).max(256) }).parse(await body(req));
        const recordFailure = failedAttempt(`access:${req.socket.remoteAddress}:${user.email}`, 5, 600000);
        if (!accessPasswordMatches(input.password)) { recordFailure(); fail(401, tr("招待パスワードが違います")); }
        const saved = await store.get<User>("user", user.email) || fail(403, tr("Google のアクセス権を再承認してください"));
        const own = allShops.find(shop => shop.owner === user.email) || await store.createShop(user.email, regionForRequest(req));
        const updated: User = { ...saved, shopId: own.id, accessPending: false };
        await store.put("user", user.email, updated);
        const old = cookie(req, "gemihub_session");
        if (old) await store.delete("session", digest(old));
        await login(store, res, updated);
        return json(res, { success: true });
      }
      if (user?.role === "owner" && user.accessPending && !publicHost && path.startsWith("/api/") && path !== "/api/logout")
        fail(409, tr("招待パスワードを入力してください"));
      const judgeRoute = path.match(/^\/judge\/([^/]+)$/);
      if (judgeRoute && !publicHost && (method === "GET" || method === "HEAD")) {
        if (!judgeActive() || !secretMatches(judgeRoute[1], judgeInvite())) fail(404, tr("見つかりません"));
        // A fresh browser opens the invitation in English unless a language was chosen.
        if (!url.searchParams.has("lang") && !cookie(req, "gemihub_locale")) return redirect(res, `${path}?lang=en`);
      }
      if (path === "/api/judge/start" && method === "POST" && !publicHost) {
        const input = z.object({ invite: z.string().max(512) }).parse(await body(req));
        if (!judgeActive() || !secretMatches(input.invite, judgeInvite())) fail(404, tr("見つかりません"));
        if (await restoreJudgeOwner()) return json(res, { ok: true, resumed: true });
        if (user?.judge) return json(res, { ok: true, resumed: true });
        if (user && isJudgeCustomerEmail(user.email) || cookie(req, "gemihub_judge_owner")) fail(403, tr("店主のセッションを復元できません。運営者にお問い合わせください。"));
        const recordCreation = failedAttempt(`judge-start:${req.socket.remoteAddress}`, 10, 3600000);
        recordCreation();
        const email = `judge-${randomBytes(9).toString("hex")}@${judgeEmailDomain}`;
        const shop = await store.createShop(email, regionForRequest(req, localeForRequest(req)));
        shop.judge = { createdAt: new Date().toISOString() };
        await store.saveShop(shop);
        const judge: User = { email, name: tr("審査員"), role: "owner", shopId: shop.id, judge: true };
        await store.put("user", email, judge);
        await login(store, res, judge, judgeUntil()!.getTime());
        return json(res, { ok: true });
      }
      if (path.startsWith("/api/judge/") && !publicHost) {
        if (path === "/api/judge/owner" && method === "POST") {
          // Return from the trial customer to the judge who created it, in the same browser.
          const saved = await restoreJudgeOwner() || fail(403, tr("店主のセッションを復元できません。運営者にお問い合わせください。"));
          return json(res, { ok: true, slug: saved.shop.slug });
        }
        if (!user?.judge) fail(403, tr("審査員としてログインしてください"));
        // An interrupted legacy judge reset may already have archived its old shop.
        const own = (user.shopId ? await (path === "/api/judge/reset" ? store.get<Shop>("shop", user.shopId) : store.shop(user.shopId)) : undefined) || fail(404, tr("お店がありません"));
        if (path === "/api/judge/status" && method === "GET") {
          const usage = await store.get<JudgeUsage>("judgeUsage", user.email);
          const line = own.judge && judgePhoneSettings(getLocale());
          const phone = line && user.role === "owner" && own.owner === user.email && { number: line.twilioNumber, pin: judgePhonePin(own.id) };
          return json(res, { until: judgeUntil()!.toISOString(), aiUsed: usage?.count || 0, aiLimit: judgeAiLimit(), storage: cloudFiles ? !!own.storage || store.memory || !!process.env.SHOP_FILES_BUCKET || !!process.env.STOREFRONT_BUCKET : !!await store.ownerToken(own), shopId: own.id, slug: own.slug, published: !!own.published, ...(phone ? { phone } : {}) });
        }
        if (path === "/api/judge/mails" && method === "GET") {
          const mails = (await store.entries<JudgeMail>("judgeMail")).map(entry => entry.value).filter(mail => mail.shopId === own.id && mail.owner === user.email);
          return json(res, mails.sort((a, b) => b.at.localeCompare(a.at)).slice(0, 200));
        }
        if (path === "/api/judge/customer" && method === "POST") {
          if (!own.published) fail(403, tr("自分のお店を公開してからお試しください"));
          const ownerId = cookie(req, "gemihub_session")!;
          const customer: User = { email: `judge-customer-${randomBytes(6).toString("hex")}@${judgeEmailDomain}`, name: tr("審査用のお客様"), role: "customer", shopId: own.id };
          await login(store, res, customer, judgeUntil()!.getTime());
          await customerLoginLog(customer);
          appendCookie(res, `gemihub_judge_owner=${ownerId}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${Math.max(0, Math.floor((judgeUntil()!.getTime() - Date.now()) / 1000))}${secureCookie}`);
          return json(res, { ok: true, slug: own.slug });
        }
        if (path === "/api/judge/reset" && method === "POST") {
          const input = z.object({ requestId: z.uuid() }).parse(await body(req));
          return await store.locked(`judge-reset:${user.email}`, async () => {
            const done = await store.get<{ shopId: string; email: string }>("judgeReset", input.requestId);
            if (done && done.email !== user.email) fail(409, tr("処理IDが重複しています"));
            const saved = await store.get<User>("user", user.email) || fail(403, tr("審査員としてログインしてください"));
            if (!done) {
              const previous = saved.shopId ? await store.get<Shop>("shop", saved.shopId) : undefined;
              // The daily limit follows the shop's calendar day, not UTC.
              const day = dateIn(new Date(), regionOf(previous?.published).timeZone);
              const usage = await store.get<JudgeUsage>("judgeUsage", user.email) || { email: user.email, count: 0 };
              const resets = usage.resets?.day === day ? usage.resets.count : 0;
              if (previous) {
                await store.locked(previous.id, () => store.locked(bookingLockKey(previous.id), () => store.locked(mailLockKey(previous.id), async () => {
                  const fresh = (await store.get<Shop>("shop", previous.id))!;
                  if (!fresh.judge?.archivedAt) {
                    if (resets >= 20) fail(429, tr("本日の初期化回数の上限に達しました"));
                    await store.transaction(async () => {
                      await store.put("judgeUsage", user.email, { ...usage, resets: { day, count: resets + 1 } });
                      await store.saveShop({ ...fresh, owner: `${user.email}#archived-${fresh.id}`, judge: { ...fresh.judge!, archivedAt: new Date().toISOString() } });
                    });
                  }
                  if (cloudFiles) await fileStorage.removeShop(fresh);
                  else if (fresh.google) await trashFile(await fileToken(fresh), fresh.google.folderId);
                  for (const mail of await store.entries<JudgeMail>("judgeMail")) if (mail.value.shopId === fresh.id) await store.delete("judgeMail", mail.id);
                  for (const entry of await store.entries<{ user: User }>("session"))
                    if (entry.value.user?.shopId === fresh.id && isJudgeCustomerEmail(entry.value.user.email)) await store.delete("session", entry.id);
                  await store.delete("judgePhone", fresh.id);
                })));
              }
              const shop = await store.createShop(user.email, regionForRequest(req, localeForRequest(req)));
              if (!shop.judge) { shop.judge = { createdAt: new Date().toISOString() }; await store.saveShop(shop); }
              await store.transaction(async () => {
                await store.put("user", user.email, { ...saved, shopId: shop.id });
                await store.put("judgeReset", input.requestId, { shopId: shop.id, email: user.email });
              });
            }
            const updated = await store.get<User>("user", user.email);
            const old = cookie(req, "gemihub_session");
            if (old) await store.delete("session", digest(old));
            await login(store, res, updated!, judgeUntil()!.getTime());
            return json(res, { ok: true });
          });
        }
        fail(404, tr("見つかりません"));
      }
      if (adminApi && !publicHost) {
        if (!adminUser) fail(404, tr("見つかりません"));
        const user = adminUser;
        if (path === "/admin/google/connect" && method === "GET") {
          if (!process.env.GOOGLE_CLIENT_ID) fail(503, tr("Google ログインはサーバーで設定してください。ローカル確認にはデモモードを利用できます。"));
          const state = randomBytes(32).toString("base64url");
          const verifier = randomBytes(48).toString("base64url");
          await store.put("oauth", digest(state), { verifier, locale: getLocale(), adminDemo: true, email: user.email, returnHost: appHost, expires: Date.now() + 600000 });
          res.setHeader("Set-Cookie", `gemihub_oauth=${state}; HttpOnly; SameSite=Lax; Path=/; Max-Age=600${secureCookie}`);
          return redirect(res, oauth().generateAuthUrl({ access_type: "offline", prompt: "consent select_account", scope: ["openid", "email", "profile", ...(cloudFiles ? [] : ["https://www.googleapis.com/auth/drive.file"]), calendarScope], state, code_challenge: createHash("sha256").update(verifier).digest("base64url"), code_challenge_method: "S256" as never }));
        }
        if (path === "/api/admin/status" && method === "GET") {
          const includeDemo = url.searchParams.get("demo") === "1";
          const connection = includeDemo ? await store.get<DemoGoogle>("demoGoogle", "current") : undefined;
          let healthy: boolean | undefined;
          if (connection && !store.memory) {
            try { healthy = !!(await clients(connection.refreshToken).auth.getAccessToken()).token; } catch { healthy = false; }
          }
          const setting = await store.get<ProviderSetting>("setting", "aiProvider");
          const invite = includeDemo ? judgeInvite() : "";
          const inviteUrl = invite ? `${origin()}/judge/${invite}` : "";
          return json(res, {
            ...(town ? { town: town.origin } : {}),
            ...(includeDemo ? {
              demoGoogle: connection ? { email: connection.email, connectedAt: connection.connectedAt, connectedBy: connection.connectedBy, rootFolderId: connection.rootFolderId, healthy } : null,
              judge: { active: judgeActive(), configured: invite.length >= 32, until: judgeUntil()?.toISOString() || null, aiLimit: judgeAiLimit(), inviteUrl, inviteUrlEn: inviteUrl && `${inviteUrl}?lang=en`, inviteUrlJa: inviteUrl && `${inviteUrl}?lang=ja` },
            } : {}),
            ai: { provider: setting?.provider || "vertex", changedAt: setting?.changedAt, changedBy: setting?.changedBy, vertex: { ...vertexStatus(), ready: providerReady("vertex") }, openai: { ...openAiStatus(), ready: providerReady("openai") } },
          });
        }
        if (path === "/api/admin/judges" && method === "GET") {
          const shops = await store.list<Shop>("shop");
          const usages = new Map((await store.entries<JudgeUsage & { lastUsedAt?: string }>("judgeUsage")).map(entry => [entry.id, entry.value]));
          const mails = (await store.entries<JudgeMail>("judgeMail")).map(entry => entry.value);
          const judges = (await store.entries<User>("user")).map(entry => entry.value).filter(judge => judge.judge);
          return json(res, judges.map(judge => {
            const shop = shops.find(item => item.id === judge.shopId);
            const usage = usages.get(judge.email);
            return { email: judge.email, shopName: shop?.published?.name || null, slug: shop?.published ? shop.slug : null, publication: shop?.published ? shop.publication || "public" : null, createdAt: shop?.judge?.createdAt || null, aiUsed: usage?.count || 0, aiLimit: judgeAiLimit(), resets: usage?.resets?.count || 0, mails: mails.filter(mail => mail.shopId === shop?.id).length, lastUsedAt: usage?.lastUsedAt || null };
          }).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))).slice(0, 500));
        }
        if (path === "/api/admin/google/disconnect" && method === "POST") {
          await store.delete("demoGoogle", "current");
          return json(res, { ok: true });
        }
        if (path === "/api/admin/ai-provider" && method === "POST") {
          const input = z.object({ provider: z.enum(["vertex", "openai"]) }).parse(await body(req));
          if (!providerReady(input.provider)) fail(400, tr("このAIプロバイダの設定が足りません"));
          await store.put("setting", "aiProvider", { provider: input.provider, changedAt: new Date().toISOString(), changedBy: user.email } satisfies ProviderSetting);
          providerCache = { value: input.provider, at: Date.now() };
          return json(res, { ok: true });
        }
        if (path === "/api/admin/ai-test" && method === "POST") {
          const input = z.object({ provider: z.enum(["vertex", "openai"]) }).parse(await body(req));
          try { return json(res, await testProvider(input.provider)); }
          catch (error) { const status = (error as { status?: number }).status; if (status && status < 500) throw error; reportError(error); return json(res, { ok: false, error: error instanceof Error ? error.message : String(error) }); }
        }
        fail(404, tr("見つかりません"));
      }
      if (path === "/api/demo-login" && method === "POST" && !publicHost) {
        if (!demoEnabled()) fail(404, tr("見つかりません"));
        const input = z
          .object({
            role: z.enum(["owner", "customer"]),
            shopId: z.string().optional(),
            email: emailSchema.optional(),
          })
          .parse(await body(req));
        const email = input.email || (input.role === "customer" ? demoCustomerEmail : "owner@example.com");
        let shop = input.shopId ? await store.shop(input.shopId) : undefined;
        if (input.role === "owner") {
          shop =
            allShops.find((s) => s.owner === email) ||
            (await store.createShop(email, regionForRequest(req, localeForRequest(req))));
        }
        if (!shop) fail(404, tr("お店がありません"));
        const u: User = {
          email,
          name: input.role === "owner" ? tr("デモ店主") : tr("デモのお客様"),
          role: input.role,
          shopId: shop.id,
        };
        if (input.role === "owner") await store.put("user", email, u);
        else await ensureDemoCustomer(u, shop.id);
        await login(store, res, u);
        await customerLoginLog(u);
        return json(res, { ok: true });
      }
      if (user?.role === "owner" && user.legacyNotes && !publicHost && path.startsWith("/api/")) {
        fail(409, tr("旧設定が残っています。kiokuflowでデータの引き継ぎを完了してから、もう一度確認してください。"));
      }
      if (path === "/api/shop-reset" && method === "POST" && !publicHost) {
        if (user?.role !== "owner" || user.judge || user.accessPending) fail(403, tr("店主のみ利用できます"));
        const input = z.object({ shopId: z.uuid() }).parse(await body(req));
        const result = await resetShop(store, user.email, input.shopId);
        if (process.env.GEMIHUB_HYBRID_DEMO === "true") {
          const previous = await store.get<Shop>("shop", input.shopId);
          return json(res, { ...result, town: previous?.archivedAt ? await removeFromParent(previous) : "skipped" });
        }
        scheduleParentListing(input.shopId);
        return json(res, result);
      }
      if (path === "/api/workspace" && method === "GET" && !publicHost) {
        if (!user) fail(401, tr("ログインしてください"));
        const shops = [];
        for (const shop of allShops)
          if (await operator(user, shop)) shops.push(shop);
        for (const shop of shops) if (user.email === shop.owner) {
          const locale = await store.get<{ locale: "ja" | "en" }>("shopLocale", shop.id);
          if (locale?.locale !== getLocale()) await store.put("shopLocale", shop.id, { locale: getLocale() });
        }
        const domainSettings = await store.get<{ address: string }>("domainSettings", "current");
        return json(res, {
          shops: await Promise.all(
            shops.map(async (shop) => {
              const domainConnection = currentDomainConnection(shop, await store.get<DomainConnection>("domainConnection", shop.id));
              const transferHistory = await operatorTransfers(shop.id);
              return {
              ...shop,
              domainConnection,
              domainAddress: process.env.CUSTOM_DOMAIN_ADDRESS || domainSettings?.address || domainConnection?.address || "",
              isOwner: user.email === shop.owner,
              fileStorage: cloudFiles ? "gcs" : "drive",
              mailManagedByOperator: operatorMailReady(),
              bookings: await store.bookings(shop.id),
              paymentCheckouts: (await store.list<Checkout>("checkout")).filter(c => c.shopId === shop.id && ["creating", "awaiting_approval", "capturing", "captured"].includes(c.phase)).map(c => ({ ...checkoutView(c), customer: c.customer, name: c.booking.name })),
              transferListings: transferHistory.filter(item => item.phase === "listed"),
              transferHistory: shop.owner === user!.email ? transferHistory : [],
              paypalAlerts: await paypal.state(shop.id),
              paypalSettings: paypal.settings(shop),
              ...(user.email === shop.owner ? { phoneSettings: phoneSettingsOf(shop) } : {}),
              inquiries: await inquiries(shop),
              plans: await Promise.all((await store.list<Plan>("plan"))
                .filter((p) => p.shopId === shop.id)
                .sort((a, b) => a.createdAt - b.createdAt)
                .map(plan => shop.owner === user!.email ? initialPlanFacts(plan, shop) : plan)),
              members: await store.records<{
                shopId: string;
                email: string;
                accepted: boolean;
              }>("member", shop),
              jobs: (await store.list<Job>("job"))
                .filter((j) => j.shopId === shop.id)
                .map((j) => ({
                  type: j.type,
                  attempts: j.attempts,
                  ...(j.mailKind ? { mailKind: j.mailKind } : {}),
                  ...(j.terminalReason ? { terminalReason: j.terminalReason } : {}),
                })),
              ...(user.email === shop.owner ? { integrationAlerts: await integration.ownerAlerts(shop) } : {}),
              // Judges stay on the management origin, where their trial customer session also lives.
              publicUrl: shop.judge
                ? `/s/${shop.slug}`
                : domainReady(shop, domainConnection)
                ? `https://${shop.domain}`
                : process.env.SITE_DOMAIN
                  ? `https://${shop.slug}.${process.env.SITE_DOMAIN}`
                  : `/s/${shop.slug}`,
              };
            }),
          ),
        });
      }
      if (path === "/api/invitations" && method === "GET" && !publicHost) {
        if (!user) fail(401, tr("ログインしてください"));
        const invites = (
          await store.list<{
            shopId: string;
            email: string;
            accepted: boolean;
            status?: string;
          }>("member")
        ).filter(
          (m) =>
            m.email === user.email && !m.accepted && m.status !== "revoked" && m.status !== "registered",
        );
        return json(
          res,
          await Promise.all(
            invites.map(async (m) => ({
              shopId: m.shopId,
              name: (await store.shop(m.shopId))?.published?.name,
            })),
          ),
        );
      }
      const accept = path.match(/^\/api\/invitations\/([^/]+)\/accept$/);
      if (accept && method === "POST" && !publicHost) {
        if (!user) fail(401, tr("ログインしてください"));
        return await store.locked(accept[1], async () => {
          const m = await store.get<{
            shopId: string;
            email: string;
            accepted: boolean;
            status?: string;
            acceptedAt?: string;
          }>("member", `${accept[1]}:${user.email}`);
          if (!m || m.status === "revoked" || m.status === "registered")
            fail(403, tr("このアカウントへの招待はありません"));
          m.accepted = true;
          m.status = "accepted";
          m.acceptedAt = new Date().toISOString();
          await store.put("member", `${m.shopId}:${m.email}`, m);
          return json(res, { ok: true });
        });
      }
      const ownerRoute = path.match(/^\/api\/shops\/([^/]+)(?:\/(.*))?$/);
      if (ownerRoute && !publicHost) {
        const shop =
          (await store.shop(ownerRoute[1])) || fail(404, tr("お店がありません"));
        await assertOperator(user, shop);
        const action = ownerRoute[2] || "";
        if (action === "domain/status" && method === "GET") {
          assertOwner(user, shop);
          const connection = currentDomainConnection(shop, await store.get<DomainConnection>("domainConnection", shop.id));
          res.setHeader("Cache-Control", "no-store");
          return json(res, { connection: connection || null });
        }
        if (action === "inquiries" && method === "GET") return json(res, await inquiries(shop));
        const inquiryFile = action.match(/^inquiries\/([^/]+)\/files\/([^/]+)$/);
        if (inquiryFile && method === "GET") {
          const q = await store.get<Inquiry>("inquiry", inquiryFile[1]);
          if (!q || q.shopId !== shop.id) fail(404, tr("お問い合わせがありません"));
          const entries = await store.records<InquiryInteraction>("inquiryInteraction", shop);
          const attachments = [...(q.attachments || []), ...entries.filter(entry => entry.inquiryId === q.id).flatMap(entry => entry.attachments || [])];
          const file = attachments.find(file => file.id === inquiryFile[2]) || fail(404, tr("添付ファイルがありません"));
          const data = await readAttachment(crmFiles, shop, (await inquiryStorage(shop)()).token, file);
          return json(res, { data: data.toString("base64") });
        }
        const inquiryWrite = action.match(/^inquiries(?:\/([^/]+)\/(reply|status|interactions|contact))?$/);
        if (inquiryWrite && method === "POST") {
          // Receiving and uploading attachments can be slow, so neither holds the shop lock.
          const input = await body(req, 15 * 1024 * 1024);
          await stageInquiryFiles(store, shop, inquiryWrite[1], inquiryWrite[2] || "create", input, inquiryStorage(shop));
          const result = await store.locked(shop.id, async () => {
            const fresh = await store.shop(shop.id) || fail(404, tr("お店がありません"));
            await assertOperator(user, fresh);
            return writeInquiry(store, fresh, user!.email, inquiryWrite[1], inquiryWrite[2] || "create", input, async (mail, id) => {
              // Preserve delivery intent when the Gmail service is temporarily unavailable.
              await enqueue(fresh, "mail", mail, id);
            });
          });
          if (inquiryWrite[2] === "reply") await flushMail(shop);
          return json(res, result);
        }
        if (/^coupons(?:\/|$)/.test(action)) {
          assertOwner(user, shop);
          if (action === "coupons/propose" && method === "POST") {
            const input = z.object({ request: z.string().trim().min(1).max(4000) }).parse(await body(req));
            const proposal = await proposeCoupon(shop, input.request);
            if (proposal.rule) validateCouponRule(proposal.rule, shop);
            return json(res, proposal);
          }
          return await store.locked(bookingLockKey(shop.id), async () => {
            const fresh = await store.shop(shop.id) || fail(404, tr("お店がありません"));
            if (action === "coupons" && method === "GET") {
              const grants = await store.records<CouponGrant>("couponGrant", fresh);
              const customers = (await store.records<{ email: string; name: string }>("customer", fresh)).filter(record => memberProfile(record)).map(({ email, name }) => ({ email, name }));
              return json(res, { campaigns: await store.records<CouponCampaign>("couponCampaign", fresh), issued: grants.length, customers });
            }
            if (action === "coupons/manual" && method === "POST") return json(res, await grantManualCoupons(store, fresh, user!.email, await body(req)));
            if (action === "coupons" && method === "POST") {
              const input = z.object({ requestId: z.uuid(), rule: couponRuleSchema }).parse(await body(req));
              validateCouponRule(input.rule, fresh);
              const id = digest(`${shop.id}:${input.requestId}`), existing = await store.get<CouponCampaign>("couponCampaign", id);
              if (existing && JSON.stringify(couponRuleSchema.parse(existing)) !== JSON.stringify(input.rule)) fail(409, tr("クーポンの内容が変わっています。新しい操作として保存してください。"));
              if (!existing) await store.put("couponCampaign", id, { ...input.rule, id, shopId: shop.id, enabled: true, currency: currencyOf(regionOf(fresh.published)), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() } satisfies CouponCampaign);
              return json(res, { ok: true });
            }
            if (action === "coupons/calculate" && method === "POST") { await issueCoupons(store, fresh); return json(res, { ok: true }); }
            const toggle = action.match(/^coupons\/([a-f0-9]{64})\/enabled$/);
            if (toggle && method === "POST") {
              const input = z.object({ enabled: z.boolean() }).parse(await body(req));
              const campaign = await store.get<CouponCampaign>("couponCampaign", toggle[1]);
              if (!campaign || campaign.shopId !== shop.id) fail(404, tr("クーポンがありません"));
              await store.put("couponCampaign", campaign!.id, campaignEnabled(campaign!, input.enabled, new Date().toISOString()));
              return json(res, { ok: true });
            }
            fail(404, tr("見つかりません"));
          });
        }
        if (action === "operations" && method === "GET") {
          const transferHistory = await operatorTransfers(shop.id);
          return json(res, {
            bookings: await store.bookings(shop.id),
            paymentCheckouts: (await store.list<Checkout>("checkout")).filter(c => c.shopId === shop.id && ["creating", "awaiting_approval", "capturing", "captured"].includes(c.phase)).map(c => ({ ...checkoutView(c), customer: c.customer, name: c.booking.name })),
            transferListings: transferHistory.filter(item => item.phase === "listed"),
            transferHistory: shop.owner === user!.email ? transferHistory : [],
            inquiries: await inquiries(shop),
          });
        }
        if (action === "retry" && method === "POST") {
          await Promise.all([reconcilePayments(shop.id).then(() => flushMail(shop)), syncFiles(shop.id), flushMail(shop)]);
          await syncPaymentHistory(shop.id);
          return json(res, { ok: true });
        }
        if (action === "paypal/alerts/check" && method === "POST") {
          assertOwner(user, shop);
          return json(res, await paypal.check({ ...shop, locale: getLocale() }, { notify: true, forceDigest: true, force: true }));
        }
        if (action === "paypal/alerts/settings" && method === "POST") {
          assertOwner(user, shop);
          return json(res, { ok: true, settings: await paypal.updateSettings(shop, await body(req, 10000)) });
        }
        if (action === "paypal/proposals/execute" && method === "POST") {
          assertOwner(user, shop);
          const input = z.object({ proposalId: z.string().min(1).max(200), alertId: z.string().min(1).max(200), fingerprint: z.string().min(1).max(200) }).parse(await body(req, 10000));
          const result = await paypal.execute(shop, input, user!.email);
          await syncPaymentHistory(shop.id).catch(reportError);
          return json(res, result, result.ok ? 200 : 409);
        }
        if (action === "phone/settings" && method === "GET") {
          assertOwner(user, shop);
          return json(res, phoneSettingsOf(shop));
        }
        if (action === "phone/settings" && method === "POST") {
          assertOwner(user, shop);
          const { previous, ...input } = phoneSettingsSchema.extend({ previous: phoneSettingsSchema.optional() }).parse(await body(req));
          if ((input.enabled || input.twilioNumber.trim()) && normalizeNumber(input.twilioNumber).length < 10) fail(400, tr("Twilioの電話番号を確認してください"));
          const saved = await store.locked(shop.id, async () => {
            const fresh = await store.shop(shop.id) || fail(404, tr("お店がありません"));
            const current = phoneSettingsOf(fresh);
            const next = { ...input, rules: input.rules ?? current.rules ?? "" };
            const equal = (a: typeof current, b: typeof current) => same({ ...a, rules: a.rules || "" }, { ...b, rules: b.rules || "" });
            if (previous && !equal(previous, current) && !equal(next, current)) fail(409, tr("電話受付の設定が更新されています。最新の設定を読み直してから保存してください。"));
            const conflict = (await store.list<Shop>("shop")).some(other => other.id !== fresh.id && !isArchivedShop(other) && samePhoneNumber(phoneSettingsOf(other).twilioNumber, input.twilioNumber));
            if (conflict) fail(409, tr("この電話番号は別のお店で使われています"));
            fresh.phone = next; await store.saveShop(fresh); return next;
          });
          return json(res, { ok: true, settings: saved });
        }
        if (action === "phone/rules/ai" && method === "POST") {
          assertOwner(user, shop);
          const input = z.object({ note: z.string().trim().min(1).max(4000), rules: z.string().trim().max(6000), callId: z.string().min(1).max(200).optional(), requestId: z.uuid() }).strict().parse(await body(req, 30000));
          const id = digest(`${shop.id}:${user!.email}:phone-rules:${input.requestId}`);
          return await store.locked(`phone-rules-ai:${id}`, async () => {
            const hash = digest(JSON.stringify({ note: input.note, rules: input.rules, callId: input.callId }));
            const cached = await store.get<{ hash: string; proposal: PhoneRulesProposal; expires: number }>("phoneRulesProposal", id);
            if (cached) {
              if (cached.hash !== hash) fail(409, tr("依頼の内容が変わっています。設定案を作り直してください。"));
              if (cached.expires > Date.now()) return json(res, cached.proposal);
            }
            const fresh = await store.shop(shop.id) || fail(404, tr("お店がありません"));
            assertOwner(user, fresh);
            const config = fresh.published || fail(409, tr("先にお店を公開してください"));
            let call: { transcript?: string; outcome?: string; issue?: string } | undefined;
            if (input.callId) {
              const now = Date.now();
              const rows = await store.queryShopLogs(fresh.id, new Date(now - 7 * 86400000).toISOString(), new Date(now).toISOString(), 1, undefined, { kind: "phone", reference: input.callId });
              const row = rows.find(row => row.callId === input.callId) || fail(404, tr("通話記録が見つかりません。最近の電話を読み直してください。"));
              call = { transcript: row.transcript?.slice(0, 10000), outcome: row.outcome, issue: row.issue };
            }
            const proposal = phoneRulesProposalSchema.parse(await (intelligence.phoneRules || proposePhoneRules)(config, input.rules, input.note, call));
            await store.put("phoneRulesProposal", id, { shopId: fresh.id, hash, proposal, expires: Date.now() + 3600000 });
            return json(res, proposal);
          });
        }
        if (action === "phone/calls" && method === "GET") {
          assertOwner(user, shop);
          const now = Date.now(), rows = await store.queryShopLogs(shop.id, new Date(now - 7 * 86400000).toISOString(), new Date(now).toISOString(), 100, undefined, { kind: "phone" });
          return json(res, { calls: rows.map(({ id, at, outcome, transcript, callId, bookingId, inquiryId, durationMs }) => ({ id, at, outcome, transcript, callId, bookingId, inquiryId, durationMs })) });
        }
        if (action === "bookings/phone-slots" && method === "GET") {
          const config = shop.published || fail(409, tr("先にお店を公開してください"));
          const date = phoneDate(config, url.searchParams.get("date") || undefined);
          return json(res, { date, slots: await availableSlots(store, shop, phoneRules(config), date, url.searchParams.get("menu") || "", url.searchParams.get("staff") || undefined, calendar, undefined, url.searchParams.getAll("option")) });
        }
        if (action === "bookings/phone" && method === "POST") {
          const input = phoneCustomerSchema.extend({ requestId: z.uuid(), menuId: z.string().min(1), optionIds: z.array(z.string()).max(20).default([]), staffId: z.string().optional(), start: z.string().min(1), expectedPrice: z.number().min(0).optional() }).parse(await body(req));
          const result = await store.locked(bookingLockKey(shop.id), async () => {
            const fresh = await store.shop(shop.id) || fail(404, tr("お店がありません"));
            await assertOperator(user, fresh);
            const config = fresh.published || fail(409, tr("先にお店を公開してください"));
            const id = digest(`${fresh.id}:phone:${input.requestId}`), existing = await store.get<Booking>("booking", id);
            if (existing) return { ok: true, booking: existing };
            const selection = menuSelection(config, input.menuId, input.optionIds);
            if (!selection) fail(400, tr("メニューと追加メニューの組み合わせを確認してください"));
            if (input.expectedPrice !== undefined && input.expectedPrice !== selection!.price) fail(409, tr("料金や所要時間が変わりました。メニューと空き時間を確認し直してください。"));
            // The same availability as online bookings, so a phone booking cannot take a slot awaiting
            // its replacement customer.
            const date = phoneDate(config, dateIn(input.start, regionOf(config).timeZone));
            const slot = (await availableSlots(store, fresh, phoneRules(config), date, input.menuId, input.staffId, calendar, undefined, input.optionIds)).find(item => item.start === input.start);
            if (!slot) fail(409, tr("この時間は予約できません。空き状況を更新してください"));
            const now = new Date().toISOString();
            const booking: Booking = { id, requestKey: `phone:${input.requestId}`, shopId: fresh.id, customer: phoneKey(input.phone), name: input.name, phone: input.phone, message: "", menuId: input.menuId, price: selection!.price, ...(selection!.optionIds.length ? { optionIds: selection!.optionIds, items: selection!.items } : {}), ...slot!, status: "active", createdAt: now, updatedBy: user!.email, updatedAt: now };
            await store.transaction(async () => {
              await store.saveBooking(booking);
              await savePhoneCustomer(store, fresh.id, input.name, input.phone, user!.email);
            });
            return { ok: true, booking };
          });
          return json(res, result);
        }
        const cancellation = action.match(/^bookings\/([^/]+)\/status$/);
        if (cancellation && method === "POST") {
          const result = await store.locked(bookingLockKey(shop.id), async () => {
            const fresh = await store.shop(shop.id) || fail(404, tr("お店がありません"));
            await assertOperator(user, fresh);
            const input = z.object({ status: z.enum(["cancelled", "no_show"]) }).parse(await body(req));
            const b = (await store.bookings(fresh.id)).find(b => b.id === cancellation[1]) || fail(404, tr("予約がありません"));
            const paid = await store.get<Checkout>("checkout", b.id);
            if (paid?.shopId === fresh.id && paid.phase === "confirmed") {
              if (paid.booking.status === "active" && !paid.booking.payment?.cancellation) await transfers.release(fresh.id, b.id);
              if (input.status === "cancelled") return { ok: true, booking: await payments.cancel(paid, user!.email, "shop") };
              if (paid.booking.status !== "active") fail(409, tr("この予約は処理済みです"));
              paid.booking.status = "no_show"; paid.booking.updatedBy = user!.email; paid.booking.updatedAt = new Date().toISOString();
              await store.put("checkout", paid.id, paid); await payments.sync(paid);
              return { ok: true, booking: paid.booking };
            }
            if (b.payment) fail(409, tr("支払いの記録を確認してください"));
            if (b.status !== "active") fail(409, tr("この予約は処理済みです"));
            const config = fresh.published!;
            b.status = input.status; b.updatedBy = user!.email; b.updatedAt = new Date().toISOString();
            await store.transaction(async () => {
              await store.saveBooking(b);
              await syncCouponUse(store, b);
              await notify(fresh, config, bookingContactEmail(b) || config.notificationEmail, tr("予約の状態が変更されました"), tr("{0} 様\n予約: {1}\n状態: {2}", b.name, b.start, b.status));
            });
            return { ok: true };
          });
          await flushMail(shop);
          return json(res, result);
        }
        const phoneReplacement = action.match(/^transfers\/([a-f0-9]{64})\/phone$/);
        if (phoneReplacement && method === "POST") {
          const input = phoneCustomerSchema.extend({ requestId: z.uuid(), expectedPrice: z.number().int().positive() }).parse(await body(req));
          const result = await store.locked(bookingLockKey(shop.id), async () => {
            const fresh = await store.shop(shop.id) || fail(404, tr("お店がありません"));
            await assertOperator(user, fresh);
            const config = fresh.published || fail(409, tr("先にお店を公開してください"));
            const id = digest(`${fresh.id}:phone:${input.requestId}`), existing = await store.get<Booking>("booking", id);
            if (existing) return { ok: true, booking: existing };
            const transfer = (await transfers.forShop(fresh.id)).find(item => item.id === phoneReplacement[1]) || fail(404, tr("この空き枠の受付は終了しています"));
            if (transfer.price !== input.expectedPrice) fail(409, tr("キャンセル条件が変わりました。内容を確認し直してください。"));
            const held = (await store.get<Checkout>("checkout", transfer.bookingId))?.booking || fail(404, tr("予約がありません"));
            // Cash stays same-day: a later slot would be held unpaid while the holder is refunded.
            const timeZone = regionOf(config).timeZone;
            if (dateIn(held.start, timeZone) !== dateIn(new Date(), timeZone) || Date.parse(held.start) <= Date.now()) fail(409, tr("現金のお客様への差し替えは、当日の開始前の予約だけです"));
            const now = new Date().toISOString();
            const booking: Booking = { id, requestKey: `phone:${input.requestId}`, shopId: fresh.id, customer: phoneKey(input.phone), name: input.name, phone: input.phone, message: "", menuId: held.menuId, price: fromMinor(transfer.price, transfer.currency), ...(held.optionIds?.length ? { optionIds: held.optionIds, items: held.items } : {}), staffId: held.staffId, start: held.start, end: held.end, status: "active", createdAt: now, updatedBy: user!.email, updatedAt: now };
            await transfers.replace(transfer, user!.email, id, async () => {
              await store.saveBooking(booking);
              await savePhoneCustomer(store, fresh.id, input.name, input.phone, user!.email);
            }, now);
            return { ok: true, booking };
          });
          await flushMail(shop);
          return json(res, result);
        }
        if (action === "customers/phone" && method === "GET") {
          const number = phoneCustomerSchema.shape.phone.safeParse(url.searchParams.get("number"));
          const record = number.success ? await store.get<CustomerRecord>("customer", `${shop.id}:${phoneKey(number.data)}`) : undefined;
          return json(res, { name: record?.name || "" });
        }
        if (action === "customers/phone" && method === "POST") {
          const input = phoneCustomerSchema.parse(await body(req));
          return json(res, { ok: true, email: await store.locked(shop.id, () => savePhoneCustomer(store, shop.id, input.name, input.phone, user!.email)) });
        }
        const customerRoute = action.match(/^customers(?:\/([^/]+)(?:\/(.*))?)?$/);
        // CRM reads must not wait for AI, publication or reconciliation writers.
        if (customerRoute && method === "GET") {
          const customers = await customersFor(shop, url, !!customerRoute[1]);
          if (!customerRoute[1]) return json(res, customerSummaries(customers));
          const email = normalizeEmail(decodeURIComponent(customerRoute[1]));
          const customer = customers.find(customer => customer.email === email) || fail(404, tr("お客様が見つかりません"));
          const tail = customerRoute[2] || "";
          if (tail === "activity") {
            const filter = customerFilterSchema.parse({ period: url.searchParams.get("period") ?? undefined, since: url.searchParams.get("since") ?? undefined });
            const now = new Date(), timeZone = regionOf(shop.published).timeZone;
            const since = customerSince(filter, now, timeZone);
            return json(res, await logs.customerActivity(shop.id, email, since ? zonedDate(since, "00:00", timeZone).toISOString() : undefined));
          }
          if (!tail) return json(res, customer);
          if (tail === "images") return json(res, {
            name: customer.name,
            images: customerImages((await store.records<CustomerNote>("customerNote", shop)).filter(note => normalizeEmail(note.email) === email)),
          });
          const fileRoute = tail.match(/^notes\/([^/]+)\/files\/([^/]+)$/);
          if (fileRoute) {
            const note = (await store.records<CustomerNote>("customerNote", shop)).find(note => note.id === fileRoute[1] && normalizeEmail(note.email) === email && note.status === "active") || fail(404, tr("メモがありません"));
            const attachment = note.attachments.find(file => file.id === fileRoute[2]) || fail(404, tr("添付ファイルがありません"));
            const data = await readAttachment(crmFiles, shop, (await inquiryStorage(shop)()).token, attachment);
            return json(res, { data: data.toString("base64") });
          }
          fail(404, tr("見つかりません"));
        }
        // These reads must stay available while a model call holds the shop write lock.
        if (action === "theme-proposal" && method === "GET") {
          assertOwner(user, shop);
          return json(res, themeProposalView(await themeProposalFor(shop.id, url.searchParams.get("plan"))));
        }
        if (action === "conversations" && method === "GET") return json(res, { email: user!.email, conversations: await conversations(store, shop, user!.email) });
        const visualProgress = action.match(/^visual\/([^/]+)\/progress$/);
        if (visualProgress && method === "GET") {
          assertOwner(user, shop);
          const visual = await store.get<VisualRequest>("visual", visualProgress[1]);
          if (!visual || visual.shopId !== shop.id || Date.now() - visual.createdAt > 1800000) fail(404, tr("見つかりません"));
          const requestId = z.uuid().parse(url.searchParams.get("requestId"));
          const progress = await store.get<VisualGenerationProgress>("visualGenerationProgress", digest(`${visual.id}:${requestId}`));
          return json(res, progress?.shopId === shop.id ? progress : null);
        }
        const consultAction = action.match(/^conversations\/([a-f0-9]{64})\/(delete|turns)$/);
        if (consultAction && method === "POST") {
          if (consultAction[2] === "turns") return json(res, await appendVoiceConsultation(store, shop, user!.email, consultAction[1], consultationVoiceSchema.parse(await body(req, 100000))));
          z.object({confirmed:z.literal(true)}).strict().parse(await body(req));
          return json(res, await deleteConsultation(store, shop, user!.email, consultAction[1]));
        }
        const conversationRead = action.match(/^conversations\/([a-f0-9]{64})(\/progress)?$/);
        if (conversationRead && method === "GET") {
          const conversation = await store.get<ShopConversation>("shopChat", conversationRead[1]);
          if (!conversation || conversation.deletedAt || conversation.shopId !== shop.id || conversation.email !== user!.email) fail(404, tr("チャットが見つかりません"));
          const progress = await store.get<ChatGeneration>("shopChatGeneration", conversation.id);
          let generation = progress?.shopId === shop.id && progress.email === user!.email ? progress : null;
          // The plan/message are authoritative if the last progress write was interrupted.
          if (generation && generation.stage !== "complete") {
            const message = await store.get<ShopChatMessage>("shopChatMessage", chatMessageId(conversation.id, generation.chat.requestId, "assistant"));
            const planId = message?.detail.planId;
            const plan = planId ? await store.get<Plan>("plan", planId) : undefined;
            if (plan?.shopId === shop.id) generation = { ...generation, stage: "complete", base: plan.base, planId: plan.id, preview: undefined };
          }
          if (conversationRead[2]) return json(res, generation);
          const chat = await readConversation(store, shop, user!.email, conversation.id);
          const linked = [...new Set(chat.messages.flatMap(message => message.detail.planId ? [message.detail.planId] : []))];
          const plans = (await Promise.all(linked.map(id => store.get<Plan>("plan", id)))).filter(plan => plan?.shopId === shop.id);
          return json(res, { ...chat, generation, plans: await Promise.all(plans.map(plan => initialPlanFacts(plan!, shop))) });
        }
        const imageRead = action.match(/^(?:images|menu-images)\/([a-f0-9]{64})$/);
        if (imageRead && method === "GET") {
          assertOwner(user, shop);
          return await imageResponse(req, res, shop, imageRead[1], url);
        }
        const staffImageRead = action.match(/^staff-photo\/images\/([a-f0-9]{64})$/);
        if (staffImageRead && method === "GET") {
          const assigned = (await staffAccounts(store, shop)).find(account => account.email === user!.email) || fail(403, tr("担当スタッフの登録がありません"));
          const staff = (await effective(shop)).staff.find(staff => staff.id === assigned.staffId) || fail(403, tr("担当スタッフが削除されています"));
          const image = await store.get<ImageUpload>("menuImageUpload", staffImageRead[1]);
          if (staff.imageId !== staffImageRead[1] && image?.uploadedBy !== user!.email) fail(404, tr("画像がありません"));
          return await imageResponse(req, res, shop, staffImageRead[1], url);
        }
        const settingsAi = action.match(/^live-settings\/(basic|menus|staff|hours|rules)\/ai$/);
        if (settingsAi && method === "POST") {
          assertOwner(user, shop);
          const section = settingsAi[1] as AiSection;
          const input = z.object({ note: z.string().trim().min(1).max(12000), value: z.unknown(), requestId: z.uuid() }).parse(await body(req, 250000));
          const id = digest(`${shop.id}:${user!.email}:${section}:${input.requestId}`);
          return await store.locked(`settings-ai:${id}`, async () => {
            const hash = digest(JSON.stringify({ section, note: input.note, value: input.value }));
            const cached = await store.get<{ hash: string; proposal: SettingsProposal; expires: number }>("settingsAiProposal", id);
            if (cached) {
              if (cached.hash !== hash) fail(409, tr("依頼の内容が変わっています。設定案を作り直してください。"));
              if (cached.expires > Date.now()) return json(res, cached.proposal);
            }
            const current = await store.locked(shop.id, async () => {
              const fresh = await store.shop(shop.id) || fail(404, tr("お店がありません"));
              assertOwner(user, fresh);
              if (!fresh.published) fail(409, tr("先にお店の共通設定を反映してください"));
              return updateLiveValue(await effective(fresh), section, input.value);
            });
            // Network/model calls do not hold the booking/configuration lock.
            const proposed = await (intelligence.settings || proposeSettings)(section, current, input.note);
            const config = updateLiveValue(current, section, proposed.value);
            if (section === "basic" && (["region", "notificationEmail", "map"] as const).some(key => !same(current[key], config[key]))) fail(400, tr("設定案を作成できませんでした。メモの内容を具体的にして、もう一度お試しください。"));
            // Older menu editors accept only a service array in their proposal.
            const legacyMenus = section === "menus" && Array.isArray(input.value);
            const value = legacyMenus ? config.menus : liveValue(config, section);
            const changes = settingsChanges(current, legacyMenus ? { ...current, menus: config.menus } : config, section);
            const proposal = { ...proposed, value, changes };
            await store.put("settingsAiProposal", id, { shopId: shop.id, hash, proposal, expires: Date.now() + 3600000 });
            return json(res, proposal);
          });
        }
        if (action === "assistant" && method === "POST") {
          // Questions about this shop, answered from spec.md, history.md and the system OKF bundle.
          if (!shop.published) fail(409, tr("お店を公開してから質問してください"));
          const input = z.object({
            chat: chatReferenceSchema.optional(),
            question: z.string().trim().min(1).max(4000),
            messages: z.array(z.object({ role: z.enum(["user", "assistant"]), text: z.string().max(4000) })).max(12).default([]),
          }).parse(await body(req, 100000));
          const generate = async (messages: typeof input.messages) => {
            const reply = await (intelligence.assistant || converse)({ question: input.question, messages, data: await shopData(shop), demo: useDemoAi() });
            const paymentQuestion = reply.sources.some(source => source.path.startsWith("paypal:") || source.path === "sheet:paypal") || /paypal|refund|payment|stuck|alert|返金|支払|止ま|要対応/i.test(input.question);
            // Ledger rules only: the research tools already read PayPal live for this answer, and the
            // hourly check keeps live mismatches, so a question never fans out into many PayPal calls.
            const alerts = paymentQuestion
              ? await paypal.check({ ...shop, locale: getLocale() }, { notify: false, force: true, live: "none" })
              : await paypal.state(shop.id);
            const proposals = paymentQuestion ? relevantProposals(alerts?.items || [], [input.question, reply.answer, ...reply.sources.map(source => source.path)]) : [];
            return { answer: reply.answer, sources: reply.sources, ...(reply.draft ? { draft: reply.draft, request: draftText(reply.draft) } : {}), ...(proposals.length ? { paypalProposals: proposals } : {}) };
          };
          return json(res, input.chat ? await answerConsultation(store, shop, user!.email, input.chat, input.question, generate) : await generate(input.messages));
        }
        if (action === "images/generate" && method === "POST") {
          assertOwner(user, shop);
          const input = generateImageSchema.parse(await body(req, 20000));
          // Image generation can take minutes; do not hold the booking/configuration lock.
          return await store.locked(`image-generation:${shop.id}:${input.requestId}`, async () => {
            const fresh = await store.locked(shop.id, async () => {
              const current = (await store.shop(shop.id))!; assertOwner(user, current);
              if (!store.memory && !connection(current)) { const token = await fileToken(current); await provisionShop(current, current.draft || sample, token); await store.saveShop(current); }
              return current;
            });
            const token = await fileToken(fresh);
            return json(res, await generateLibraryImage(store, fresh, input, crmFiles, token, intelligence.generateImage || generateImage));
          });
        }
        if (action === "posts/files" && method === "GET") {
          assertOwner(user,shop);
          return json(res,(await articleFiles(store,shop,await effective(shop))).files);
        }
        if (action === "posts/propose" && method === "POST") {
          assertOwner(user,shop);
          const input=z.object({instruction:z.string().trim().min(1).max(10000),source:z.string().max(20000).default(""),title:z.string().max(160).default(""),requestId:z.uuid().default(()=>randomUUID()),conversationId:z.string().regex(/^[a-f0-9]{64}$/).optional()}).parse(await body(req));
          const id=digest(`${shop.id}:${user!.email}:article:${input.requestId}`);
          return await store.locked(`article:${id}`,async()=>{
            const hash=digest(JSON.stringify(input));
            const previousRequest=await store.get<{hash:string}>("articleRequest",id);
            if(previousRequest&&previousRequest.hash!==hash)fail(409,tr("記事の依頼が変わっています。新しい依頼として送信してください"));
            if(!previousRequest)await store.put("articleRequest",id,{hash});
            const prepared=await store.locked(shop.id,async()=>{
              const fresh=(await store.shop(shop.id))!;assertOwner(user,fresh);
              const config=await effective(fresh);
              const chat=input.conversationId?await readConversation(store,fresh,user!.email,input.conversationId):await createConversation(store,fresh,user!.email,"consult",input.requestId);
              await appendChatMessage(store,fresh,chat,{role:"user",text:input.instruction,requestId:input.requestId});
              const previous=chat.messages.find(message=>message.role==="assistant"&&message.requestId===input.requestId)?.detail.article;
              return {fresh,config,chat,previous};
            });
            if(prepared.previous)return json(res,{...prepared.previous,conversationId:prepared.chat.id});
            const context=await articleToolContext(store,prepared.fresh,prepared.config,wikiPaths(input.instruction),crmFiles,await fileToken(prepared.fresh));
            const result=await intelligence.proposeArticle(input.instruction,input.source,input.title,useDemoAi(),{...context,messages:conversationContext(prepared.chat)});
            const parsed=z.object({title:z.string().min(1).max(160),excerpt:z.string().max(300),body:z.string().min(1).max(20000)}).parse(result);
            for(const imageId of postImageIds(parsed.body))if(!context.files.some(file=>file.imageId===imageId))fail(400,tr("参照できない画像が記事に含まれています"));
            await store.locked(shop.id,async()=>{
              const fresh=(await store.shop(shop.id))!;assertOwner(user,fresh);
              await appendChatMessage(store,fresh,prepared.chat,{role:"assistant",text:`${parsed.title}\n\n${parsed.body}`.slice(0,12000),requestId:input.requestId,detail:{article:parsed}});
            });
            return json(res,{...parsed,conversationId:prepared.chat.id});
          });
        }
        const draftPostId = action.match(/^posts\/([^/]+)\/draft$/)?.[1];
        if ((action === "posts/drafts" || draftPostId) && method === "POST") {
          assertOwner(user, shop);
          const input = z.object({ content: articleInputSchema, requestId: z.uuid(), version: z.number().int().positive().optional() }).parse(await body(req));
          // Storage export holds the configuration lock; private drafts have a separate, short write lock.
          return await store.locked(postLockKey(shop.id), async () => {
            const fresh = await store.shop(shop.id) || fail(404, tr("お店がありません"));
            assertOwner(user, fresh);
            const posts = await postsFor(fresh);
            const requestId = digest(`${fresh.id}:${user!.email}:post-draft:${input.requestId}`);
            const hash = digest(JSON.stringify({ postId: draftPostId, ...input }));
            const receipt = await store.get<{ hash: string; postId: string; version: number }>("postDraftSave", requestId);
            if (receipt) {
              if (receipt.hash !== hash) fail(409, tr("保存する記事の内容が変わっています"));
              const saved = posts.find(post => post.id === receipt.postId) || fail(404, tr("記事がありません"));
              if (saved.version !== receipt.version) fail(409, tr("別の画面で記事が更新されました。一覧から記事を開き直してください"));
              return json(res, saved);
            }
            const existing = draftPostId ? posts.find(post => post.id === draftPostId) || fail(404, tr("記事がありません")) : undefined;
            if (existing && existing.version !== input.version) fail(409, tr("別の画面で記事が更新されました。一覧から記事を開き直してください"));
            const id = existing?.id || requestId;
            const content = postContentSchema.parse({ ...input.content, slug: existing?.draft.slug || `article-${id.slice(0, 24)}`, excerpt: "" });
            await validateImageIds(store, fresh, postImageIds(content.body));
            const at = new Date().toISOString();
            const post: Post = existing ? { ...existing, draft: content, version: existing.version + 1, updatedAt: at, updatedBy: user!.email }
              : { id, shopId: fresh.id, draft: content, published: null, version: 1, createdAt: at, updatedAt: at, updatedBy: user!.email };
            validatePostAddress(post, content, posts);
            await store.transaction(async () => {
              await store.put("post", post.id, post);
              await store.put("postDraftSave", requestId, { hash, postId: post.id, version: post.version });
              await enqueue(fresh, "posts", { postId: post.id });
            });
            // The existing durable worker retries this job; neither AI nor file storage is on the save path.
            return json(res, post);
          });
        }
        if ((action === "access" || action === "posts/access" || action === "booking-analytics") && method === "GET") {
          const days = z.union([z.literal("7"), z.literal("30"), z.literal("90")]).parse(url.searchParams.get("days") || "30");
          const unit = z.enum(["day", "month"]).parse(url.searchParams.get("unit") || "day");
          if (action === "access" && unit === "month") return json(res, await monthlyTraffic(shop, Number(days) as ArticleAccessDays));
          return json(res, action === "booking-analytics" ? await conversionAnalytics(shop, Number(days) as ArticleAccessDays) : action === "access" ? await dailyTraffic(shop, Number(days) as ArticleAccessDays) : await articleAccess(shop, Number(days) as ArticleAccessDays));
        }
        if (action === "posts" && method === "GET") { await assertOperator(user, shop); return json(res, await postsFor(shop)); }
        if (action === "posts/metadata" && method === "POST") {
          assertOwner(user,shop);
          const input = z.object({content:articleInputSchema,requestId:z.uuid(),postId:z.string().optional(),version:z.number().int().positive().optional()}).parse(await body(req));
          const id=digest(`${shop.id}:${user!.email}:post-metadata:${input.requestId}`);
          return await store.locked(`post-metadata:${id}`,async()=>{
            const existing=await store.locked(shop.id,async()=>{
              const fresh=(await store.shop(shop.id))!;assertOwner(user,fresh);
              if(!input.postId)return undefined;
              const post=(await postsFor(fresh)).find(post=>post.id===input.postId)||fail(404,tr("記事がありません"));
              if(post.version!==input.version)fail(409,tr("記事が更新されています。一覧から記事を開き直してください"));
              return post;
            });
            const hash=digest(JSON.stringify(input));
            const cached=await store.get<{hash:string;metadata:z.infer<typeof articleMetadataSchema>}>("postMetadata",id);
            if(cached){if(cached.hash!==hash)fail(409,tr("記事の内容が変わっています。もう一度保存してください"));return json(res,cached.metadata);}
            const generated=articleMetadataSchema.parse(await (intelligence.articleMetadata||generateArticleMetadata)(input.content,useDemoAi()));
            const metadata={...generated,slug:existing?.address?.slug||existing?.draft.slug||generated.slug};
            await store.put("postMetadata",id,{hash,metadata});return json(res,metadata);
          });
        }
        // Browser capture and model calls must not hold the ordinary shop-operation lock.
        if (method === "POST" && (action === "visual/propose" || /^plans\/[^/]+\/theme$/.test(action))) {
          assertOwner(user, shop);
          const proposalInput = action === "visual/propose" ? z.object({ id: z.string(), requestId: z.uuid().optional(), target: z.string(), instruction: z.string().trim().min(1).max(4000), applied: z.string().max(4000).optional(), messages: visualMessagesSchema.optional(), imageIds: requestImageIdsSchema.default([]), media: mediaSchema.optional(), revision: shopSchema.optional() }).parse(await body(req, 12000000)) : undefined;
          let queuedProgress: VisualGenerationProgress | undefined;
          if (proposalInput) {
            const visual = await store.get<VisualRequest>("visual", proposalInput.id);
            if (!visual || visual.shopId !== shop.id) fail(409, tr("変更対象を選び直してください"));
            queuedProgress = { shopId: shop.id, visualId: visual.id, requestId: proposalInput.requestId || randomUUID(), instruction: proposalInput.instruction, stage: "waiting", attempt: 0, startedAt: Date.now(), updatedAt: Date.now() };
            await store.put("visualGenerationProgress", digest(`${visual.id}:${queuedProgress.requestId}`), queuedProgress);
          }
          const generateVisual = () => store.locked(`visual-generation:${shop.id}:${action}`, async () => {
            const fresh = await store.locked(shop.id, async () => {
              const latest = (await store.shop(shop.id))!;
              await assertOperator(user, latest); assertOwner(user, latest);
              return latest;
            });
            const initialThemeRoute = action.match(/^plans\/([^/]+)\/theme$/);
            if (initialThemeRoute && method === "POST") {
              assertOwner(user, fresh);
              const storedOriginal = await store.get<Plan>("plan", initialThemeRoute[1]);
              if (!storedOriginal || storedOriginal.shopId !== fresh.id || !storedOriginal.requiresSetup || fresh.published || fresh.publishingPlanId || storedOriginal.base !== fresh.revision) fail(409, tr("初回テーマの確認画面を開き直してください。"));
              const original = await initialPlanFacts(storedOriginal, fresh);
              const input = z.object({ instruction: z.string().trim().min(1).max(4000), messages: visualMessagesSchema.default([]), preview: visualPreviewOptionsSchema.optional(), imageIds: requestImageIdsSchema.default([]), media: mediaSchema }).parse(await body(req, 12000000));
              if (input.media.data.length > 5600000) fail(400, tr("4MB以下の PNG を指定してください"));
              const conversationKey = `:render-review-v1:${digest(JSON.stringify([input.messages, input.preview]))}`;
              const id = digest(`${fresh.id}:theme-correction:${original.id}:${input.instruction}:${input.imageIds.join(",")}:${digest(input.media.data)}${conversationKey}`);
              const completed = await store.get<Plan>("plan", id);
              if (completed) return json(res, { plan: await initialPlanFacts(completed, fresh) });
              const previous = original.themeRunId ? await store.get<ThemeRun>("initialThemeRun", original.themeRunId) : undefined;
              const chat = original.chat ? await readConversation(store, fresh, user!.email, original.chat.id) : undefined;
              const ids = [...new Set([...(previous?.imageIds || (chat ? await conversationImageIds(store, fresh, chat, []) : themeImageIds(original.config.appearance?.theme))), ...input.imageIds])];
              const images = await readRequestImages(store, fresh, ids, crmFiles, ids.length ? await fileToken(fresh) : "");
              const state = await store.get<ThemeRun>("initialThemeRun", id);
              const base = structuredClone(original.config);
              const request = `${previous?.request || (chat ? conversationContext(chat).map(m => `${m.role}: ${m.text}`).join("\n") : original.request || "")}\nCurrent accepted theme: ${JSON.stringify(original.config.appearance?.theme || null)}\nCorrection: ${withVisualConversation(input.instruction, input.messages)}`;
              const reviewed = await (intelligence.initialTheme || createInitialTheme)({ config: base, request, images, screen: input.media }, { state, save: next => store.put("initialThemeRun", id, next), reviewRendered: candidate => reviewVisual(fresh, { before: base, after: candidate, instruction: input.instruction, target: "theme", screen: "initial-theme", messages: input.messages, preview: input.preview, media: input.media, images }) });
              const config = shopSchema.parse({ ...base, appearance: { accent: "sage", layout: "standard", imageUrl: "", ...base.appearance, theme: reviewed.candidate } });
              validateProposedImages(config, original.config, images);
              if (!reviewed.renderedReview?.approved) fail(422, tr("修正後の画面の自動レビューが完了しませんでした。依頼の内容は保持しています。もう一度お試しください。"));
              const plan: Plan = { ...original, id, config, themeRunId: id, themeReview: { attempts: reviewed.attempts, approved: true, rendered: true }, createdAt: Date.now(), summary: planSummary(null, config), approved: false };
              await store.locked(shop.id, async () => {
                const latest = await store.shop(shop.id);
                if (!latest || latest.revision !== original.base || latest.published || latest.publishingPlanId) fail(409, tr("初回テーマの確認画面を開き直してください。"));
                assertOwner(user, latest);
                await store.put("plan", id, plan);
                if (chat && original.chat) {
                  const currentChat = await readConversation(store, latest, user!.email, original.chat.id);
                  const reply = currentChat.messages.find(m => m.role === "assistant" && m.requestId === original.chat!.requestId);
                  if (reply) await store.put("shopChatMessage", reply.id, { ...reply, detail: { ...reply.detail, planId: id } });
                }
              });
              return json(res, { plan });
            }
            if (action === "visual/propose" && method === "POST") {
              assertOwner(user, fresh);
              if (fresh.publishingPlanId) fail(409, tr("公開処理が完了してからお試しください"));
              const input = proposalInput!;
              if (input.applied && !input.revision) fail(400, tr("変更対象を選び直してください"));
              const visual = await store.get<VisualRequest>("visual", input.id);
              const source = fresh.published ? await effective(fresh) : null;
              if (!visual || visual.shopId !== fresh.id || visual.base !== fresh.revision || Date.now() - visual.createdAt > 1800000 || !visual.candidates.some(c => c.id === input.target) || !same(source, visual.source))
                fail(409, tr("本番の内容が変わりました。最新の内容を取り込んで印を確認し直してください"));
              const requestId = queuedProgress!.requestId;
              let progress: VisualGenerationProgress = { ...queuedProgress!, stage: "preparing", startedAt: Date.now(), updatedAt: Date.now() };
              const saveProgress = async (stage: VisualStage, attempt = progress.attempt, error?: string) => {
                progress = { ...progress, stage, attempt, updatedAt: Date.now(), ...(error ? { error } : {}) };
                await store.put("visualGenerationProgress", digest(`${visual.id}:${requestId}`), progress);
              };
              await saveProgress("preparing");
              try {
                const proposed = await withAiDeadline(visualGenerationTimeoutMs, async () => {
                  const current = input.revision ? validateVisualChange(visual.config, input.revision, input.target) : visual.config;
                  const images = await readRequestImages(store, fresh, input.imageIds, crmFiles, input.imageIds.length ? await fileToken(fresh) : "");
                  // Earlier requests are already in `revision`; repeating them as new work would apply relative changes twice.
                  const instruction = input.applied ? `Already applied to the current draft; do not apply these again:\n${input.applied}\n\nNew request:\n${input.instruction}` : input.instruction;
                  const messages = input.messages ?? visual.messages ?? [];
                  const reviewImages: VisualReviewInput["renderImages"] = {};
                  let visualAttempt = 0;
                  const visualPhase = async <T>(phase: string, run: () => Promise<T>) => {
                    currentAiSignal()?.throwIfAborted();
                    if (phase === "generate") visualAttempt++;
                    progress = { ...progress, modelAttempt: 1 };
                    await saveProgress(phase === "generate" ? visualAttempt > 1 ? "repairing" : "generating" : "reviewing", visualAttempt);
                    const started = Date.now();
                    const fields = { event: "visual_generation_phase", shopId: fresh.id, visualId: visual.id, target: input.target, phase, attempt: visualAttempt };
                    if (!store.memory) console.info(JSON.stringify({ ...fields, state: "started" }));
                    try {
                      const result = await run();
                      if (phase === "review") {
                        const review = result as { approved: boolean; issues: string[] };
                        progress = { ...progress, lastReview: { approved: review.approved, issues: review.issues } };
                        await saveProgress("reviewing", visualAttempt);
                        if (!store.memory) console.info(JSON.stringify({ ...fields, event: "visual_review_result", approved: review.approved, issueCount: review.issues.length }));
                      }
                      return result;
                    }
                    finally { if (!store.memory) console.info(JSON.stringify({ ...fields, state: "finished", durationMs: Date.now() - started })); }
                  };
                  const candidate = await generateReviewedVisual((feedback, previous) => visualPhase("generate", async () => {
                    const repair = feedback.length ? `\n\nRepair the previous candidate to satisfy the ORIGINAL request and these rendered-screen review issues. Do not repeat relative edits already present in the candidate.\n${JSON.stringify(feedback)}` : "";
                    const base = previous?.config || current;
                    const next = intelligence.visualAppearance
                      ? await intelligence.visualAppearance(base, instruction + repair, images, { target: input.target, media: input.media, messages, splitStyles: true, onRepair: async () => { currentAiSignal()?.throwIfAborted(); await saveProgress("repairing", visualAttempt); } })
                      : await intelligence.propose(tr("ペンで選んだ対象 {0} のみ変更する。他の箇所は変更しない。依頼：{1}", input.target, withVisualConversation(instruction + repair, messages)), base, user!.email, useDemoAi(), images, base.region, {}, input.media);
                    validateProposedImages(next.config, visual.config, images);
                    return { config: validateVisualChange(visual.config, next.config, input.target) };
                  }), proposal => visualPhase("review", () => reviewVisual(fresh, { before: current, after: proposal.config, instruction, target: input.target, screen: visual.screen || (input.target.startsWith("part:") ? input.target.slice(5) : input.target.startsWith("page:") ? `page:${input.target.split(":")[1]}` : "reserve"), messages, preview: visual.preview, media: input.media, images }, reviewImages)));
                  await store.locked(shop.id, async () => {
                    const latest = await store.shop(shop.id);
                    if (!latest || latest.publishingPlanId || latest.revision !== visual.base || !same(latest.published ? await effective(latest) : null, visual.source)) fail(409, tr("本番の内容が変わりました。最新の内容を取り込んで印を確認し直してください"));
                    assertOwner(user, latest);
                  });
                  return candidate;
                }, async modelAttempt => { progress = { ...progress, modelAttempt };await saveProgress(progress.stage); });
                await saveProgress("complete");
                return json(res, { ...proposed, summary: planSummary(visual.config, proposed.config) });
              } catch (error) {
                await saveProgress("failed", progress.attempt, error instanceof Error ? error.message.slice(0, 600) : tr("操作できませんでした")).catch(reportError);
                throw error;
              }
            }
          });
          // The operation budget starts after the per-shop queue and request body.
          try { return await generateVisual(); }
          catch (error) {
            if (queuedProgress) {
              const id = digest(`${queuedProgress.visualId}:${queuedProgress.requestId}`);
              const current = await store.get<VisualGenerationProgress>("visualGenerationProgress", id);
              if (current?.stage === "waiting") await store.put("visualGenerationProgress", id, { ...current, stage: "failed", updatedAt: Date.now(), error: error instanceof Error ? error.message.slice(0, 600) : tr("操作できませんでした") });
            }
            throw error;
          }
        }
        return await store.locked(shop.id, async () => {
          const fresh = (await store.shop(shop.id))!;
          await assertOperator(user, fresh);
          if (action === "design-versions" && method === "GET") {
            assertOwner(user, fresh);
            const requested = url.searchParams.get("target");
            const target = requested ? parseTargetKey(requested) : undefined;
            const pendingRestore = fresh.designRestore;
            // Read-only: retired versions are trashed by the next publish/restore, not while holding the lock here.
            // A screen's history lists only versions whose state of that screen differs from now.
            let retained = (fresh.designVersions || []).slice(0, 10);
            if (fresh.published && target && retained.some(version => !hasCurrentDesignIndex(version))) {
              // Without a connection the older versions just stay unlisted for this screen; the history itself still loads.
              const token = await fileToken(fresh);
              if (fresh.published) retained = await indexedDesignVersions(retained, designVersions(fresh, token));
            }
            const visible = fresh.published ? versionsFor(retained, fresh.published, target) : [];
            // A failed restore (even of the oldest retained version) still needs a visible retry action.
            if (pendingRestore && targetKey(pendingRestore.target) === targetKey(target) && !visible.some(version => version.number === pendingRestore.version.number))
              visible.splice(9, 1, pendingRestore.version);
            return json(res, {
              // "same": restoring the whole design to this version would change nothing.
              versions: visible.map(version => ({ number: version.number, at: version.at, summary: version.summary, ...(!target && fresh.published && sameAsCurrent(version, fresh.published) ? { same: true } : {}) })),
              revision: fresh.revision,
              current: fresh.published ? currentDesignPublication(fresh) : null,
              pendingRestore: pendingRestore ? { requestId: pendingRestore.requestId, number: pendingRestore.version.number, target: targetKey(pendingRestore.target) } : null,
              publishing: !!fresh.publishingPlanId,
            });
          }
          if (action === "design-versions/restore/cancel" && method === "POST") {
            // An interrupted restore whose retry can never succeed (its archive or images are gone) must not keep
            // bookings and editing paused. Cancelling re-applies the current production design to Cloud Storage, so
            // files a partial restore already wrote go back to what production still says.
            assertOwner(user, fresh);
            const input = z.object({ requestId: z.uuid() }).parse(await body(req));
            const pending = fresh.designRestore;
            if (!pending) return json(res, { ok: true });
            if (pending.requestId !== input.requestId) fail(409, tr("版履歴を読み直してからお試しください"));
            const token = await fileToken(fresh);

            if (fresh.published && (cloudFiles || token)) {
              try {
                await provisionShop(fresh, fresh.published, token);
                await store.saveShop(fresh);
                await syncConfig(fresh, fresh.published, token, async () => await store.saveShop(fresh), undefined, await menuImageSnapshot(store, fresh, fresh.published, crmFiles, token));
              } catch (error) {
                fresh.publishingError = error instanceof Error ? error.message : tr("保存処理のエラー");
                await store.saveShop(fresh);
                reportError(error);
                fail(503, tr("復元を取り消せませんでした。Google の接続を確認してから、もう一度お試しください。"));
              }
            }
            // The publication did not advance: its provisional archive must not spend a history slot.
            // Queue deletion with the cancellation so a failed file deletion can be retried safely.
            if (fresh.designBackupOperationId === `restore:${pending.requestId}`) {
              const backup = fresh.designVersions?.find(version => version.number === currentDesignPublication(fresh).number);
              if (backup) {
                fresh.designVersions = fresh.designVersions!.filter(version => version !== backup);
                fresh.designVersionTrash = [...(fresh.designVersionTrash || []), backup];
              }
              delete fresh.designBackupOperationId;
            }
            delete fresh.designRestore;
            delete fresh.publishingPlanId;
            delete fresh.publishingError;
            await store.saveShop(fresh);
            await pruneDesignVersions(fresh, designVersions(fresh, token), async () => store.saveShop(fresh)).catch(reportError);
            // Article exports held back while the restore was pending can run again.
            await enqueue(fresh, "posts");
            return json(res, { ok: true });
          }
          const designRestore = action.match(/^design-versions\/(\d+)\/restore$/);
          if (designRestore && method === "POST") {
            assertOwner(user, fresh);
            const input = z.object({ requestId: z.uuid(), revision: z.number().int().nonnegative(), target: z.string().max(240).optional() }).parse(await body(req));
            if (fresh.lastDesignRestoreId === input.requestId) return json(res, { ok: true });
            const number = Number(designRestore[1]);
            const target = input.target ? parseTargetKey(input.target) : undefined;
            const pending = fresh.designRestore;
            if (pending && (pending.requestId !== input.requestId || pending.version.number !== number || targetKey(pending.target) !== targetKey(target)) || fresh.publishingPlanId && fresh.publishingPlanId !== `restore:${input.requestId}`)
              fail(409, tr("公開処理が完了してからお試しください"));
            if (!fresh.published || input.revision !== fresh.revision) fail(409, tr("本番の内容が変わりました。最新の内容を読み直してください"));
            const version = pending?.version || fresh.designVersions?.find(version => version.number === number) || fail(404, tr("版が見つかりません"));
            const token = await fileToken(fresh);

            const versions = designVersions(fresh, token);
            const timed = async <T,>(phase: string, work: () => Promise<T>): Promise<T> => {
              const started = Date.now();
              if (!store.memory) console.info(JSON.stringify({ event: "restoration_phase", shopId: fresh.id, requestId: input.requestId, target: targetKey(target), phase, state: "started" }));
              try { return await work(); }
              finally { if (!store.memory) console.info(JSON.stringify({ event: "restoration_phase", shopId: fresh.id, requestId: input.requestId, target: targetKey(target), phase, state: "finished", durationMs: Date.now() - started })); }
            };
            let snapshot: Awaited<ReturnType<typeof versions.read>>;
            try { snapshot = await timed("read", () => versions.read(version)); }
            catch (error) {
              reportError(error);
              fail(503, pending
                ? tr("版 {0} の保存ファイルを読み込めませんでした。Google の接続を確認して再試行するか、復元を取り消してください。", version.number)
                : tr("版 {0} の保存ファイルを読み込めませんでした。Google の接続を確認してから、もう一度お試しください。", version.number));
            }
            let config: ShopConfig;
            try { config = restoreDesign(fresh.published, snapshot.design, target); }
            catch (error) { fail(409, error instanceof Error ? error.message : tr("操作できませんでした")); }
            // Restoring the current design would only spend a history slot and push the oldest version out.
            if (!pending && sameDesign(fresh.published, config)) fail(409, tr("この版は今のデザインと同じです。戻す必要はありません。"));
            await validateMenuImages(store, fresh, config);
            // A restore must always be undoable: refuse before pausing bookings when the current state cannot be archived.
            if (fresh.designBackupOperationId !== `restore:${input.requestId}` && !versions.ready(fresh))
              fail(409, tr("現在の公開状態を版履歴に保存できないため復元できません。一度デザインを公開してからお試しください"));
            const at = pending?.at || new Date().toISOString();
            const previous = currentDesignPublication(fresh);
            const when = new Date(version.at).toLocaleString(intlLocale(), { timeZone: regionOf(config).timeZone, timeZoneName: "short" });
            const summary = target
              ? tr("「{0}」を版 {1}（{2} の公開状態）に復元。実行前の状態は版 {3} として保存しました。", targetLabel(target, snapshot.design), version.number, when, previous.number)
              : tr("版 {0}（{1} の公開状態）に復元。実行前の状態は版 {2} として保存しました。", version.number, when, previous.number);
            const history = [...fresh.history, { at, summary }];
            fresh.designRestore = { requestId: input.requestId, version, at, ...(target ? { target } : {}) };
            fresh.publishingPlanId = `restore:${input.requestId}`;
            await store.saveShop(fresh);
            try {
              await timed("backup", () => preserveDesignVersion(fresh, fresh.publishingPlanId!, versions, async () => store.saveShop(fresh), true));
              if (fresh.published && (cloudFiles || token)) {
                // Regenerate exports from the restored design plus today's operational settings,
                // instead of copying archived files that also carry old menus/prices/hours.
                await provisionShop(fresh, config, token);
                await store.saveShop(fresh);
                await timed("storage", async () => syncConfig({ ...fresh, history }, config, token, async () => await store.saveShop(fresh), target, await menuImageSnapshot(store, fresh, config, crmFiles, token)));
              }
            } catch (error) {
              fresh.publishingError = error instanceof Error ? error.message : tr("保存処理のエラー");
              await store.saveShop(fresh);
              reportError(error);
              fail(503, tr("復元を完了できませんでした。版履歴から同じ版の復元を再試行してください。処理中は予約受付を停止しています。"));
            }
            // Only a whole-design restore makes that version "current"; a single screen leaves the rest as it is.
            nextDesignPublication(fresh, at, summary, target ? undefined : version.number);
            fresh.published = config;
            fresh.history = history;
            fresh.revision++;
            fresh.lastDesignRestoreId = input.requestId;
            delete fresh.designRestore;
            delete fresh.publishingPlanId;
            delete fresh.publishingError;
            // Drafts, article records, bookings, customer/inquiry records and payments are untouched.
            retireDesignVersions(fresh);
            await timed("storefront", () => savePublicShop(fresh));
            await timed("cleanup", () => pruneDesignVersions(fresh, versions, async () => store.saveShop(fresh)).catch(reportError));
            // Post pages embed the header/footer, so they follow the restored design.
            if (target?.kind !== "screen") await enqueue(fresh, "posts");
            // The live release and backup are durable. The worker retries article exports independently.
            return json(res, { ok: true });
          }
          if (action === "export" && method === "GET") {
            assertOwner(user, fresh);
            const format = z.enum(["json", "csv", "zip"]).parse(url.searchParams.get("format") || "json");
            const table = z.enum(Object.keys(exportColumns) as [ExportTable, ...ExportTable[]]).parse(url.searchParams.get("table") || "bookings");
            if (format === "zip") {
              if (!cloudFiles) fail(400, "ZIP export requires Cloud Storage");
              if (cloudFiles && fresh.google && !fresh.storage) fail(409, tr("既存のDriveファイルをCloud Storageへ移行してください。"));
              const exported = await shopExport(store, fresh, user!.email);
              const storedFiles = await fileStorage.entries(fresh);
              const paths = new Map(Object.entries(fresh.storage?.artifactIds || {}).map(([path, id]) => [id, path]));
              if (fresh.storage) { paths.set(fresh.storage.specId, "spec.md"); paths.set(fresh.storage.historyId, "history.md"); }
              const entries = storedFiles.map(file => {
                const safeName = (file.name || "file").replace(/[\\/:\x00-\x1f]/g, "_");
                return { ...file, path: paths.get(file.id) || `files/${file.id}/${[".", ".."].includes(safeName) ? "file" : safeName}` };
              });
              async function* files() {
                yield { name: "shop.json", data: JSON.stringify(exported, null, 2) };
                yield { name: "files/index.json", data: JSON.stringify(entries, null, 2) };
                for (const file of entries) yield { name: file.path, data: await fileStorage.read(fresh, file.id) };
              }
              res.setHeader("Content-Type", "application/zip");
              res.setHeader("Content-Disposition", `attachment; filename="gemihub-${fresh.id.replace(/[^a-zA-Z0-9_-]/g, "_")}.zip"`);
              res.setHeader("Cache-Control", "private, no-store");
              await pipeline(Readable.from(zip(files())), res);
              return;
            }
            const content = format === "csv" ? exportCsv(await exportRows(store, fresh, table), exportColumns[table]) : JSON.stringify(await shopExport(store, fresh, user!.email), null, 2);
            const filename = `gemihub-${fresh.id.replace(/[^a-zA-Z0-9_-]/g, "_")}-${format === "csv" ? table + "-" : ""}${new Date().toISOString().slice(0, 10)}.${format}`;
            res.setHeader("Content-Type", format === "csv" ? "text/csv; charset=utf-8" : "application/json; charset=utf-8");
            res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
            res.setHeader("Cache-Control", "private, no-store");
            res.setHeader("X-Content-Type-Options", "nosniff");
            res.end(content);
            return;
          }
          const libraryRoute = action.match(/^images(?:\/([a-f0-9]{64})(?:\/(rename|archive))?)?$/);
          if (libraryRoute && (method === "GET" || method === "POST")) {
            assertOwner(user, fresh);
            const token = await fileToken(fresh);
            if (action === "images" && method === "GET") return json(res, await listImages(store, fresh, fresh.published ? await effective(fresh) : fresh.draft));
            if (method === "POST" && action === "images") {
              const input = await body(req, 8 * 1024 * 1024);
              if (!store.memory && !connection(fresh)) { await provisionShop(fresh, fresh.draft || sample, token); await store.saveShop(fresh); }
              return json(res, await uploadMenuImage(store, fresh, input, crmFiles, token));
            }
            if (libraryRoute[1] && method === "POST" && libraryRoute[2]) {
              if (libraryRoute[2] === "rename") await updateImage(store, fresh, libraryRoute[1], await body(req, 2000), crmFiles, token);
              else await store.locked(postLockKey(fresh.id), async () => archiveImage(store, fresh, libraryRoute[1], fresh.published ? await effective(fresh) : fresh.draft));
              return json(res, { ok: true });
            }
          }
          if (action === "menu-images" && method === "POST") {
            assertOwner(user, fresh);
            const token = await fileToken(fresh);
            const input = await body(req, 8 * 1024 * 1024);
            if (!store.memory && !connection(fresh)) { await provisionShop(fresh, fresh.draft || sample, token); await store.saveShop(fresh); }
            return json(res, await uploadMenuImage(store, fresh, input, crmFiles, token));
          }
          const staffPhotoRoute = action.match(/^staff-photo(?:\/images(?:\/([a-f0-9]{64}))?)?$/);
          if (staffPhotoRoute && (method === "GET" || method === "POST")) {
            const assigned = (await staffAccounts(store, fresh)).find(account => account.email === user!.email) || fail(403, tr("担当スタッフの登録がありません"));
            const current = await effective(fresh);
            const staff = current.staff.find(staff => staff.id === assigned.staffId) || fail(403, tr("担当スタッフが削除されています"));
            const token = await fileToken(fresh);
            const choices = (await listImages(store, fresh, current)).filter(image => image.id === staff.imageId);
            for (const image of await store.entries<ImageUpload>("menuImageUpload")) {
              if (image.value.shopId === fresh.id && image.value.uploadedBy === user!.email && image.value.complete && !image.value.archived && !choices.some(choice => choice.id === image.id)) {
                choices.push({id:image.id,name:image.value.name || tr("スタッフ写真"),mimeType:image.value.mimeType,size:image.value.size,createdAt:image.value.createdAt || "",source:"upload",usedBy:[]});
              }
            }
            if (action === "staff-photo" && method === "GET") return json(res, { staffId: staff.id, name: staff.name, imageId: staff.imageId });
            if (action === "staff-photo/images" && method === "GET") return json(res, choices);
            if (action === "staff-photo/images" && method === "POST") return json(res, await uploadMenuImage(store, fresh, await body(req, 8*1024*1024), crmFiles, token, user!.email));
            if (action === "staff-photo" && method === "POST") {
              const input = z.object({imageId:z.string().regex(/^[a-f0-9]{64}$/).optional(),previousImageId:z.string().default(""),requestId:z.uuid()}).parse(await body(req));
              if (input.imageId && !choices.some(image => image.id === input.imageId)) fail(403, tr("自分の写真を選択してください"));
              const id = digest(`${fresh.id}:${user!.email}:staff-photo:${input.requestId}`);
              let plan = await store.get<Plan>("plan",id);
              if (plan) {
                if (plan.config.staff.find(person=>person.id===staff.id)?.imageId !== input.imageId) fail(409, tr("保存する写真が変わっています"));
              } else {
                if ((staff.imageId || "") !== input.previousImageId) fail(409, tr("写真が更新されています。最新の状態を確認してください"));
                if (staff.imageId === input.imageId) return json(res,{ok:true});
                const config = shopSchema.parse({...current,staff:current.staff.map(person=>person.id===staff.id?{...person,imageId:input.imageId}:person)});
                plan = {id,shopId:fresh.id,base:fresh.revision,source:current,config,approved:true,local:true,createdAt:Date.now(),summary:[tr("{0}のスタッフ写真を更新", staff.name)],checklist:checklist()};
                await store.put("plan",id,plan);
              }
              return json(res, await publishConfiguration(fresh,plan));
            }
            fail(404, tr("見つかりません"));
          }
          const liveSettings = action.match(/^live-settings\/(basic|menus|staff|hours|rules|seating)$/);
          if (liveSettings && (method === "GET" || method === "POST")) {
            assertOwner(user, fresh);
            const section = liveSettings[1] as LiveSection;
            if (method === "GET") {
              if (!fresh.published) fail(409, tr("先にお店の共通設定を反映してください"));
              return json(res, { config: await effective(fresh) });
            }
            const input = z.object({ value: z.unknown(), requestId: z.uuid() }).parse(await body(req));
            const id = digest(`${fresh.id}:${user!.email}:settings:${section}:${input.requestId}`);
            let plan = await store.get<Plan>("plan", id);
            if (!plan && fresh.publishingPlanId) {
              const pending = await store.get<Plan>("plan", fresh.publishingPlanId);
              if (!pending || pending.settingsSection !== section || !same(liveValue(pending.config, section), liveValue(updateLiveValue(pending.source || pending.config, section, input.value), section))) fail(409, tr("公開中の内容を先に保存し直してください。"));
              plan = pending;
            }
            if (plan) {
              if (!same(liveValue(plan.config, section), liveValue(updateLiveValue(plan.source || plan.config, section, input.value), section))) fail(409, tr("保存する内容を確認し直してください"));
            } else {
              if (!fresh.published) fail(409, tr("先にお店の共通設定を反映してください"));
              const current = await effective(fresh);
              const config = updateLiveValue(current, section, input.value);
              plan = { id, shopId: fresh.id, base: fresh.revision, config, source: current, summary: planSummary(current, config), approved: true, local: true, settingsSection: section, createdAt: Date.now(), checklist:checklist() };
              if (!plan.summary.length) return json(res, { ok: true });
              await store.put("plan", id, plan);
            }
            return json(res, await publishConfiguration(fresh, plan, undefined, section === "menus", user));
          }
          if (action === "pages/create-with-ai" && method === "POST") {
            assertOwner(user, fresh);
            const input = z.object({ messages: z.array(messageSchema).min(1).max(40), mode: z.enum(["chat", "write"]), imageIds: requestImageIdsSchema.default([]) }).parse(await body(req, 500000));
            const config = fresh.published ? await effective(fresh) : fresh.draft || sample;
            const { name, industry, description, address } = config;
            const images = await readRequestImages(store, fresh, input.imageIds, crmFiles, input.imageIds.length ? await fileToken(fresh) : "");
            const result = await (intelligence.createPage || createPageWithAI)(input.messages, { name, industry, description, address }, input.mode, images);
            validatePageImage(result.page, images);
            return json(res, z.object({ reply: z.string().min(1).max(4000), page: pageSchema.omit({ id: true }).nullable() }).parse(result));
          }
          if (action.startsWith("local-editor/") && method === "GET") {
            assertOwner(user, fresh);
            const current = fresh.published ? await effective(fresh) : null;
            if (action === "local-editor/index") return json(res, editorIndex(current, fresh.revision, fresh.lastPublishedPlanId));
            if (action === "local-editor/shared") {
              const config = { ...(current || fresh.draft || emptyShop(user!.email)), pages: [] };
              return json(res, { base: fresh.revision, source: current ? { ...current, pages: [] } : null, config, lastPublishedPlanId: fresh.lastPublishedPlanId });
            }
            const page = action.match(/^local-editor\/pages\/([a-z0-9_-]+)$/);
            if (page) return json(res, { base: fresh.revision, page: current?.pages.find(p => p.id === page[1]) || null });
          }
          if (action === "local-editor/merge" && method === "POST") {
            assertOwner(user, fresh);
            const input = z.object({ scope: releaseScopeSchema, baseline: z.unknown(), localValue: z.unknown(), expectedRemote: z.unknown() }).parse(await body(req, 1500000));
            const outputSchema = input.scope.kind === "page" ? pageSchema.nullable() : input.scope.kind === "part" ? (input.scope.part === "header" ? headerPartSchema : footerPartSchema) : input.scope.kind === "theme" ? themeProfileSchema : profileSchema;
            const valueSchema = outputSchema.nullable();
            const baseline = valueSchema.parse(input.baseline), localValue = valueSchema.parse(input.localValue), expectedRemote = valueSchema.parse(input.expectedRemote);
            const current = fresh.published ? await effective(fresh) : null;
            if (!same(expectedRemote, scopedSource(current, input.scope))) fail(409, tr("リモートが再更新されました。比較を開き直してください"));
            const proposal = await (intelligence.mergePage || mergePageWithAI)({ baseline, local: localValue, remote: expectedRemote, kind: input.scope.kind === "part" ? input.scope.part : input.scope.kind });
            const value = outputSchema.parse(proposal.value);
            if (input.scope.kind === "page" && value && "id" in value && value.id !== input.scope.pageId) fail(400, tr("AI が対象外のページを変更しました"));
            const latest = fresh.published ? await effective(fresh) : null;
            if (!same(expectedRemote, scopedSource(latest, input.scope))) fail(409, tr("リモートが再更新されました。比較を開き直してください"));
            return json(res, { value, explanation: z.string().min(1).max(4000).parse(proposal.explanation) });
          }
          if (action === "local-editor" && method === "GET") {
            assertOwner(user, fresh);
            const source = fresh.published ? await effective(fresh) : null;
            return json(res, { base: fresh.revision, source, lastPublishedPlanId: fresh.lastPublishedPlanId, config: source || fresh.draft || emptyShop(user!.email) });
          }
          if (action === "staff-accounts" && method === "GET") {
            assertOwner(user, fresh);
            const accounts = await staffAccounts(store, fresh);
            const config = await effective(fresh);
            const members = await store.records<StaffMember>("member", fresh);
            const linked = await connections(store, fresh);
            return json(res, { configured: !!process.env.GOOGLE_CLIENT_ID, loginUrl: `/staff-login/${fresh.id}`, staff: (config?.staff || []).filter(staff => staff.id !== ownerStaffId).map(staff => {
              const account = accounts.find(account => account.staffId === staff.id);
              return { staffId: staff.id, name: staff.name, email: account?.email || "", accepted: account?.email === fresh.owner || members.some(member => member.email === account?.email && member.accepted), connected: linked.some(connection => connection.staffId === staff.id && connection.email === account?.email) };
            }) });
          }
          if (action === "staff-accounts" && method === "POST") {
            assertOwner(user, fresh);
            const input = z.object({ staffId: z.string().min(1), email: z.union([z.string().trim().pipe(emailSchema), z.literal("")]), previousEmail: z.string().default("") }).parse(await body(req));
            const config = await effective(fresh);
            if (!config?.staff.some(staff => staff.id === input.staffId)) fail(400, tr("担当スタッフを選択してください"));
            if (input.staffId === ownerStaffId || input.email === fresh.owner && config.ownerBooking) fail(400, tr("店主の追加登録は不要です。ログイン時のカレンダーを自動で利用します。"));
            const accounts = await staffAccounts(store, fresh);
            const previous = accounts.find(account => account.staffId === input.staffId);
            if ((previous?.email || "") !== input.previousEmail) fail(409, tr("登録内容が更新されています。最新の内容を確認してください。"));
            if (input.email && accounts.some(account => account.email === input.email && account.staffId !== input.staffId)) fail(409, tr("このアカウントは別のスタッフに登録されています。"));
            if (input.email && (await connections(store, fresh)).some(connection => (connection.staffId === input.staffId && connection.email !== input.email) || (connection.email === input.email && connection.staffId !== input.staffId))) {
              if (!previous || previous.email === input.email) fail(409, tr("別のスタッフとしてカレンダー連携中です。本人が連携を解除してから登録してください。"));
            }
            if (previous && previous.email !== input.email) {
              const key = staffAccountKey(fresh.id, previous.email);
              if (previous.email !== fresh.owner) {
                const member = await store.get<StaffMember>("member", key);
                if (member) await store.put("member", key, { ...member, accepted: false, status: "revoked", revokedAt: new Date().toISOString() });
              }
              await store.delete("calendar", key);
              await store.delete("staffAccount", key);
            }
            if (input.email) {
              const key = staffAccountKey(fresh.id, input.email);
              if (input.email !== fresh.owner) {
                const member = await store.get<StaffMember>("member", key);
                await store.put("member", key, { shopId: fresh.id, email: input.email, accepted: member?.status !== "revoked" && member?.accepted === true, status: member?.status !== "revoked" && member?.accepted ? "accepted" : "registered", invitedAt: member?.invitedAt || new Date().toISOString(), acceptedAt: member?.acceptedAt || "", revokedAt: "" });
              }
              await store.put("staffAccount", key, { shopId: fresh.id, staffId: input.staffId, email: input.email } satisfies StaffAccount);
            }
            const calendarConnected = input.email === fresh.owner && await connectOwnerCalendar(store, fresh, config);
            return json(res, { ok: true, calendarConnected });
          }
          if (action === "calendar" && method === "GET") {
            const connection = (await bookingCalendars(store, fresh, await effective(fresh))).find(connection => connection.email === user!.email);
            const account = (await staffAccounts(store, fresh)).find(account => account.email === user!.email);
            return json(res, { connected: !!connection, staffId: connection?.staffId || account?.staffId, email: user!.email, configured: !!process.env.GOOGLE_CLIENT_ID, loginUrl: user!.email === fresh.owner ? "/auth/google" : `/staff-login/${fresh.id}` });
          }
          if (action === "calendar/disconnect" && method === "POST") {
            await store.delete("calendar", `${fresh.id}:${user!.email}`);
            if (user!.email === fresh.owner) {
              const owner = await store.get<User>("user", fresh.owner);
              if (owner?.calendarRefreshToken) {
                delete owner.calendarRefreshToken;
                await store.put("user", fresh.owner, owner);
              }
            }
            return json(res, { ok: true });
          }
          if (action === "calendar/connect" && method === "POST") {
            if (!process.env.GOOGLE_CLIENT_ID) fail(503, tr("Google ログインをサーバーで設定してください"));
            const { staffId } = z.object({ staffId: z.string().min(1) }).parse(await body(req));
            const config = await effective(fresh);
            if (!config?.staff.some(s => s.id === staffId)) fail(400, tr("予約の担当者を選択してください"));
            if (staffId === ownerStaffId) fail(user!.email === fresh.owner ? 400 : 403, tr("店主の追加登録は不要です。ログイン時のカレンダーを自動で利用します。"));
            const assigned = (await staffAccounts(store, fresh)).find(account => account.email === user!.email);
            if (assigned && assigned.staffId !== staffId) fail(403, tr("登録されている担当スタッフで接続してください"));
            if ((await connections(store, fresh)).some(c => c.staffId === staffId && c.email !== user!.email)) fail(409, tr("この担当者は別のメンバーが連携済みです"));
            const state = randomBytes(32).toString("base64url");
            const verifier = randomBytes(48).toString("base64url");
            await store.put("oauth", digest(state), { verifier, locale:getLocale(), calendarShopId: fresh.id, email: user!.email, staffId, expires: Date.now() + 600000 });
            res.setHeader("Set-Cookie", `gemihub_oauth=${state}; HttpOnly; SameSite=Lax; Path=/; Max-Age=600${origin().startsWith("https:") ? "; Secure" : ""}`);
            return json(res, { authUrl: oauth().generateAuthUrl({ access_type: "offline", prompt: "consent", login_hint: user!.email, scope: ["openid", "email", calendarScope], state, code_challenge: createHash("sha256").update(verifier).digest("base64url"), code_challenge_method: "S256" as never }) });
          }
          if (action === "system" && method === "GET") {
            if (!fresh.published) fail(409, tr("公開後に仕組み図を表示します"));
            const config = await effective(fresh);
            return json(res, {
              diagram: shopSystem(config),
              svg: systemSvg(config),
              overview: systemSvg(config, false),
              revision: fresh.revision,
            });
          }
          if (action === "build-context" && method === "GET") {
            const config = fresh.published ? await effective(fresh) : fresh.draft;
            return json(res, { config, revision: fresh.revision, hash: contentHash(config), history: fresh.history, published: !!fresh.published });
          }
          if (action === "conversations" && method === "POST") {
            const input = conversationInputSchema.parse(await body(req));
            if (input.intent !== "consult") assertOwner(user,fresh);
            return json(res,await createConversation(store,fresh,user!.email,input.intent,input.requestId,!!input.begin));
          }
          if (action === "system/question" && method === "POST") {
            const input = z
              .object({
                question: z.string().trim().min(1).max(4000),
                chat: chatReferenceSchema.optional(),
                intent: requestIntentSchema.optional(),
                revision: z.number().int(),
                hash: z.string().optional(),
                messages: z.array(messageSchema).max(30).default([]),
                imageIds: requestImageIdsSchema.default([]),
              })
              .parse(await body(req, 1500000));
            if(!fresh.published&&input.intent!=="create-shop")fail(409,tr("先にお店づくりを始めてください"));
            if(input.intent==="create-shop"){assertOwner(user,fresh);if(fresh.published)fail(409,tr("お店ができました。相談・修正・新ページ作成から選んでください"));}
            let savedChat = input.chat ? await readConversation(store,fresh,user!.email,input.chat.id) : undefined;
            if (savedChat && savedChat.intent !== input.intent) fail(409,tr("依頼の種類が変わっています。もう一度お話しください"));
            if (savedChat) {
              await appendChatMessage(store,fresh,savedChat,{role:"user",text:input.question,requestId:input.chat!.requestId,detail:{imageIds:input.imageIds}});
              savedChat = await readConversation(store,fresh,user!.email,savedChat.id);
              const previous = savedChat.messages.find(message => message.role === "assistant" && message.requestId === input.chat!.requestId);
              if (previous) return json(res,{answer:previous.text,...previous.detail,chat:savedChat});
            }
            if (input.revision !== fresh.revision)
              fail(409, tr("お店の仕様が変わりました。現在の仕様を更新してください"));
            const config = fresh.published ? await effective(fresh) : fresh.draft || emptyShop(user!.email);
            if (input.hash && input.hash !== contentHash(config)) fail(409, tr("お店の仕様が変わりました。現在の仕様を更新してください"));
            // Keep earlier attachments available without downloading their pixels on every interview turn.
            const imageIds = await conversationImageIds(store, fresh, savedChat, input.imageIds);
            if (imageIds.length) assertOwner(user, fresh);
            const availableImages = new Set(imageIds);
            const loadedImages = new Map<string, RequestImage>();
            let imageToken: string | undefined;
            const loadImages = async (ids: string[]) => {
              if (ids.some(id => !availableImages.has(id))) fail(404, tr("画像がありません"));
              const missing = ids.filter(id => !loadedImages.has(id));
              if (missing.length) {
                imageToken ??= await fileToken(fresh);
                for (const image of await readRequestImages(store, fresh, missing, crmFiles, imageToken)) loadedImages.set(image.id, image);
              }
              return ids.map(id => loadedImages.get(id)!);
            };
            const images = await loadImages(fresh.published ? imageIds : input.imageIds);
            const excluded = new Set(savedChat?.messages.slice(-25).map(message=>message.id) || []);
            const relatedHistory = fresh.published ? await searchConversationHistory(store,fresh,user!.email,input.question,excluded) : [];
            const interview = !fresh.published ? initialInterviewFacts(savedChat?.messages || [...input.messages, { role: "user", text: input.question, detail: { imageIds: input.imageIds } }], { industry: fresh.draft?.industry }) : undefined;
            const response = interview?.question ? { answer: interview.question, changeRequest: true, ready: false } : await intelligence.explainSystem(input.intent ? `${requestIntentInstruction[input.intent]}\n${input.question}` : input.question, config, useDemoAi(), { messages: savedChat ? conversationContext({...savedChat,messages:savedChat.messages.filter(message => message.requestId !== input.chat!.requestId)}) : input.messages, history: fresh.history, initialSetup:!fresh.published, relatedHistory, searchHistory:query=>searchConversationHistory(store,fresh,user!.email,query,excluded), ...(!fresh.published ? {facts: interview, region: fresh.regionDefault || regionOf(config), availableImageIds: imageIds, loadImages} : {}), ...(images.length ? { images } : {}) });
            if (fresh.published && !same(config, await effective(fresh))) fail(409, tr("回答中にお店の仕様が変わりました。現在の仕様を更新して質問し直してください"));
            let answer: {answer:string;changeRequest:boolean;ready?:boolean} = input.intent === "consult" ? { ...response, changeRequest: false, ready: false } : response;
            if(input.intent==="create-shop"&&answer.ready&&!answeredFinalDetails(savedChat?.messages || [...input.messages,{role:"user",text:input.question}])) answer={answer:tr(finalDetailsQuestion),changeRequest:true,ready:false};
            if (savedChat) await appendChatMessage(store,fresh,savedChat,{role:"assistant",text:answer.answer,requestId:input.chat!.requestId,detail:{changeRequest:answer.changeRequest,ready:answer.ready}});
            return json(res,{...answer,...(savedChat ? {chat:await readConversation(store,fresh,user!.email,savedChat.id)} : {})});
          }
          if (action === "visual/identify" && method === "POST") {
            assertOwner(user, fresh);
            if (fresh.publishingPlanId)
              fail(409, tr("公開処理が完了してからお試しください"));
            const input = z
              .object({
                media: mediaSchema,
                instruction: z.string().trim().min(1).max(4000),
                messages: visualMessagesSchema.default([]),
                preview: visualPreviewOptionsSchema.optional(),
                planId: z.string().optional(),
                displayed: shopSchema,
                local: z.object({ base: z.number().int(), source: shopSchema.nullable(), pageId: z.string().optional(), part: z.enum(["header", "footer"]).optional(), theme: z.boolean().optional(), content: z.boolean().optional() }).optional(),
                screen: z.object({ id: z.string().max(200), label: z.string().max(200), file: z.string().max(300) }).optional(),
              })
              .parse(await body(req, 12000000));
            if (
              input.media.mimeType !== "image/png" ||
              input.media.data.length > 5600000
            )
              fail(400, tr("4MB以下の PNG を指定してください"));
            const source = fresh.published ? await effective(fresh) : null;
            let config = source;
            if (input.local) {
              const scope = input.local.theme ? { kind: "theme" as const } : input.local.part ? { kind: "part" as const, part: input.local.part } : input.local.pageId ? { kind: "page" as const, pageId: input.local.pageId } : { kind: input.local.content ? "content" as const : "shared" as const };
              if (input.planId || !same(scopedSource(input.local.source, scope), scopedSource(source, scope)))
                fail(409, tr("本番の内容が変わりました。最新の内容を取り込んでください"));
              config = input.displayed;
            }
            if (input.planId) {
              const plan = await store.get<Plan>("plan", input.planId);
              if (
                !plan ||
                plan.shopId !== fresh.id ||
                !plan.approved ||
                plan.base !== fresh.revision
              )
                fail(409, tr("最新の承認済みプレビューを開き直してください"));
              config = plan.config;
            }
            if (
              !config ||
              !same(shopSchema.parse(config), input.displayed)
            )
              fail(
                409,
                tr("画面の設定が古くなっています。開き直して印をつけてください"),
              );
            if (input.local?.pageId && !config.pages.some(p => p.id === input.local!.pageId)) fail(400, tr("対象ページがありません"));
            const targets = visualTargets(config).filter(t => !input.local || (input.local.theme ? t.id === "theme" || t.id.startsWith("component:") : input.local.part ? t.id === `part:${input.local.part}` || input.local.part === "header" && headerCopyKeys.some(key => t.id === `copy:${key}`) : input.local.pageId
              ? t.id.startsWith(`page:${input.local.pageId}:`)
              : t.id !== "theme" && !t.id.startsWith("menu:") && !t.id.startsWith("staff:") && !t.id.startsWith("page:") && !t.id.startsWith("part:") && !headerCopyKeys.some(key => t.id === `copy:${key}`)));
            const availableTargets = targets.filter(t => !t.id.startsWith("screen:") || !input.screen || t.id === `screen:${input.screen.id}`);
            const result = await withAiDeadline(visualModelTimeoutMs, () => intelligence.identifyVisual(
              input.media,
              availableTargets,
              input.instruction,
              input.screen,
              input.messages,
            ));
            const candidates = result.ids.flatMap(id => availableTargets.filter(target => target.id === id)).slice(0, 1);
            if (!candidates.length) return json(res, { id: "", candidates: [], explanation: result.explanation });
            const visual: VisualRequest = {
              id: randomUUID(),
              shopId: fresh.id,
              base: fresh.revision,
              source,
              config,
              candidates,
              messages: input.messages,
              screen: input.local?.theme ? "theme" : input.local?.part || (input.local?.pageId ? `page:${input.local.pageId}` : input.screen?.id),
              preview: input.preview,
              createdAt: Date.now(),
            };
            await store.put("visual", visual.id, visual);
            return json(res, {
              id: visual.id,
              candidates,
              explanation: result.explanation,
            });
          }
          if (action === "posts" && method === "GET")
            return json(res, await postsFor(fresh));
          if (action === "posts" && method === "POST") {
            return await store.locked(postLockKey(fresh.id), async () => {
            assertOwner(user, fresh);
            const { content, publish, requestId, autoMetadata } = z
              .object({ content: postContentSchema, publish: z.boolean().optional(), requestId:z.uuid().optional(), autoMetadata:z.boolean().optional() })
              .parse(await body(req));
            const creationId = requestId ? digest(`${fresh.id}:${user!.email}:post:${requestId}`) : randomUUID();
            const creationHash = digest(JSON.stringify({content,publish}));
            const receipt = requestId ? await store.get<{hash:string;postId:string}>("postCreation",creationId) : undefined;
            if(receipt){if(receipt.hash!==creationHash)fail(409,tr("保存する記事の内容が変わっています"));return json(res,(await postsFor(fresh)).find(post=>post.id===receipt.postId)||fail(404,tr("記事がありません")));}
            if(autoMetadata)content.slug=uniquePostSlug(content,await postsFor(fresh),creationId);
            if (publish && (!fresh.published || fresh.publishingPlanId)) fail(409, tr("先にお店の反映処理を完了してください"));
            const at = new Date().toISOString();
            const post: Post = {
              id: creationId,
              shopId: fresh.id,
              draft: content,
              published: null,
              version: 1,
              createdAt: at,
              updatedAt: at,
              updatedBy: user!.email,
            };
            await validateImageIds(store, fresh, postImageIds(content.body));
            validatePostAddress(post, content, await postsFor(fresh));
            if (publish) {
              post.published = structuredClone(content); post.publishedAt = at; post.address = postAddress(content);
              fresh.history.push({ at, summary: tr("{0}を保存・公開：{1}", postLabel(content.category), content.title) });
            }
            await store.transaction(async () => {
              await store.put("post", post.id, post);
              if(requestId)await store.put("postCreation",creationId,{hash:creationHash,postId:post.id});
              if (publish) await savePublicShop(fresh);
              await enqueue(fresh, "posts", publish ? {} : { postId: post.id });
            });
            return json(res, post);
            });
          }
          const postAction = action.match(
            /^posts\/([^/]+)\/(save|publish|unpublish|delete)$/,
          );
          if (postAction && method === "POST") {
            return await store.locked(postLockKey(fresh.id), async () => {
            assertOwner(user, fresh);
            const post = (postAction[2] === "delete" ? await store.records<Post>("post", fresh) : await postsFor(fresh)).find(
              (p) => p.id === postAction[1],
            );
            if (!post || post.shopId !== fresh.id)
              fail(404, tr("記事がありません"));
            const raw = await body(req);
            const deleting = postAction[2] === "delete";
            if (deleting) {
              z.object({ confirmed: z.literal(true), version: z.number().int().positive() }).parse(raw);
              if (post.deletedAt) return json(res, post);
            }
            const changesPublication = deleting ? !!post.published : postAction[2] !== "save" || (raw as { publish?: boolean }).publish === true;
            const { version } = z
              .object({ version: z.number().int().positive() })
              .parse(raw);
            if (version !== post.version)
              fail(
                409,
                tr("別の画面で記事が更新されました。一覧から記事を開き直してください"),
              );
            const at = new Date().toISOString();
            if (postAction[2] === "save") {
              const { content, publish } = z
                .object({ content: postContentSchema, publish: z.boolean().optional() })
                .parse(raw);
              if (publish && (!fresh.published || fresh.publishingPlanId)) fail(409, tr("先にお店の反映処理を完了してください"));
              await validateImageIds(store, fresh, postImageIds(content.body));
            validatePostAddress(post, content, await postsFor(fresh));
              post.draft = content;
              if (publish) {
                post.published = structuredClone(content); post.publishedAt = at; post.address = postAddress(content);
                fresh.history.push({ at, summary: tr("{0}を保存・公開：{1}", postLabel(content.category), content.title) });
              }
            } else if (postAction[2] === "publish") {
              z.object({ approved: z.literal(true) }).parse(raw);
              if (!fresh.published)
                fail(409, tr("先にお店の予約ページを公開してください"));
              if (fresh.publishingPlanId)
                fail(409, tr("お店の公開処理を完了してから記事を公開してください"));
              for(const imageId of postImageIds(post.draft.body))await readMenuImage(store,fresh,imageId,crmFiles,await fileToken(fresh));
              validatePostAddress(post, post.draft, await postsFor(fresh));
              post.published = structuredClone(post.draft);
              post.publishedAt = at;
              post.address = postAddress(post.draft);
              fresh.history.push({
                at,
                summary: tr("{0}を公開：{1}", postLabel(post.draft.category), post.draft.title),
              });
            } else if (deleting) {
              post.published = null;
              post.deletedAt = at;
              fresh.history.push({ at, summary: tr("{0}を削除：{1}", postLabel(post.draft.category), post.draft.title) });
            } else {
              if (!post.published) fail(409, tr("この記事はすでに非公開です"));
              fresh.history.push({
                at,
                summary: tr("{0}を非公開：{1}", postLabel(post.published.category), post.published.title),
              });
              post.published = null;
            }
            post.version++;
            post.updatedAt = at;
            post.updatedBy = user!.email;
            await store.transaction(async () => {
              await store.put("post", post.id, post);
              if (changesPublication) await savePublicShop(fresh);
              else if (deleting) await store.saveShop(fresh);
              await enqueue(fresh, "posts", changesPublication || deleting ? {} : { postId: post.id });
            });
            return json(res, post);
            });
          }
          if (action === "plan" && method === "POST") {
            assertOwner(user, fresh);
            if (fresh.publishingPlanId)
              fail(
                409,
                tr("公開処理が未完了です。承認済みプランの公開を再試行してください"),
              );
            const input = z
              .object({
                text: z.string().min(1).max(10000),
                chat: chatReferenceSchema.optional(),
                intent: requestIntentSchema.optional(),
                imageIds: requestImageIdsSchema.default([]),
                config: shopSchema.optional(),
                context: z.object({ revision: z.number().int(), hash: z.string() }).optional(),
                local: z.object({ base: z.number().int(), source: shopSchema.nullable(), requestId: z.uuid(), scope: releaseScopeSchema.optional() }).optional(),
                visual: z
                  .object({ id: z.string(), target: z.string() })
                  .optional(),
              })
              .parse(await body(req, 1500000));
            const savedChat = input.chat ? await readConversation(store,fresh,user!.email,input.chat.id) : undefined;
            if (savedChat && savedChat.intent !== input.intent) fail(409,tr("チャットの種類が変わっています"));
            const chatPlanId = input.chat ? digest(`${fresh.id}:chat-plan:${input.chat.id}:${input.chat.requestId}`) : undefined;
            const existingChatPlan = chatPlanId ? await store.get<Plan>("plan",chatPlanId) : undefined;
            if (existingChatPlan?.shopId === fresh.id && input.chat) { await attachChatPlan(store,fresh,user!.email,input.chat,existingChatPlan.id); return json(res,await initialPlanFacts(existingChatPlan,fresh)); }
            const previousReply = savedChat?.messages.find(message => message.role === "assistant" && message.requestId === input.chat!.requestId);
            if (input.chat && !previousReply) fail(409,tr("変更案の元になった会話が見つかりません"));
            if(input.intent==="create-shop"&&savedChat&&(!previousReply?.detail.ready||!answeredFinalDetails(savedChat.messages.filter(message=>message.sequence<=previousReply.sequence))))fail(409,tr("確認画面へ進む前に、ほかに伝えたいことがあるかお答えください"));
            if (previousReply?.detail.planId) {
              const previous = await store.get<Plan>("plan",previousReply.detail.planId);
              if (previous?.shopId === fresh.id) return json(res,await initialPlanFacts(previous,fresh));
            }
            const current = fresh.published ? await effective(fresh) : null;
            if(input.intent==="create-shop"&&current)fail(409,tr("お店は作成済みです。修正を選んでください"));
            if (input.intent === "consult") fail(400, tr("相談では設定を変更しません。修正または新ページ作成を選んでください"));
            if (input.intent === "new-page" && (!current || input.config || input.local || input.visual)) fail(400, tr("新ページ作成は仮公開したあとに依頼してください"));
            if (input.context && (input.context.revision !== fresh.revision || input.context.hash !== contentHash(current))) fail(409, tr("お店の仕様が変わりました。現在の仕様を更新して変更を相談し直してください"));
            let releaseConfig = input.config;
            if (input.local?.scope && input.config) releaseConfig = shopSchema.parse(scopedConfig(current, input.config, input.local.scope));
            const localPlanId = input.local ? digest(`${fresh.id}:${user!.email}:${input.local.requestId}`) : undefined;
            if (input.local) {
              if (!input.config || input.visual) fail(400, tr("反映するローカル設定を指定してください"));
              const previous = await store.get<Plan>("plan", localPlanId!);
              if (previous) {
                if (previous.shopId !== fresh.id || JSON.stringify(previous.config) !== JSON.stringify(releaseConfig)) fail(409, tr("反映する内容を確認し直してください"));
                return json(res, previous);
              }
              if (input.local.scope
                ? !same(scopedSource(input.local.source, input.local.scope), scopedSource(current, input.local.scope))
                : input.local.base !== fresh.revision || !same(input.local.source, current))
                fail(409, tr("本番の内容が変わりました。ローカル編集は保持しています。最新の内容を取り込んで変更を確認してください"));
            }
            let visual: VisualRequest | undefined;
            if (input.visual) {
              if (input.config)
                fail(400, tr("ペンの依頼と項目入力は別々に行ってください"));
              visual = await store.get<VisualRequest>(
                "visual",
                input.visual.id,
              );
              if (
                !visual ||
                visual.shopId !== fresh.id ||
                visual.base !== fresh.revision ||
                Date.now() - visual.createdAt > 1800000 ||
                !visual.candidates.some((t) => t.id === input.visual!.target)
              )
                fail(409, tr("印の対象を確認し直してください"));
              if (JSON.stringify(current) !== JSON.stringify(visual.source))
                fail(409, tr("設定が変わりました。画面を開き直してください"));
            }
            // A plan from a conversation uses every image attached in it, such as a sample page photo.
            const planImageIds = visual ? input.imageIds : await conversationImageIds(store, fresh, savedChat, input.imageIds);
            const images = await readRequestImages(store, fresh, planImageIds, crmFiles, planImageIds.length ? await fileToken(fresh) : "");
            const relatedHistory = input.intent ? await searchConversationHistory(store,fresh,user!.email,input.text,new Set(savedChat?.messages.slice(-24).map(message=>message.id) || [])) : [];
            const historicalContext = relatedHistory.length ? tr("参照用の過去の会話です。今回の変更依頼でも、反映済みという意味でもありません。現在の設定を優先してください。\n{0}\n今回の会話と依頼:\n", JSON.stringify(relatedHistory)) : "";
            // Read once: the interview's answers steer the theme and are laid over the proposal below.
            const interviewFacts = savedChat ? initialInterviewFacts(savedChat.messages, { industry: fresh.draft?.industry }) : undefined;
            const themeRunId = !current && !input.config ? digest(`${fresh.id}:initial-theme:${chatPlanId || input.text}:${planImageIds.join(",")}`) : undefined;
            const themeState = themeRunId ? await store.get<ThemeRun>("initialThemeRun", themeRunId) : undefined;
            let generation: ChatGeneration | undefined = input.chat ? { shopId: fresh.id, email: user!.email, chat: input.chat, base: fresh.revision, stage: "preparing", attempts: 0, startedAt: Date.now(), updatedAt: Date.now() } : undefined;
            const saveGeneration = async (update: Partial<ChatGeneration>) => {
              if (!generation) return;
              generation = { ...generation, ...update, updatedAt: Date.now() };
              await store.put("shopChatGeneration", generation.chat.id, generation);
            };
            await saveGeneration({});
            let proposalText = input.text;
            try {
              const proposed = input.config
                ? {
                    config: releaseConfig!,
                    summary: planSummary(current, releaseConfig!),
                  }
                : await intelligence.propose(
                    proposalText = visual
                      ? tr("ペンで選んだ対象 {0} のみ変更する。予約ルール・料金・所要時間など他の箇所は一切変えない。依頼：{1}", input.visual!.target, input.text)
                      : input.intent ? `${requestIntentInstruction[input.intent]}\n${historicalContext}${savedChat ? conversationContext(savedChat).map(message => `${message.role === "user" ? tr("店主") : "AI"}: ${message.text}`).join("\n") : input.text}` : input.text,
                    visual?.config || current,
                    user!.email,
                    useDemoAi(),
                    images,
                    // A new shop takes the region from the owner's first visit; later ones keep their own.
                    (visual?.config || current) ? (visual?.config || current)!.region : fresh.regionDefault,
                    themeRunId ? { deferTheme: true, state: themeState, ...(interviewFacts ? { shopName: interviewFacts.name, reservationsEnabled: interviewFacts.reservationsEnabled, articles: interviewFacts.articles, introductions: interviewFacts.introductions } : {}), save: async state => {
                      await store.put("initialThemeRun", themeRunId, state);
                      await saveGeneration({ stage: state.candidate ? "reviewing" : state.feedback.length ? "repairing" : "generating", attempts: state.attempts, preview: initialThemePreview(state) });
                    }, checkContrast: candidate => (intelligence.themeContrast || checkInitialThemeContrast)(candidate, images) } : undefined,
                  );
              if (!current && interviewFacts) {
                const facts = interviewFacts;
                if (facts.name) proposed.config.name = facts.name;
                if (facts.reservationsEnabled !== undefined) proposed.config.reservationsEnabled = facts.reservationsEnabled;
                if (facts.articles) proposed.config.appearance = { accent: "sage", layout: "standard", imageUrl: "", ...proposed.config.appearance, articles: facts.articles };
                proposed.config = initialIntroductionPages(proposed.config, facts.introductions);
                if (facts.reservationsEnabled !== undefined) proposed.summary = planSummary(null, proposed.config);
              }
              if (input.intent === "new-page") {
                const added = proposed.config.pages.filter(page => !current!.pages.some(existing => existing.id === page.id));
                if (!added.length) fail(400, tr("新しいページが見つかりませんでした。追加したいページをもう一度教えてください"));
                proposed.config = shopSchema.parse({ ...current!, pages: [...current!.pages, ...added] });
                proposed.summary = planSummary(current, proposed.config);
              }
              if (!input.config) validateProposedImages(proposed.config, visual?.config || current, images);
              if (visual) {
                proposed.config = validateVisualChange(
                  visual.config,
                  proposed.config,
                  input.visual!.target,
                );
                proposed.summary = planSummary(current, proposed.config);
              }
              // A live shop must stay bookable; refuse here so no unusable plan is left behind.
              if (fresh.publication === "public" && !canPublishShop(proposed.config)) fail(400, tr("公開中のお店には、予約できるメニューが1件以上必要です。"));
              // A first proposal without a theme opens with the built-in design; the shop's own design is made meanwhile.
              const deferredTheme = !!themeRunId && !proposed.config.appearance?.theme && !(useDemoAi());
              const plan: Plan = {
                id: localPlanId || chatPlanId || randomUUID(),
                local: !!input.local,
                scope: input.local?.scope,
                shopId: fresh.id,
                base: fresh.revision,
                ...proposed,
                ...(themeRunId ? { themeRunId } : {}),
                ...(deferredTheme ? { themeProposal: true as const } : {}),
                approved: false,
                requiresSetup: !current && !input.config,
                createdAt: Date.now(),
                checklist:checklist(),
                source: current,
                ...(input.chat ? {chat:input.chat} : {}),
                ...(!input.config && !input.visual ? { request: input.text.slice(0, 2000) } : {}),
              };
              if (!plan.summary.length) fail(400, tr("変更点がありません"));
              artifacts(plan.config, '<title></title><div id="root"></div>');
              await store.transaction(async () => {
                await store.put("plan", plan.id, plan);
                if (input.chat) await attachChatPlan(store,fresh,user!.email,input.chat,plan.id);
                await saveGeneration({ stage: "complete", planId: plan.id, preview: undefined });
                if (deferredTheme) await startThemeProposal({ shopId: fresh.id, themeRunId: themeRunId!, planId: plan.id, request: proposalText.slice(0, 10000), imageIds: planImageIds, config: plan.config });
              });
              return json(res, plan);
            } catch (error) {
              await saveGeneration({ stage: "failed" }).catch(() => {});
              throw error;
            }
          }
          const p = action.match(/^plans\/([^/]+)\/(approve|publish)$/);
          if (p && method === "POST") {
            assertOwner(user, fresh);
            const plan = await store.get<Plan>("plan", p[1]);
            if (!plan || plan.shopId !== fresh.id)
              fail(404, tr("プランがありません"));
            if (fresh.lastPublishedPlanId === plan.id)
              return json(res, { ok: true, url: `/s/${fresh.slug}` });
            if (plan.base !== fresh.revision)
              fail(409, tr("公開内容が変わりました。プランを作り直してください"));
            const corrected = await initialPlanFacts(plan, fresh);
            if (corrected !== plan) {
              Object.assign(plan, corrected);
              await store.put("plan", plan.id, plan);
              if (plan.approved) fresh.draft = plan.config;
            }
            if (p[2] === "approve") {
              plan.approved = true;
              await store.put("plan", plan.id, plan);
              fresh.draft = plan.config;
              await store.saveShop(fresh);
              return json(res, { ok: true });
            }
            const input = z.object({ publication: z.enum(["provisional", "public"]).optional(), themeStartedAt: z.number().int().positive().optional() }).parse(await body(req));
            let appliedTheme: ThemeProposal | undefined;
            if (input.themeStartedAt !== undefined) {
              const proposal = await store.get<ThemeProposal>("themeProposal", fresh.id);
              if (fresh.published || input.publication === "public" || !proposal?.theme || proposal.status !== "ready" ||
                proposal.startedAt !== input.themeStartedAt || !proposalMatchesPlan(proposal, plan))
                fail(409, tr("デザインの提案が変わりました。画面を読み直して確認してください。"));
              appliedTheme = proposal;
              plan.config = shopSchema.parse({
                ...plan.config,
                appearance: { accent: "sage", layout: "standard", imageUrl: "", ...plan.config.appearance, theme: proposal.theme },
              });
            }
            return json(res, await publishConfiguration(fresh, plan, input.publication, false, user, appliedTheme));
          }
          if (action === "publication-preview" && method === "GET") {
            assertOwner(user, fresh);
            if (!fresh.published || fresh.publishingPlanId) fail(409, tr("先に仮公開を完了してください"));
            const config = await effective(fresh);
            const posts = publicPosts(await postsFor(fresh));
            return json(res, { config, posts, publication: fresh.publication || "public", revision: fresh.revision, hash: contentHash({ config, posts }) });
          }
          if (method === "POST" && /^theme-proposal\/(?:retry|dismiss|applied)$/.test(action)) {
            assertOwner(user, fresh);
            const proposal = await themeProposalFor(fresh.id, url.searchParams.get("plan")) || fail(404, tr("デザインの提案がありません"));
            const verb = action.split("/")[1];
            if (verb === "retry") {
              if (themeProposalView(proposal).status !== "failed") fail(409, tr("デザインは作成中か、作成済みです"));
              const { status: _status, startedAt: _started, updatedAt: _updated, error: _error, theme: _theme, ...input } = proposal;
              return json(res, themeProposalView(await startThemeProposal(input)));
            }
            const status = verb === "dismiss" ? "dismissed" : "applied";
            if (proposal.status === status) return json(res, { status: "none" });
            if (status === "applied") {
              const currentTheme = fresh.published && (await effective(fresh)).appearance?.theme;
              if (proposal.status !== "ready" || !proposal.theme || !currentTheme || contentHash(currentTheme) !== contentHash(proposal.theme))
                fail(409, tr("先にデザインを反映してください。"));
            } else if (!["ready", "failed"].includes(themeProposalView(proposal).status)) {
              fail(409, tr("デザインは作成中か、作成済みです"));
            }
            await store.put("themeProposal", fresh.id, { ...proposal, status, updatedAt: Date.now() });
            return json(res, { status: "none" });
          }
          if (action === "publication" && method === "POST") {
            assertOwner(user, fresh);
            const input = z.object({ publication: z.literal("public"), revision: z.number().int().nonnegative(), hash: z.string().regex(/^[a-f0-9]{64}$/) }).parse(await body(req));
            if (!fresh.published || fresh.publishingPlanId) fail(409, tr("先に仮公開を完了してください"));
            if (fresh.revision !== input.revision) fail(409, tr("お店の内容が変わりました。最新の内容を確認してから全公開してください"));
            const config = await effective(fresh);
            const posts = publicPosts(await postsFor(fresh));
            if (input.hash !== contentHash({ config, posts })) fail(409, tr("プレビュー後に内容が変わりました。最新の内容を読み直して確認してください"));
            if (!canPublishShop(config)) fail(400, tr("本番公開する前に、予約できるメニューを1件以上登録してください。"));
            if (fresh.publication !== "public") {
              await assertPublicDesignDecided(fresh);
              fresh.publication = "public";
              fresh.history.push({ at: new Date().toISOString(), summary: tr("本番公開に切り替えました") });
              await savePublicShop(fresh);
              if (process.env.GEMIHUB_HYBRID_DEMO === "true")
                return json(res, { ok: true, url: `/s/${fresh.slug}`, town: await listOnParent(fresh, config) });
            }
            return json(res, { ok: true, url: `/s/${fresh.slug}` });
          }
          if (customerRoute && method === "POST") {
            const loadCustomers = () => customersFor(fresh, url);
            const customers = await loadCustomers();
            const email = normalizeEmail(decodeURIComponent(customerRoute[1] || ""));
            const customer = customers.find(customer => customer.email === email) || fail(404, tr("お客様が見つかりません"));
            const tail = customerRoute[2] || "";
            if (tail === "notes" && method === "POST") {
              const token = await fileToken(fresh);
              await addCustomerNote(store, fresh, email, user!.email, await body(req, 15 * 1024 * 1024), crmFiles, token);
              return json(res, (await loadCustomers()).find(customer => customer.email === email));
            }
            const noteRoute = tail.match(/^notes\/([^/]+)(?:\/(delete|files)(?:\/([^/]+))?)?$/);
            if (noteRoute) {
              const note = (await store.records<CustomerNote>("customerNote", fresh)).find(note => note.id === noteRoute[1] && normalizeEmail(note.email) === email && note.status === "active") || fail(404, tr("メモがありません"));
              if (method === "POST" && (!noteRoute[2] || noteRoute[2] === "delete")) {
                const input = z.object({ text: z.string().max(10000).optional(), attachmentNames: z.array(customerAttachmentSchema.pick({ id: true, name: true })).max(5).optional(), previousUpdatedAt: z.string() }).parse(await body(req));
                if (input.previousUpdatedAt !== note.updatedAt) fail(409, tr("メモが更新されています。詳細を開き直して確認してください。入力内容は画面に残っています"));
                if (!noteRoute[2]) {
                  if (input.text === undefined && !input.attachmentNames?.length) fail(400, tr("変更内容を指定してください"));
                  if (input.text !== undefined && !input.text.trim() && !note.attachments.length) fail(400, tr("メモを入力してください"));
                  const names = input.attachmentNames || [];
                  if (new Set(names.map(file => file.id)).size !== names.length || names.some(file => !note.attachments.some(attachment => attachment.id === file.id))) fail(400, tr("添付ファイルを確認してください"));
                  for (const file of names) {
                    const attachment = note.attachments.find(attachment => attachment.id === file.id)!;
                    if (attachment.name === file.name) continue;
                    const token = await fileToken(fresh);
                    await crmFiles.rename(fresh, token, file.id, file.name);
                    attachment.name = file.name;
                  }
                  if (input.text !== undefined) note.text = input.text;
                } else note.status = "deleted";
                note.updatedAt = new Date(Math.max(Date.now(), Date.parse(note.updatedAt) + 1)).toISOString();
                note.updatedBy = user!.email;
                await store.put("customerNote", note.id, note);
                await touchCustomer(store, fresh, email, note);
                return json(res, (await loadCustomers()).find(customer => customer.email === email));
              }
            }
          }
          if (action === "invite" && method === "POST") {
            assertOwner(user, fresh);
            const { email } = z
              .object({ email: emailSchema })
              .parse(await body(req));
            if (email === fresh.owner)
              fail(400, tr("店主はすでに運営メンバーです"));
            const id = `${fresh.id}:${email}`;
            if (
              !(await store.get("member", id)) ||
              (await store.get<{ status?: string }>("member", id))?.status ===
                "revoked"
            )
              await store.put("member", id, {
                shopId: fresh.id,
                email,
                accepted: false,
                status: "invited",
                invitedAt: new Date().toISOString(),
              });
            await enqueue(fresh, "mail", {
              to: email,
              mailKind: "staff_invite",
              subject: tr("お店の運営に招待されました"),
              body: tr("{0}の運営に招待されました。{1} にこのメールアドレスの Google アカウントでログインして招待を承諾してください。", fresh.published?.name || tr("お店"), origin()),
            });
            await flushMail(fresh);
            return json(res, { ok: true });
          }
          if (action === "members/revoke" && method === "POST") {
            assertOwner(user, fresh);
            const { email } = z
              .object({ email: emailSchema })
              .parse(await body(req));
            const id = `${fresh.id}:${email}`;
            const member = await store.get<Record<string, unknown>>(
              "member",
              id,
            );
            if (!member) fail(404, tr("メンバーがありません"));
            await store.put("member", id, {
              ...member,
              accepted: false,
              status: "revoked",
              revokedAt: new Date().toISOString(),
            });
            await store.delete("calendar", `${fresh.id}:${email}`);
            await store.delete("staffAccount", `${fresh.id}:${email}`);
            return json(res, { ok: true });
          }
          if (action === "domain" && method === "POST") {
            assertOwner(user, fresh);
            const { domain } = z
              .object({
                domain: z
                  .string()
                  .toLowerCase()
                  .regex(
                    /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/,
                  ),
              })
              .parse(await body(req));
            return await store.locked(`domain:${domain}`, async () => {
              if (
                domain === appHost ||
                (await store.list<Shop>("shop")).some(
                  (s) => !isArchivedShop(s) && s.id !== fresh.id && s.domainVerified && s.domain === domain,
                )
              )
                fail(409, tr("このドメインは利用できません"));
              if (fresh.domain === domain) return json(res, { ok: true });
              if (domain === process.env.SITE_DOMAIN || domain.endsWith(`.${process.env.SITE_DOMAIN}`) ||
                  ["gemihub.net", "kiokuflow.net", "kakeratta.net"].some(suffix => domain === suffix || domain.endsWith(`.${suffix}`)))
                fail(409, tr("このドメインは利用できません"));
              fresh.domain = domain;
              fresh.domainVerified = false;
              fresh.domainManaged = true;
              fresh.domainToken = randomBytes(24).toString("hex");
              await savePublicShop(fresh);
              return json(res, { ok: true });
            });
          }
          if (action === "domain/remove" && method === "POST") {
            assertOwner(user, fresh);
            delete fresh.domain;
            delete fresh.domainToken;
            delete fresh.domainVerified;
            delete fresh.domainManaged;
            await savePublicShop(fresh);
            return json(res, { ok: true });
          }
          if (action === "domain/verify" && method === "POST") {
            assertOwner(user, fresh);
            if (!fresh.domain || !fresh.domainToken)
              fail(400, tr("先にドメインを設定してください"));
            return await store.locked(`domain:${fresh.domain}`, async () => {
              const records = await resolveTxt(`_gemihub.${fresh.domain}`).catch(() => []);
              if (!records.some((r) => r.join("") === fresh.domainToken))
                fail(400, tr("確認用 TXT レコードが見つかりません"));
              if ((await store.list<Shop>("shop")).some(s => !isArchivedShop(s) && s.id !== fresh.id && s.domainVerified && s.domain === fresh.domain))
                fail(409, tr("このドメインは利用できません"));
              fresh.domainVerified = true;
              await savePublicShop(fresh);
              return json(res, { ok: true });
            });
          }
          if (action === "documents" && method === "GET")
            return json(
              res,
              documents(
                fresh.published ? await effective(fresh) : fresh.draft || sample,
                fresh.history,
              ),
            );
          fail(404, tr("見つかりません"));
        });
      }
      const publicRoute = path.match(/^\/api\/public\/([^/]+)(?:\/(.*))?$/);
      if (publicRoute) {
        const shopRef =
          allShops.find((s) => s.slug === publicRoute[1] && s.published) ||
          fail(404, tr("公開されたお店がありません"));
        if (hosted && hosted.id !== shopRef.id) fail(404, tr("お店がありません"));
        const action = publicRoute[2] || "";
        // Demo mode needs no customer sign-in: anyone who is not this shop's customer acts as its shared demo
        // customer. The session is left alone, so a demo owner trying their own storefront stays the owner.
        const shopper = async (shop: Shop): Promise<User | undefined> => {
          if (user?.role === "customer" && user.shopId === shop.id) return user;
          if (!shop.published || shop.published.industry === "restaurant" || !demoShoppersEnabled() || (!reservationsEnabled(shop.published) && !await store.hasPreviousBookings(shop))) return undefined;
          const demo: User = { email: demoCustomerEmail, name: tr("デモのお客様"), role: "customer", shopId: shop.id };
          await ensureDemoCustomer(demo, shop.id);
          return demo;
        };
        if (["auth/email", "auth/email/info", "auth/email/verify"].includes(action) && method === "POST") {
          const shop = await store.shop(shopRef.id) || fail(404, tr("お店がありません"));
          assertStorefrontAccess(shop);
          if (shop.publication === "provisional") fail(403, tr("仮公開中のため、このページを用意したユーザーのログインが必要です"));
          const requestOrigin = publicHost ? `https://${host}` : origin();
          const storefrontPath = publicHost ? "/" : `/s/${shop.slug}`;
          const input = await body(req, 2000);
          if (action === "auth/email") {
            await customerEmailLogin.request(shop, requestOrigin, storefrontPath, req.socket.remoteAddress || "unknown", input);
            return json(res, { ok: true });
          }
          if (action === "auth/email/info") return json(res, await customerEmailLogin.info(shop, requestOrigin, input));
          const customer = await customerEmailLogin.verify(shop, requestOrigin, input);
          await rememberJudgeOwner(shop.id);
          await login(store, res, customer);
          await customerLoginLog(customer);
          return json(res, { ok: true, redirectTo: `${storefrontPath}?pane=${customerStartPane(shop.published, await store.hasPreviousBookings(shop))}&lang=${getLocale()}` });
        }
        const imageRead = action.match(/^(menu-images|images)\/([a-f0-9]{64})$/);
        if (imageRead && method === "GET") {
          const shop = await store.shop(shopRef.id) || fail(404, tr("お店がありません"));
          assertStorefrontAccess(shop);
          const config = await effective(shop);
          const ids = imageRead[1] === "images" ? managedImageIds(config) : config.menus.filter(menu => menu.active).map(menu => menu.imageId);
          if (!ids.includes(imageRead[2]) && !(imageRead[1] === "images" && publishedPostImageIds(await postsFor(shop)).includes(imageRead[2]))) fail(404, tr("画像がありません"));
          return await imageResponse(req, res, shop, imageRead[2], url);
        }
        if (action === "page-views" && method === "POST") {
          const shop = await store.shop(shopRef.id) || fail(404, tr("お店がありません"));
          assertStorefrontAccess(shop);
          const input = z.object({ page: z.enum(["home", "reserve", "mine", "contact", "blogs", "announcements", "article", "custom"]), category: postCategorySchema.optional(), key: z.string().min(1).max(100).regex(/^[a-z0-9-]+$/).optional(), slug: z.string().min(1).max(100).regex(/^[a-z0-9-]+$/).optional(), visitorId: z.uuid().optional() }).strict().parse(await body(req, 600));
          let postId: string | undefined;
          // Beyond a budget the view goes uncounted, without a write or an error for the owner to chase.
          if (!telemetryAllowed(`${shop.id}:views`, pageViewShopLimit) || !input.visitorId && !telemetryAllowed(`${shop.id}:views:anonymous`, pageViewAnonymousLimit)) return json(res, { ok: true, ignored: true });
          if (input.visitorId) limitTelemetry(`${shop.id}:views:${input.visitorId}`);
          if (input.page === "article") {
            postId = await publishedArticleId(shop, input.category, input.key);
          } else if (input.category || input.key) fail(400, tr("入力形式が不正です"));
          if (input.page === "custom" ? !shop.published!.pages.some(page => page.slug === input.slug) : !!input.slug) fail(404, tr("見つかりません"));
          if ((input.page === "blogs" || input.page === "announcements") && !articleKinds(shop.published).includes(input.page)) fail(404, tr("見つかりません"));
          if (shop.publication !== "provisional" && !await operator(user, shop)) logs.pageView(shop.id, input.page, dateIn(new Date(), regionOf(shop.published).timeZone), input.visitorId, postId, user?.role === "customer" && user.shopId === shop.id ? user.email : undefined);
          return json(res, { ok: true });
        }
        if (action === "booking-events" && method === "POST") {
          const shop = await store.shop(shopRef.id) || fail(404, tr("お店がありません"));
          assertStorefrontAccess(shop);
          const input = z.object({ event: z.enum(bookingSteps), visitorId: z.uuid().optional(), staffId: z.string().min(1).max(100).optional() }).strict().parse(await body(req, 500));
          if (shop.publication === "provisional" || await operator(user, shop)) return json(res, { ok: true, ignored: true });
          if (input.staffId && !bookingStaff(shop.published!).some(person => person.id === input.staffId)) fail(400, tr("スタッフが見つかりません"));
          if (!telemetryAllowed(`${shop.id}:views`, pageViewShopLimit) || !input.visitorId && !telemetryAllowed(`${shop.id}:views:anonymous`, pageViewAnonymousLimit)) return json(res, { ok: true, ignored: true });
          if (input.visitorId) limitTelemetry(`${shop.id}:views:${input.visitorId}`);
          logs.bookingStep(shop.id, input.event, input.visitorId, user?.role === "customer" && user.shopId === shop.id ? user.email : undefined, input.staffId);
          return json(res, { ok: true });
        }
        if (action === "activity" && method === "POST") {
          const shop = await store.shop(shopRef.id) || fail(404, tr("お店がありません"));
          assertStorefrontAccess(shop);
          const input = z.object({ event: z.enum(customerScreens) }).strict().parse(await body(req, 200));
          if (await operator(user, shop)) return json(res, { ok: true, ignored: true });
          // Restaurant guests never sign in, so there is nobody to record the screen against.
          if (shop.published?.industry === "restaurant" && !(user?.role === "customer" && user.shopId === shop.id)) return json(res, { ok: true, ignored: true });
          const visitor = await shopper(shop) || fail(403, tr("このお店のお客様としてログインしてください"));
          limitTelemetry(`${shop.id}:activity:${visitor.email}`);
          logs.activity(shop.id, visitor.email, input.event);
          return json(res, { ok: true });
        }
        if (action === "inquiries" && method === "POST") {
          // Receiving and uploading attachments can be slow, so neither holds the shop lock.
          const shop = await store.shop(shopRef.id) || fail(404, tr("お店がありません"));
          assertStorefrontAccess(shop);
          if (!shop.published || isArchivedShop(shop)) fail(404, tr("公開されたお店がありません"));
          const guestAllowed = allowsGuestInquiries(shop.published);
          const visitor = await shopper(shop);
          if (!guestAllowed) {
            if (!visitor) fail(401, tr("このお店のお客様としてログインしてください"));
            if (!memberProfile(await store.get("customer", `${shop.id}:${visitor.email}`))) fail(428, tr("先に会員情報を登録してください"));
          }
          const input = await body(req, 15 * 1024 * 1024);
          const email = visitor?.email ?? z.object({ email: z.string().trim().max(254).pipe(emailSchema) }).parse(input).email;
          await stagePublicInquiry(store, shop, email, input, inquiryStorage(shop));
          const accepted = await store.locked(shop.id, async () => {
            const fresh = await store.shop(shop.id) || fail(404, tr("お店がありません"));
            if (!fresh.published || isArchivedShop(fresh)) fail(404, tr("公開されたお店がありません"));
            assertStorefrontAccess(fresh);
            const config = await effective(fresh);
            if (guestAllowed && !allowsGuestInquiries(config)) fail(409, tr("お店の設定が変わりました。ページを再読み込みしてください。"));
            // An unverified reply address is for the owner's reply. Send the automatic notification only to the shop.
            return createPublicInquiry(store, fresh, email, input, q => notify(fresh, config, visitor?.email ?? config.notificationEmail, tr("{0} お問い合わせを受け付けました", config.name), q.message, undefined, q.attachments, { mailKind: "inquiry_receipt", inquiryId: q.id }));
          });
          await flushMail(shop);
          void syncPaymentHistory(shop.id).catch(reportError);
          return json(res, accepted);
        }
        const bookingAction = /^(?:bookings|checkouts|slots|seats|transfers|waitlist)(?:\/|$)/.test(action);
        let deliverMail = false;
        const initialPageRead = method === "GET" && (!action || action === "coupons");
        const handlePublicRequest = async () => {
          const shop = await store.shop(shopRef.id) || fail(404, tr("お店がありません"));
          if (initialPageRead && (!shop.published || isArchivedShop(shop))) fail(404, tr("公開されたお店がありません"));
          assertStorefrontAccess(shop);
          const visitor = await shopper(shop);
          const customer = () => visitor || fail(401, tr("このお店のお客様としてログインしてください"));
          const paidCancellation = action.match(/^bookings\/([^/]+)\/(cancel|cancel-quote)$/);
          if (paidCancellation && ((method === "POST" && paidCancellation[2] === "cancel") || (method === "GET" && paidCancellation[2] === "cancel-quote"))) {
            const u = customer();
            const paid = await store.get<Checkout>("checkout", paidCancellation[1]);
            if (paid) {
              if (paid.shopId !== shop.id || paid.customer !== u.email) fail(404, tr("予約がありません"));
              if (paid.phase !== "confirmed" || !paid.booking.payment) fail(409, tr("支払いを確認中です。確定後にキャンセルしてください。"));
              if (paidCancellation[2] === "cancel-quote") {
                return (await cancellationQuote(paid, shop.published!));
              }
              const input = z.object({ expectedRefund: z.number().int().min(0).optional(), expectedTransfer: z.object({ price: z.number().int().positive(), deadline: z.iso.datetime() }).optional() }).parse(await body(req));
              const at = new Date().toISOString();
              if (!paid.booking.payment!.cancellation) {
                const quote = await cancellationQuote(paid, shop.published!, at);
                if (input.expectedRefund !== quote.amount) fail(409, tr("返金額を再確認してからキャンセルしてください。時間の経過で返金額が変わる場合があります。"));
                const offer = "transfer" in quote ? quote.transfer : undefined;
                if (offer) {
                  if (!("id" in offer) && (!input.expectedTransfer || input.expectedTransfer.price !== offer.price || input.expectedTransfer.deadline !== offer.deadline)) fail(409, tr("キャンセル条件が変わりました。返金予定額と受付期限を確認し直してください。"));
                  if (!("id" in offer)) await transfers.list(paid, u.email, offer, at);
                  deliverMail = true;
                  return ({ ok: true, cancellationPending: true, booking: customerBooking(paid.booking) });
                }
                if (input.expectedTransfer) fail(409, tr("キャンセル条件が変わりました。返金予定額と受付期限を確認し直してください。"));
              }
              const booking = await payments.cancel(paid, u.email, "customer", at);
              logs.activity(shop.id, u.email, "booking_cancelled", booking.id);
              deliverMail = true;
              return ({ ok: true, booking: customerBooking(booking) });
            }
            if (paidCancellation[2] === "cancel-quote") fail(404, tr("支払い済みの予約がありません"));
          }
          const livePosts = translatedPosts(publicPosts(await postsFor(shop)), translationFor(shop.id));
          if (action === "posts" && method === "GET") {
            const category = postCategorySchema
              .optional()
              .parse(url.searchParams.get("category") || undefined);
            const page = z.coerce
              .number()
              .int()
              .min(1)
              .max(100000)
              .parse(url.searchParams.get("page") || 1);
            const size = 12;
            const all = livePosts.filter(
              (p) => !category || p.category === category,
            );
            return ({
              items: all
                .slice((page - 1) * size, page * size)
                .map(summarizePost),
              total: all.length,
              page,
              size,
            });
          }
          const postRoute = action.match(
            /^posts\/(blogs|announcements)\/([a-z0-9-]+)$/,
          );
          if (postRoute && method === "GET") {
            const post =
              livePosts.find(
                (p) =>
                  p.category === postRoute[1] && postKey(p) === postRoute[2],
              ) || fail(404, tr("記事がありません"));
            return (post);
          }
          const existingPayment = action === "checkouts" || action.startsWith("checkouts/") || (action === "bookings" && method === "GET") || action === "transfers" || action === "transfers/mine" || /^transfers\/[a-f0-9]{64}\/(capture|abandon|resume|withdraw)$/.test(action) || /^waitlist(?:\/|$)/.test(action);
          const config = existingPayment ? shop.published! : await effective(shop);
          if (!reservationsEnabled(config) && config.industry === "other") {
            if (action === "transfers" && method === "GET") return [];
            if (["slots", "slots/next", "seats"].includes(action)
              || (["bookings", "waitlist"].includes(action) && method === "POST")
              || /^transfers\/[a-f0-9]{64}\/checkout$/.test(action)) fail(409, tr("このお店はオンライン予約を受け付けていません。"));
          }
          const ownProfile = async () => memberProfile(await store.get("customer", `${shop.id}:${customer().email}`));
          if (action === "coupons" && method === "GET") {
            return await couponWallet(store, shop, customer().email);
          }
          if (action === "profile" && method === "GET") {
            const u = customer();
            return ({ email: u.email, profile: await ownProfile(), suggestedName: u.name });
          }
          if (action === "profile" && method === "POST") {
            const u = customer();
            const profile = customerProfileSchema.parse(await body(req));
            const key = `${shop.id}:${u.email}`;
            const previous = await store.get<Record<string, unknown>>("customer", key);
            await store.put("customer", key, { ...previous, ...profile, shopId: shop.id, email: u.email, createdAt: previous?.createdAt || (memberProfile(previous) ? previous?.updatedAt : undefined) || new Date().toISOString(), updatedBy: u.email, updatedAt: new Date().toISOString() });
            return ({ profile });
          }
          if (!action && method === "GET") {
            const displayConfig = translationFor(shop.id)?.config || config;
            const isCustomer = !!visitor;
            const profile = isCustomer ? await ownProfile() : undefined;
            const previousBookings = config.industry === "other" && !reservationsEnabled(config) && await store.hasPreviousBookings(shop);
            return ({
              config:
                user?.email === shop.owner && user.authMethod !== "email" && !publicHost
                  ? displayConfig
                  : { ...displayConfig, catalogProducts: displayConfig.catalogProducts?.filter(product => product.active), notificationEmail: undefined },
              shopId: shop.id,
              canEdit: user?.email === shop.owner && user.authMethod !== "email" && !publicHost,
              isOperator: await operator(user, shop),
              customerProfile: profile,
              previousBookings,
              registrationRequired: config.industry !== "restaurant" && reservationsEnabled(config) && isCustomer && !profile,
              ...(visitor && visitor !== user ? { demoCustomer: { email: visitor.email, name: visitor.name } } : {}),
              preview: false,
              publication: shop.publication || "public",
              recentPosts: livePosts.slice(0, 5).map(summarizePost),
              ...(config.industry !== "restaurant" && (reservationsEnabled(config) || previousBookings) ? { authUrl: `${languageUrl(`${publicHost ? `https://${host}` : origin()}${publicHost ? "/" : `/s/${shop.slug}`}?pane=${customerStartPane(config, previousBookings)}`)}#email-login`,
              googleAuthUrl: process.env.GOOGLE_CLIENT_ID ? languageUrl(`${origin()}/auth/google?shop=${encodeURIComponent(shop.slug)}${hosted ? `&host=${encodeURIComponent(host)}` : ""}`) : undefined } : {}),
            });
          }
          if (action === "slots/next" && method === "GET")
            return (await nextAvailableSlots(store, shop, config, url.searchParams.get("menu") || "", url.searchParams.get("staff") || undefined, calendar, url.searchParams.getAll("option")));
          if (action === "slots" && method === "GET")
            return (await availableSlots(store, shop, config,
                url.searchParams.get("date") || "",
                url.searchParams.get("menu") || "",
                url.searchParams.get("staff") || undefined, calendar, undefined, url.searchParams.getAll("option")));
          if (action === "seats" && method === "GET") {
            // Seat counts only: no reservation details, so no sign-in is needed.
            const query = z.object({ date: z.iso.date(), people: z.coerce.number().int().min(1).max(200), course: z.string().regex(/^[a-z0-9_-]+$/).optional() })
              .safeParse({ date: url.searchParams.get("date"), people: url.searchParams.get("people"), course: url.searchParams.get("course") || undefined });
            if (!query.success) fail(400, tr("日付と人数を確認してください"));
            const { date, people, course } = query.data;
            const problem = seatingProblem(config, date, people, course);
            return ({ date, partySize: people, courseId: course, durationMinutes: durationFor(config, people, course), reservable: seatsFor(config, date),
              ...(problem ? { problem, reason: seatProblemText(problem, config, course) } : {}),
              slots: seatAvailability(config, await store.bookings(shop.id), date, people, course) });
          }
          if (action === "waitlist" && method === "GET") {
            const u = customer();
            return ((await store.records<SlotWish>("slotWish", shop)).filter(wish => wish.customer === u.email).sort((a, b) => a.date.localeCompare(b.date) || a.from.localeCompare(b.from)).map(({ id, date, from, to, menuId, optionIds, staffId, discountOnly }) => ({ id, date, from, to, menuId, optionIds, staffId, discountOnly })));
          }
          if (action === "waitlist" && method === "POST") {
            const u = customer();
            const profile = await ownProfile();
            if (!profile) fail(428, tr("先に会員情報を登録してください"));
            const { staffId, ...input } = slotWishInputSchema.parse(await body(req));
            const wish = { ...input, ...(staffId ? { staffId } : {}) };
            const invalid = wishError(config, wish, bookingDates(config));
            if (invalid) fail(400, invalid);
            if (staffId && !bookingStaff(config).some(person => person.id === staffId)) fail(400, tr("担当者を選び直してください"));
            const registration: SlotWish = { ...wish, id: randomUUID(), shopId: shop.id, customer: u.email, name: profile!.name, locale: getLocale(), createdAt: new Date().toISOString() };
            // Calendar I/O stays outside the mail lock. The enclosing booking lock keeps local availability stable.
            const [slots, listings] = await Promise.all([
              wish.discountOnly ? [] : availableSlots(store, shop, config, wish.date, wish.menuId, wish.staffId, calendar, undefined, wish.optionIds),
              waitlistListings(shop),
            ]);
            registration.seen = waitlistBaseline(config, registration, slots, listings);
            // The mail lock keeps a notice's update from restoring a wish removed at the same moment.
            return (await store.locked(mailLockKey(shop.id), async () => {
              const own = (await store.records<SlotWish>("slotWish", shop)).filter(item => item.customer === u.email);
              const same = own.find(item => JSON.stringify([item.date, item.from, item.to, item.menuId, [...item.optionIds].sort(), item.staffId, item.discountOnly]) === JSON.stringify([wish.date, wish.from, wish.to, wish.menuId, wish.optionIds, wish.staffId, wish.discountOnly]));
              if (same) return { ok: true, id: same.id };
              if (own.length >= maxWishesPerCustomer) fail(409, tr("空き通知は{0}件まで登録できます。不要な通知を止めてからお試しください。", maxWishesPerCustomer));
              await store.put("slotWish", registration.id, registration);
              return { ok: true, id: registration.id };
            }));
          }
          const wishAction = action.match(/^waitlist\/([a-f0-9-]{36})\/remove$/);
          if (wishAction && method === "POST") {
            const u = customer();
            await store.locked(mailLockKey(shop.id), async () => {
              const wish = await store.get<SlotWish>("slotWish", wishAction[1]);
              if (wish?.shopId === shop.id && wish.customer === u.email) await store.delete("slotWish", wish.id);
            });
            return ({ ok: true });
          }
          if (action === "checkouts" && method === "GET") {
            const u = customer();
            return ((await store.list<Checkout>("checkout")).filter(c => c.shopId === shop.id && c.customer === u.email && ["creating", "awaiting_approval", "capturing", "captured"].includes(c.phase)).map(checkoutView));
          }
          const checkoutAction = action.match(/^checkouts\/([a-f0-9]{64})\/(capture|abandon|resume)$/);
          if (checkoutAction && method === "POST") {
            const u = customer();
            const c = await store.get<Checkout>("checkout", checkoutAction[1]);
            if (!c || c.shopId !== shop.id || c.customer !== u.email) fail(404, tr("お支払いの記録がありません"));
            if (checkoutAction[2] === "abandon") {
              if (["creating", "awaiting_approval"].includes(c.phase)) { c.phase = "expired"; await store.put("checkout", c.id, c); }
            } else if (checkoutAction[2] === "resume") await payments.create(c);
            else await payments.capture(c, async () => {
              const b = c.booking;
              const date = dateIn(b.start, regionOf(config).timeZone);
              return (await availableSlots(store, shop, config, date, b.menuId, b.staffId, calendar, c.id, b.optionIds)).some(slot => slot.start === b.start && slot.end === b.end && slot.staffId === b.staffId);
            });
            deliverMail = true;
            return ({ ok: c.phase === "confirmed", booking: c.phase === "confirmed" ? customerBooking(c.booking) : undefined, checkout: checkoutView(c) });
          }
          const transferView = async (t: Transfer) => {
            const booking = (await store.get<Checkout>("checkout", t.bookingId))?.booking;
            return booking && { id: t.id, bookingId: t.bookingId, start: booking.start, end: booking.end, menu: bookingMenuName(config, booking), staff: bookingStaffName(config, booking.staffId), amount: t.price, currency: t.currency, discountPercent: t.discountPercent, deadline: t.deadline, policy: t.policy, bookingActive: booking.status === "active" };
          };
          if (action === "transfers" && method === "GET") {
            const now = Date.now();
            const open = (await transfers.forShop(shop.id)).filter(t => t.phase === "listed" && Date.parse(t.deadline) > now);
            const views = [];
            for (const t of open) {
              const view = await transferView(t);
              if (view?.bookingActive) views.push({ ...view, available: !buyerBusy(t, now), mine: !!visitor && t.seller === visitor.email });
            }
            return (views.sort((a, b) => a.start.localeCompare(b.start)));
          }
          if (action === "transfers/mine" && method === "GET") {
            const u = customer();
            const now = Date.now();
            const all = await transfers.forShop(shop.id);
            const selling = [];
            for (const t of all.filter(t => t.seller === u.email).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 50)) {
              const view = await transferView(t);
              const entry = (await store.get<Checkout>("checkout", t.bookingId))?.booking.transfers?.find(entry => entry.id === t.id);
              const replaced = t.replacedBy ? (await store.get<Checkout>("checkout", t.bookingId))?.booking.payment?.cancellation : undefined;
              const refund = entry?.refund || replaced;
              if (view) selling.push({ ...view, phase: t.phase, buying: buyerBusy(t, now), unsold: t.unsold, ...(refund ? { refund: { amount: refund.amount, status: refund.status } } : {}) });
            }
            const buying = [];
            for (const t of all.filter(t => t.phase === "listed" && t.buyer?.customer === u.email && ["creating", "awaiting_approval", "capturing", "captured"].includes(t.buyer.phase))) {
              const view = await transferView(t);
              if (view) buying.push({ ...view, phase: t.buyer!.phase, expires: t.buyer!.expires, approvalUrl: t.buyer!.phase === "awaiting_approval" ? t.buyer!.approvalUrl : undefined, review: !!t.buyer!.review });
            }
            return ({ selling, buying });
          }
          const transferAction = action.match(/^bookings\/([a-f0-9]{64})\/(transfer-quote|transfer)$/);
          if (transferAction && ((method === "GET" && transferAction[2] === "transfer-quote") || (method === "POST" && transferAction[2] === "transfer"))) {
            const u = customer();
            const c = await store.get<Checkout>("checkout", transferAction[1]);
            if (!c || c.shopId !== shop.id || c.customer !== u.email) fail(404, tr("予約がありません"));
            if (!reservationsEnabled(config) || !bookingTransferable(config, c.booking)) fail(409, tr("このメニューはキャンセル後の予約受付に対応していません"));
            if (transferAction[2] === "transfer-quote") {
              const { terms, reason } = await transfers.quote(c);
              return (terms ? { eligible: true, ...terms } : { eligible: false, reason });
            }
            const input = z.object({ price: z.number().int().positive(), deadline: z.iso.datetime() }).parse(await body(req));
            const t = await transfers.list(c, u.email, input);
            deliverMail = true;
            return ({ ok: true, transfer: await transferView(t) });
          }
          const listingAction = action.match(/^transfers\/([a-f0-9]{64})\/(withdraw|checkout|capture|abandon|resume)$/);
          if (listingAction && method === "POST") {
            const u = customer();
            const t = await store.get<Transfer>("transfer", listingAction[1]);
            if (!t || t.shopId !== shop.id) fail(404, tr("この空き枠は見つかりません"));
            const verb = listingAction[2];
            if (verb === "withdraw") {
              if (t.seller !== u.email) fail(404, tr("この空き枠は見つかりません"));
              if (Date.now() >= Date.parse(t.deadline)) fail(409, tr("受付期限を過ぎたため、キャンセルは取り消せません。返金状況をご確認ください。"));
              await transfers.withdraw(t);
              logs.activity(shop.id, u.email, "booking_cancellation_withdrawn", t.bookingId, t.id);
              return ({ ok: true });
            }
            if (verb === "checkout") {
              if (!await ownProfile()) fail(428, tr("先に会員情報を登録してください"));
              const input = z.object({ name: z.string().min(1).max(100), requestId: z.uuid(), consent: z.object({ amount: z.number().int().positive(), policy: refundTiersSchema }) }).parse(await body(req));
              if (input.consent.amount !== t.price || JSON.stringify(input.consent.policy) !== JSON.stringify(t.policy)) fail(409, tr("支払額と返金条件を読み直し、同意してからPayPalへ進んでください。"));
              const storefront = hosted ? `https://${host}/` : `${origin()}/s/${shop.slug}`;
              const back = new URL(storefront);
              back.searchParams.set("pane", "mine"); back.searchParams.set("transfer", t.id);
              back.searchParams.set("paypal", "return");
              const returnUrl = back.href;
              back.searchParams.set("paypal", "cancel");
              await transfers.begin(t, { customer: u.email, name: input.name, requestKey: `${u.email}:${input.requestId}` }, returnUrl, back.href, config.name);
              return ({ ok: false, checkout: transferCheckoutView(t) });
            }
            if (t.buyer?.customer !== u.email) fail(404, tr("お支払いの記録がありません"));
            if (verb === "abandon") {
              if (["creating", "awaiting_approval"].includes(t.buyer!.phase)) { t.buyer!.phase = "expired"; await store.put("transfer", t.id, t); }
            } else if (verb === "resume") await transfers.createOrder(t);
            else await transfers.capture(t);
            deliverMail = true;
            const booking = t.phase === "sold" ? (await store.get<Checkout>("checkout", t.bookingId))?.booking : undefined;
            const own = booking?.customer === u.email ? booking : undefined;
            return ({ ok: !!own, booking: own && customerBooking(own), checkout: transferCheckoutView(t) });
          }
          if (action === "bookings" && method === "GET") {
            const u = customer();
            return ((await store.bookings(shop.id)).filter(
                (b) => b.customer === u.email,
              ).map(customerBooking));
          }
          if (action === "bookings" && method === "POST") {
            if (config.industry === "restaurant") {
              if (config.reservationsEnabled === false) fail(409, tr("このお店は席の予約を受け付けていません"));
              // A restaurant reservation takes seats, not staff time: no menu is required and nothing is paid online.
              const input = z.object({
                name: z.string().trim().min(1).max(100),
                message: z.string().max(2000).default(""),
                date: z.iso.date(),
                time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
                partySize: z.number().int().min(1).max(200),
                courseId: z.string().regex(/^[a-z0-9_-]+$/).optional(),
                dietaryNote: z.string().trim().max(300).default(""),
                // A guest has no account: the shop reaches them by phone only, so no mail goes to an address nobody verified.
                phone: z.string().trim().regex(/^[0-9+() -]{6,24}$/, { error: () => tr("電話番号を確認してください") }).refine(value => value.replace(/\D/g, "").length >= 6, { error: () => tr("電話番号を確認してください") }),
                requestId: z.uuid().optional(),
                expectedTotal: z.number().min(0).optional(),
              }).strict().parse(await body(req));
              // Keep the demo's per-phone limit without putting contact details in its seat records.
              const customerKey = fictionalDemo ? "sample:" + digest(shop.id + ":" + phoneKey(input.phone)) : phoneKey(input.phone);
              if (fictionalDemo) {
                input.name = tr("デモのお客様");
                input.phone = "00000000000";
                input.message = "";
                input.dietaryNote = "";
              }
              const requestKey = input.requestId ? `${shop.id}:${customerKey}:${input.requestId}` : undefined;
              const all = await store.bookings(shop.id);
              const previous = requestKey ? all.find(b => b.requestKey === requestKey) : undefined;
              const timeZone = regionOf(config).timeZone;
              const start = zonedDate(input.date, input.time, timeZone).toISOString();
              if (previous) {
                if (previous.start !== start || previous.partySize !== input.partySize || (previous.courseId || "") !== (input.courseId || "") || previous.name !== input.name || previous.message !== input.message || (previous.dietaryNote || "") !== input.dietaryNote || (input.expectedTotal !== undefined && previous.price !== input.expectedTotal)) fail(409, tr("予約内容が変更されています。空き枠から選び直してください。"));
                return ({ ok: true, booking: customerBooking(previous) });
              }
              // Nobody signs in to reserve, so a script could fill a day: cap what one address and one phone number can hold.
              const guestLimit = failedAttempt(`guest-booking:${shop.id}:${clientAddress(req)}`, guestBookingsPerHour, 3600000);
              if (all.filter(b => b.customer === customerKey && b.status === "active" && Date.parse(b.end) > Date.now()).length >= guestBookingsPerPhone) fail(409, tr("この電話番号でのご予約が上限に達しています。変更や追加はお店へ直接ご連絡ください。"));
              const seat = canSeat(config, all, input.date, start, input.partySize, input.courseId);
              if (!seat.ok) fail(409, seat.reason);
              const course = input.courseId ? reservableCourse(config, input.courseId) : undefined;
              const currency = currencyOf(regionOf(config));
              const price = course ? fromMinor(toMinor(course.price, currency) * input.partySize, currency) : 0;
              if (input.expectedTotal !== undefined && input.expectedTotal !== price) fail(409, tr("料金が変わりました。内容を確認し直してください。"));
              const b: Booking = {
                id: requestKey ? digest(requestKey) : randomUUID(),
                requestKey,
                shopId: shop.id,
                customer: customerKey,
                name: input.name,
                message: input.message,
                menuId: course?.id || seatOnlyMenuId,
                price,
                staffId: ownerStaffId,
                start,
                end: seat.end,
                partySize: input.partySize,
                ...(course ? { courseId: course.id } : {}),
                durationMinutes: seat.durationMinutes,
                ...(input.dietaryNote ? { dietaryNote: input.dietaryNote } : {}),
                contact: { phone: input.phone },
                status: "active",
                createdAt: new Date().toISOString(),
                locale: getLocale(),
              };
              await store.transaction(async () => {
                await store.saveBooking(b);
                if (requestKey) await store.put("request", requestKey, { bookingId: b.id, shopId: shop.id });
                // This notice is for the shop alone: the guest hears by phone, or not at all when the shop makes no confirmation call.
                await notify(
                  shop, config, config.notificationEmail,
                  tr("{0} ご予約が入りました", config.name),
                  tr("{0} 様\n{1}\n{2}{3}", b.name, tr("{0}（{1}名）", bookingMenuName(config, b), b.partySize), new Date(b.start).toLocaleString(intlLocale(), { timeZone, timeZoneName: "short" }), [b.dietaryNote ? tr("\n食事の注記: {0}", b.dietaryNote) : "", b.message ? tr("\nメッセージ: {0}", b.message) : "", tr("\n電話番号: {0}", input.phone), "\n\n", config.seating?.confirmationCall === false ? tr("確認の電話は不要です。ご予約時刻から{0}分を過ぎてもご来店がない場合は、他のお客様をご案内できます。", lateReleaseMinutes) : tr("この電話番号へ折り返し、ご予約の確認をお願いします。")].join("")),
                  [shop.owner],
                  undefined,
                  { mailKind: "booking", bookingId: b.id, bookingStart: b.start },
                );
              });
              guestLimit();
              deliverMail = true;
              logs.activity(shop.id, customerKey, "booking_completed", b.id);
              return ({ ok: true, booking: customerBooking(b) });
            }
            const u = customer();
            if (!await ownProfile()) fail(428, tr("先に会員情報を登録してください"));
            const input = z
              .object({
                name: z.string().min(1).max(100),
                message: z.string().max(2000).default(""),
                menuId: z.string(),
                optionIds: z.array(z.string().regex(/^[a-z0-9_-]+$/)).max(10).refine(ids => new Set(ids).size === ids.length).default([]),
                staffId: z.string().optional(),
                start: z.iso.datetime(),
                requestId: z.uuid().optional(),
                paymentConsent: z.object({ amount: z.number().min(0), policy: refundTiersSchema }).optional(),
                expectedPrice: z.number().min(0).optional(),
                expectedDuration: z.number().int().min(15).optional(),
                couponId: z.string().regex(/^[a-f0-9]{64}$/).optional(),
              })
              .parse(await body(req));
            const requestKey = input.requestId
              ? `${shop.id}:${u.email}:${input.requestId}`
              : undefined;
            const previous = requestKey
              ? (await store.bookings(shop.id)).find(
                  (b) => b.requestKey === requestKey,
                )
              : undefined;
            const pending = requestKey ? await store.get<Checkout>("checkout", digest(requestKey)) : undefined;
            if (pending) {
              if ((pending.booking.coupon?.grantId || "") !== (input.couponId || "")) fail(409, tr("クーポンの選択が変更されています。予約をやり直してください。"));
              if (pending.customer !== u.email || pending.shopId !== shop.id || pending.booking.name !== input.name || pending.booking.message !== input.message || pending.booking.start !== input.start || pending.booking.menuId !== input.menuId || JSON.stringify([...(pending.booking.optionIds || [])].sort()) !== JSON.stringify([...input.optionIds].sort()) || (input.staffId && pending.booking.staffId !== input.staffId)) fail(409, tr("予約内容が変更されています。空き枠から選び直してください。"));
              await payments.create(pending);
              return ({ ok: pending.phase === "confirmed", booking: pending.phase === "confirmed" ? customerBooking(pending.booking) : undefined, checkout: checkoutView(pending) });
            }
            if (previous) {
              if ((previous.coupon?.grantId || "") !== (input.couponId || "")) fail(409, tr("クーポンの選択が変更されています。予約をやり直してください。"));
              if (JSON.stringify([...(previous.optionIds || [])].sort()) !== JSON.stringify([...input.optionIds].sort())) fail(409, tr("予約内容が変更されています。空き枠から選び直してください。"));
              return ({ ok: true, booking: customerBooking(previous) });
            }
            const selection = menuSelection(config, input.menuId, input.optionIds);
            if (!selection) fail(400, tr("メニューと追加メニューの組み合わせを確認してください"));
            const discounted = await applyCoupon(store, shop, u.email, selection.price, input.couponId);
            const menuPrice = discounted.price;
            if (input.expectedPrice !== undefined && input.expectedPrice !== menuPrice || input.expectedDuration !== undefined && input.expectedDuration !== selection.duration) fail(409, tr("料金や所要時間が変わりました。メニューと空き時間を確認し直してください。"));
            if (config.rules.payment?.enabled && menuPrice && (!input.requestId || !input.paymentConsent || input.paymentConsent.amount !== menuPrice || JSON.stringify(input.paymentConsent.policy) !== JSON.stringify(config.rules.payment.refundTiers))) fail(409, tr("料金と返金条件を読み直し、同意してからPayPalへ進んでください。"));
            const date = dateIn(input.start, regionOf(config).timeZone);
            const slot = (await availableSlots(store, shop, config, date, input.menuId, input.staffId, calendar, undefined, input.optionIds)).find((s) => s.start === input.start);
            if (!slot)
              fail(409, tr("この時間は予約できません。空き状況を更新してください"));
            const b: Booking = {
              id: requestKey ? digest(requestKey) : randomUUID(),
              requestKey,
              shopId: shop.id,
              customer: u.email,
              name: input.name,
              message: input.message,
              menuId: input.menuId,
              price: menuPrice,
              ...(discounted.coupon ? { coupon: discounted.coupon } : {}),
              ...(selection.optionIds.length ? { optionIds: selection.optionIds, items: selection.items } : {}),
              ...slot,
              status: "active",
              createdAt: new Date().toISOString(),
              locale: getLocale(),
            };
            if (config.rules.payment?.enabled && b.price > 0) {
              // Return only to this storefront's verified host or the configured app origin.
              const storefront = hosted ? `https://${host}/` : `${origin()}/s/${shop.slug}`;
              const back = new URL(storefront);
              back.searchParams.set("pane", "mine"); back.searchParams.set("checkout", b.id);
              back.searchParams.set("paypal", "return");
              const returnUrl = back.href;
              back.searchParams.set("paypal", "cancel");
              const checkout = await payments.begin(b, config.rules.payment.refundTiers, returnUrl, back.href, currencyOf(regionOf(config)), config.name);
              logs.activity(shop.id, u.email, "booking_started", b.id);
              return ({ ok: false, checkout: checkoutView(checkout) });
            }
            await store.transaction(async () => {
              await store.saveBooking(b);
              await syncCouponUse(store, b);
              if (requestKey)
                await store.put("request", requestKey, {
                  bookingId: b.id,
                  shopId: shop.id,
                });
              await notify(
                shop,
                config,
                u.email,
                tr("{0} ご予約を承りました", config.name),
                tr("{0} 様\n{1}\n{2}{3}", b.name, bookingMenuName(config, b), new Date(b.start).toLocaleString(intlLocale(), { timeZone: regionOf(config).timeZone, timeZoneName: "short" }), b.message ? tr("\nメッセージ: {0}", b.message) : ""),
                [shop.owner, config.notificationEmail],
                undefined,
                { mailKind: "booking_confirmation", bookingId: b.id, bookingStart: b.start },
              );
            });
            deliverMail = true;
            logs.activity(shop.id, u.email, "booking_completed", b.id);
            return ({ ok: true, booking: customerBooking(b) });
          }
          const cancel = action.match(/^bookings\/([^/]+)\/cancel$/);
          if (cancel && method === "POST") {
            const u = customer();
            const b =
              (await store.bookings(shop.id)).find(
                (b) => b.id === cancel[1] && b.customer === u.email,
              ) || fail(404, tr("予約がありません"));
            if (b.payment) fail(409, tr("支払いの記録を確認してください"));
            if (b.status !== "active") fail(409, tr("この予約は処理済みです"));
            if (
              Date.parse(b.start) - Date.now() <
              config.rules.cancelHours * 3600000
            )
              fail(
                409,
                tr("キャンセル期限を過ぎています。お店にお問い合わせください"),
              );
            b.status = "cancelled";
            b.updatedBy = u.email;
            b.updatedAt = new Date().toISOString();
            await store.transaction(async () => {
              await store.saveBooking(b);
              await syncCouponUse(store, b);
              await notify(
                shop,
                config,
                u.email,
                tr("予約をキャンセルしました"),
                tr("{0} 様\n予約: {1}\nメニュー: {2}", b.name, new Date(b.start).toLocaleString(intlLocale(), { timeZone: regionOf(config).timeZone, timeZoneName: "short" }), bookingMenuName(config, b)),
                undefined,
                undefined,
                { mailKind: "cancellation", bookingId: b.id, bookingStart: b.start },
              );
            });
            deliverMail = true;
            logs.activity(shop.id, u.email, "booking_cancelled", b.id);
            return ({ ok: true });
          }
          fail(404, tr("見つかりません"));
        };
        // Initial page data and coupon lists are read-only; Storage exports must not delay booking.
        const result = initialPageRead
          ? await handlePublicRequest()
          : await store.locked(bookingAction ? bookingLockKey(shopRef.id) : shopRef.id, handlePublicRequest);
        if (deliverMail) {
          await flushMail(shopRef);
          void syncPaymentHistory(shopRef.id).catch(reportError);
        }
        return json(res, result);
      }
      if (path === "/robots.txt" && (method === "GET" || method === "HEAD")) {
        const indexable = (shop: Shop) => shop.published && shop.publication !== "provisional" && !shop.judge;
        const shops = publicHost ? [hosted!] : allShops;
        const sitemaps = shops.filter(shop => indexable(shop) && canonicalBase(shop, origin()) === (publicHost ? `https://${host}` : `${origin()}/s/${shop.slug}`)).map(shop => `${canonicalBase(shop, origin())}/sitemap.xml`);
        res.setHeader("Content-Type", "text/plain; charset=utf-8");
        res.setHeader("Cache-Control", "no-cache");
        res.end(method === "HEAD" ? undefined : `User-agent: *\nDisallow: /api/\nDisallow: /auth/\nDisallow: /admin\nDisallow: /judge\nDisallow: /publication-preview\nDisallow: /settings\n${sitemaps.map(url => `Sitemap: ${url}\n`).join("")}`);
        return;
      }
      const sitemap = publicHost && path === "/sitemap.xml" ? hosted : allShops.find(shop => path === `/s/${shop.slug}/sitemap.xml`);
      if ((method === "GET" || method === "HEAD") && sitemap) {
        if (!sitemap.published || sitemap.publication === "provisional" || sitemap.judge || canonicalBase(sitemap, origin()) !== (publicHost ? `https://${host}` : `${origin()}/s/${sitemap.slug}`)) fail(404, tr("ページがありません"));
        // Reads never wait for a publication in progress; only a shop without any release is converted first.
        let shop = await store.shop(sitemap.id) || fail(404, tr("お店がありません"));
        if (!shop.published || shop.publication === "provisional" || shop.judge) fail(404, tr("ページがありません"));
        if (!shop.storefrontRelease) shop = await firstStorefront(shop.id);
        const xml = await pageFiles.read(storefrontObject(shop.id, shop.storefrontRelease!, storefrontFile("sitemap.xml", publicHost, getLocale())));
        if (xml === undefined) fail(503, tr("公開ページを読み込めません。しばらくしてからお試しください。"));
        res.setHeader("Content-Type", "application/xml; charset=utf-8");
        res.setHeader("Cache-Control", "no-cache");
        res.end(method === "HEAD" ? undefined : xml);
        return;
      }
      const assetRoute = publicHost ? path.match(/^\/_assets\/([^/]+)$/) : path.match(/^\/s\/([^/]+)\/_assets\/([^/]+)$/);
      if (assetRoute && (method === "GET" || method === "HEAD")) {
        const name = assetRoute[publicHost ? 1 : 2];
        const ref = publicHost ? hosted : allShops.find(item => item.slug === assetRoute[1] && item.published);
        const shop = ref && await store.shop(ref.id);
        if (!shop?.published || !storefrontAssetName.test(name)) fail(404, tr("見つかりません"));
        if (shop.publication === "provisional" && !user) fail(404, tr("見つかりません"));
        assertStorefrontAccess(shop);
        // Pages of the retained releases may still be open in a browser, so their assets stay available.
        if (![shop.storefrontRelease, ...shop.storefrontPrevious || []].some(release => release?.assets?.includes(name))) fail(404, tr("見つかりません"));
        const body = await pageFiles.read(storefrontAssetObject(shop.id, name)) || fail(404, tr("見つかりません"));
        res.setHeader("Content-Type", storefrontAssetType(name));
        // Names are content hashes; restricted shops (provisional, judge) are never stored in shared caches.
        res.setHeader("Cache-Control", res.hasHeader("X-Robots-Tag") ? "private, max-age=3600" : "public, max-age=31536000, immutable");
        res.end(method === "HEAD" ? undefined : body);
        return;
      }
      if (path.startsWith("/api/") || path.startsWith("/auth/"))
        fail(404, tr("見つかりません"));
      if (
        publicHost &&
        (path.startsWith("/admin") ||
          path.startsWith("/publication-preview") ||
          path.startsWith("/s/"))
      )
        fail(404, tr("見つかりません"));
      if (method !== "GET" && method !== "HEAD")
        fail(405, tr("利用できない操作です"));
      const publicationPreviewPage = path.match(/^\/publication-preview\/([^/]+)$/);
      if (publicationPreviewPage) {
        const shop = await store.shop(publicationPreviewPage[1]) || fail(404, tr("お店がありません"));
        assertOwner(user, shop);
        res.setHeader("X-Robots-Tag", "noindex, nofollow");
        res.setHeader("Vary", "Cookie, X-Gemihub-Language, Accept-Language");
      }
      const root = resolve("dist");
      const file = resolve(root, `.${path}`);
      if (!file.startsWith(`${root}${sep}`)) {
        if (path !== "/") fail(404, tr("見つかりません"));
      }
      const manualAsset = /^\/manual\/(?:en\/)?[a-z0-9-]+\.jpg$/.test(path);
      const asset =
        path.startsWith("/assets/") || path === "/live-audio.js" || path === "/storefront-login.js" || manualAsset;
      if (
        !asset &&
        path !== "/" &&
        (publicHost
          ? !/^\/(blogs|announcements|pages|reserve)(?:\/[a-z0-9-]+)?$/.test(path)
          : path !== "/manual" && path !== "/settings/migration" && path !== "/admin" && !judgeRoute && !/^\/publication-preview\/[^/]+$/.test(path) &&
            !/^\/(s)\/[^/]+(?:\/(blogs|announcements|pages|reserve)(?:\/[a-z0-9-]+)?)?\/?$/.test(
              path,
            ))
      )
        fail(404, tr("見つかりません"));
      const appShell = async () => {
        let shell: Buffer;
        try { shell = await readFile(resolve(root, "index.html")); }
        catch { return fail(404, tr("画面を表示するには npm run build を実行してください")); }
        return Buffer.from(localizeShell(shell.toString("utf8")));
      };
      let data = Buffer.alloc(0);
      if (asset) {
        try { data = await readFile(file); }
        catch { fail(404, tr("見つかりません")); }
      }
      if (!asset) {
        const local = path.match(
          /^\/s\/([^/]+)(?:\/(blogs|announcements|pages|reserve)(?:\/([a-z0-9-]+))?)?\/?$/,
        );
        const custom = publicHost
          ? path.match(/^\/(blogs|announcements|pages|reserve)(?:\/([a-z0-9-]+))?\/?$/)
          : null;
        const shopRef =
          hosted || allShops.find((s) => s.slug === local?.[1] && s.published);
        const category = local?.[2] || custom?.[1];
        const key = local?.[3] || custom?.[2];
        if (shopRef?.published) {
          let shop = await store.shop(shopRef.id);
          if (!shop?.published) fail(404, tr("公開されたお店がありません"));
          if (shop.publication === "provisional" && !user) {
            res.setHeader("Cache-Control", "no-store");
            res.setHeader("Vary", "Cookie, X-Gemihub-Language, Accept-Language");
            res.setHeader("X-Robots-Tag", "noindex, nofollow");
            return redirect(res, `${origin()}/auth/google?shop=${encodeURIComponent(shop.slug)}${publicHost ? `&host=${encodeURIComponent(host)}` : ""}`);
          }
          assertStorefrontAccess(shop);
          if (category === "reserve" && (!restaurantReservations(shop.published) || key)) fail(404, tr("ページがありません"));
          if (shop.published.industry === "restaurant" && ["mine", "contact"].includes(url.searchParams.get("pane") || "")) return redirect(res, languageUrl(publicHost ? "/" : `/s/${encodeURIComponent(shop.slug)}/`));
          const agentParent = supportsShopAgent(shop.published) ? parentSite() : undefined;
          if (agentParent) {
            // Navigation stays inside the registered parent's frame, including public
            // customer screens. API and management responses keep their default policy.
            res.removeHeader("X-Frame-Options");
            res.setHeader("Content-Security-Policy", String(res.getHeader("Content-Security-Policy")).replace(/frame-ancestors [^;]+/, `frame-ancestors ${agentParent.origin}`));
          }
          const pane = url.searchParams.get("pane") || "";
          const paymentReturn = (url.searchParams.has("checkout") || url.searchParams.has("transfer")) && ["return", "cancel"].includes(url.searchParams.get("paypal") || "");
          if (!category && !storefrontScreenAvailable(shop.published, pane) && !paymentReturn && !(pane === "mine" && await store.hasPreviousBookings(shop))) {
            return redirect(res, languageUrl(publicHost ? "/" : `/s/${encodeURIComponent(shop.slug)}/`));
          }
          if (!category && shop.published.industry === "restaurant" && url.searchParams.get("pane") === "reserve" && !url.searchParams.has("checkout")) {
            // Existing published navigation still points at the former booking pane.
            return redirect(res, languageUrl(`${publicHost ? "" : `/s/${encodeURIComponent(shop.slug)}`}/reserve`));
          }
          const operation = !category && (["reserve", "mine", "contact"].includes(url.searchParams.get("pane") || "") || url.searchParams.has("checkout"));
          if (operation) {
            // An empty app shell is used only for interactive customer operations.
            // Public HTML is never mounted or replaced by React.
            res.setHeader("X-Robots-Tag", "noindex, nofollow");
            data = await appShell();
          } else {
            // One-time conversion for shops published before static releases were introduced.
            // Subsequent reads use only the selected bucket objects, never a request-time render.
            if (!shop.storefrontRelease) shop = await firstStorefront(shop.id);
            const route = category ? `${category}${key && key !== "index" ? `/${key}` : ""}` : "";
            const page = storefrontFile(route, publicHost, getLocale());
            if (category === "reserve" && !shop.storefrontRelease!.paths.includes(page)) shop = await firstStorefront(shop.id, page);
            const release = shop.storefrontRelease!;
            if (!release.paths.includes(page)) fail(404, tr("ページがありません"));
            const html = await pageFiles.read(storefrontObject(shop.id, release, page));
            if (html === undefined) fail(503, tr("公開ページを読み込めません。しばらくしてからお試しください。"));
            const signedIn = (user?.role === "owner" && user.email === shop.owner) || (user?.role === "customer" && user.shopId === shop.id);
            // The shared release contains the anonymous sign-in link. Omit only that
            // fixed section for this shop's owner/customer, including older releases.
            data = signedIn ? Buffer.from(html.toString().replace(/<section class="public-auth"><a class="button primary" href="[^"]*#email-login">[^<]*<\/a><\/section>/, "")) : Buffer.from(html);
            let assistantVersion = "";
            // Saved restaurant reservation pages contain their own assistant launcher.
            // Suppress it and its invitation when the agent bundle is unavailable.
            if (category === "reserve" && shop.publication === "provisional") {
              const launcher = /<p>[^<]*<\/p>(?=<button id="assistant-toggle")|<button id="assistant-toggle"[^>]*>[^<]*<\/button>/g;
              data = Buffer.from(data.toString().replace(launcher, ""));
            }
            // The agent bundle is served only for public shops.
            if (shop.published && supportsShopAgent(shop.published) && shop.publication !== "provisional") {
              const assistant = storefrontAssistant({ slug: shop.slug, config: translationFor(shop.id)?.config || shop.published }, publicHost ? { origin: `https://${host}`, base: "" } : appSite(origin(), shop.slug), category === "reserve");
              data = Buffer.from(data.toString().replace(/<html\b/, () => `<html${assistant.attributes}`).replace("</head>", () => `${assistant.head}</head>`).replace("</body>", () => `${assistant.body}</body>`));
              if (assistant.frameable) res.removeHeader("X-Frame-Options");
              res.setHeader("Content-Security-Policy", assistant.csp);
              assistantVersion = digest(assistant.attributes + assistant.head + assistant.body);
            }
            const etag = `"${digest(`${release.id}:${page}${signedIn ? ":signed-in" : ""}${assistantVersion ? `:${assistantVersion}` : ""}`)}"`;
            res.setHeader("ETag", etag);
            if (!res.hasHeader("X-Robots-Tag") && req.headers["if-none-match"] === etag) { res.writeHead(304); res.end(); }
          }
          if (res.writableEnded) return;
        } else if (category || local) fail(404, tr("公開されたお店がありません"));
        else data = await appShell();
      }
      res.setHeader(
        "Content-Type",
        asset
          ? {
              ".js": "application/javascript",
              ".css": "text/css",
              ".svg": "image/svg+xml",
              ".png": "image/png",
              ".jpg": "image/jpeg",
            }[extname(file)] || "application/octet-stream"
          : "text/html; charset=utf-8",
      );
      res.setHeader(
        "Cache-Control",
        manualAsset || path === "/storefront-login.js"
          ? "no-cache"
          : asset
            ? "public, max-age=31536000, immutable"
            : res.hasHeader("X-Robots-Tag") ? "private, no-store" : "no-cache",
      );
      res.end(method === "HEAD" ? undefined : data);
    } catch (error) {
      logs.error(error, `${req.method || "OTHER"} ${route}`);
      const err = error as Error & {
        status?: number;
      };
      if (error instanceof z.ZodError)
        return json(
          res,
          {
            error: error.issues
              .map((i) => `${i.path.join(".")}: ${tr(i.message)}`)
              .join(" / "),
          },
          400,
        );
      const status = err.status || 500;
      if (status === 500) console.error(err);
      json(
        res,
        {
          error:
            status === 500
              ? tr("処理を完了できませんでした。設定と連携状態をご確認ください。")
              : err.message,
        },
        status,
      );
    }
  })));
  const phoneUpgrade = createPhoneUpgrade(async url => {
    const context = phoneStreamContext(url), secret = twilioCredentials().token;
    if (!context || !secret.trim()) return undefined;
    const { shopId, callSid } = context;
    const pinAccess = context.token.startsWith("judge-pin-");
    const judgeCall = context.token.startsWith("judge-");
    const caller = judgeCall ? judgeCallerNumber(context.caller) : callerNumber(context.caller);
    if (!shopId || !callSid || !caller) return undefined;
    if (!secretMatches(context.token, phoneStreamToken(shopId, callSid, caller, secret, pinAccess ? "pin" : judgeCall, context.locale))) return undefined;
    const shop = await store.shop(shopId);
    if (!shop?.published || (shop.judge && !judgeActive())) return undefined;
    if (shop.judge && !pinAccess || judgeCall && !shop.judge) return undefined;
    const settings = judgeCall ? judgePhoneSettings("en") || judgePhoneSettings("ja") : phoneSettingsOf(shop);
    if (!settings?.enabled) return undefined;
    if (!withinPhoneHours(settings, new Date(), regionOf(shop.published).timeZone)) return undefined;
    const records = await store.records<CustomerRecord>("customer", shop);
    const matches = records.filter(record => samePhoneNumber(record.phone, caller));
    const accounts = matches.filter(record => !record.email.startsWith("tel:"));
    // A number shared by several accounts, such as a family's, cannot say which one is calling.
    const account = accounts.length === 1 ? accounts[0] : undefined;
    const record = account || matches.find(record => record.email.startsWith("tel:"));
    return {
      shopId: shop.id, callSid, caller, config: shop.published, settings, locale: context.locale || await phoneLocale(shop), callerName: record?.name,
      host: phoneHostFor(shop, shop.published, settings, caller, callSid, account && normalizeEmail(account.email)),
    };
  }, phoneConnector);
  const publicLiveUpgrade = createPublicLiveUpgrade({ authorize: managedAi.authorizeLive, allowedOrigins: async req => {
    const host = (req.headers.host || "").split(":")[0].toLowerCase();
    if (host === new URL(origin()).hostname) return [origin(), ...(process.env.AGENT_PARENT_URL ? [new URL(process.env.AGENT_PARENT_URL).origin] : [])];
    if (town && host === town.host) return [town.origin];
    const shops = await store.list<Shop>("shop");
    const hosted = shops.some(shop => shop.published && !isArchivedShop(shop) && (!shop.judge || judgeActive()) &&
      ((shop.domainVerified && shop.domain === host) || (process.env.SITE_DOMAIN && host === `${shop.slug}.${process.env.SITE_DOMAIN}`)));
    return hosted ? [`https://${host}`] : [];
  } });
  attachAssistantLive(server, async (req, shopId) => {
    const s = await session(store, req);
    const user = s?.user && isJudgeEmail(s.user.email) && !judgeActive() ? undefined : s?.user;
    const shop = await store.shop(shopId);
    if (!user || !shop?.published || (shop.judge && !judgeActive()) || !(await operator(user, shop))) return undefined;
    if (user.judge) await chargeJudge(user.email);
    return { data: await shopData(shop) };
  }, liveConnector, (req, socket, head) => publicLiveUpgrade(req, socket, head) || phoneUpgrade(req, socket, head));
  let stopped = false;
  const timer = setInterval(() => {
    if (fictionalDemo) return;
    void (async () => {
      await store.cleanup();
      if (stopped) return;
      const shops = await store.list<Shop>("shop");
      if (stopped) return;
      if (parentListingEnabled()) for (const shop of shops.filter(parentListingPending)) scheduleParentListing(shop.id);
      for (const shop of shops.filter(
        (s) => s.published && !isArchivedShop(s),
      )) {
        const job = (operation: string, work: () => Promise<unknown>) => logs.run(shop.id, () => void work().catch(error => { logs.error(error); console.error(error); }), operation);
        job("reconcile_payments", () => reconcilePayments(shop.id).then(() => stopped ? undefined : flushMail(shop)));
        job("sync_files", () => syncFiles(shop.id));
        job("deliver_mail", () => flushMail(shop, true));
        job("integration_sweep", async () => {
          const ready = { drive: !!connection(shop), mail: await mailReady(shop) };
          // Mail jobs are sent and deleted under the mail lock, storage jobs under the shop lock (syncFiles).
          await integration.sweepShop(shop, { ready, lock: (type, fn) => store.locked(type === "mail" ? mailLockKey(shop.id) : shop.id, fn) });
        });
        job("paypal_check", () => paypal.check(shop, { notify: true }));
        job("issue_coupons", () => hasActiveCoupons(store, shop).then(active => active ? store.locked(bookingLockKey(shop.id), async () => {
          const fresh = await store.shop(shop.id);
          if (fresh) await issueCoupons(store, fresh);
        }) : undefined));
      }
      await integration.endArchived(shops);
      await integration.processOutbox();
    })().catch(reportError);
  }, 60000);
  timer.unref();
  server.on("close", () => { stopped = true; clearInterval(timer); void logs.drain(); });
  return server;
}
