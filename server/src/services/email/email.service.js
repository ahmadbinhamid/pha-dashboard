const { enqueueEmailJob } = require("../../queues/email.queue");
const config = require("../../config");
const { formatValue, formatPeriod, formatChange, headlineFigures, isNumeric } = require("../../utils/reportFormat");

const defaultFrom = () =>
  `"${config.emailBrand.fromName}" <${config.emailBrand.fromEmail}>`;

// Name only; the address depends on which SMTP account mailer.js picks.
const tenantFromName = (companyProfile) => companyProfile?.company_name || null;

// Replies reach the store's own inbox even when sent via the platform mailbox.
const tenantSender = (companyProfile, tenantId) => ({
  fromName: tenantFromName(companyProfile),
  replyTo: companyProfile?.email || undefined,
  tenantId,
});

// The app's --accent (hsl 24 95% 53%); email clients can't read CSS vars.
const EMAIL_PRIMARY_COLOR = "#f97316";

// Platform-branded mail (team invites): header and support are the app's own.
const platformBrandVars = () => ({
  app_name: config.emailBrand.appName,
  support_email: config.emailBrand.supportEmail,
  primary_color: EMAIL_PRIMARY_COLOR,
});

const tenantBrandVars = (companyProfile) => ({
  app_name: companyProfile?.company_name || config.emailBrand.appName,
  support_email: companyProfile?.email || config.emailBrand.supportEmail,
  primary_color: EMAIL_PRIMARY_COLOR,
});

async function sendOTP({ to, name, otp }) {
  return enqueueEmailJob({
    from: defaultFrom(),
    to,
    subject: `Login Verification Code - ${config.emailBrand.appName}`,
    template: "otpVerification",
    variables: {
      name,
      otp,
    },
  });
}

async function accountVerified({ to, name, verifiedDate }) {
  return enqueueEmailJob({
    from: defaultFrom(),
    to,
    subject: `Account Verified - ${config.emailBrand.appName}`,
    template: "accountVerified", // must match the .hbs filename exactly
    variables: {
      name,
      verified_date: verifiedDate,
      login_url: `${config.emailBrand.clientUrl}/login`,
    },
  });
}

async function sendPasswordReset({ to, name, resetUrl, expiryMinutes }) {
  return enqueueEmailJob({
    from: defaultFrom(),
    to,
    subject: `Password Reset Request - ${config.emailBrand.appName}`,
    template: "passwordReset",
    variables: {
      name,
      reset_url: resetUrl,
      expiry_minutes: expiryMinutes,
    },
  });
}

/** `to` is the tenant's own inbox, never a platform-wide address. */
async function sendInquiryNotification({ to, customerName, customerEmail, customerPhone, subject, message }) {
  return enqueueEmailJob({
    from: defaultFrom(),
    to,
    subject: `[Inquiry] ${subject} — ${customerName}`,
    template: "inquiryNotification",
    variables: {
      customer_name: customerName,
      customer_email: customerEmail,
      customer_phone: customerPhone || null,
      subject,
      message,
      app_name: config.emailBrand.appName,
    },
  });
}

/** `to` is the tenant's own inbox, never a platform-wide address. */
async function sendNewsletterSignupNotification({ to, subscriberEmail }) {
  return enqueueEmailJob({
    from: defaultFrom(),
    to,
    subject: `[Newsletter] New subscriber — ${subscriberEmail}`,
    template: "newsletterNotification",
    variables: {
      subscriber_email: subscriberEmail,
    },
  });
}

/** Goes to the platform inbox; a demo request has no tenant to resolve. */
async function sendDemoRequestNotification({ fullName, businessName, phone, workEmail, message }) {
  return enqueueEmailJob({
    from: defaultFrom(),
    to: config.smtp.alertsTo,
    subject: `[Demo Request] ${businessName} — ${fullName}`,
    template: "demoRequest",
    variables: {
      full_name: fullName,
      business_name: businessName,
      phone: phone || null,
      work_email: workEmail,
      message: message || null,
    },
  });
}

/** Invoice PDF travels as base64 since Bull payloads are JSON. */
async function sendOrderShipped({ to, name, orderNumber, trackingNumber, carrierName, pdfBase64, pdfFilename, companyProfile, tenantId }) {
  return enqueueEmailJob({
    ...tenantSender(companyProfile, tenantId),
    to,
    subject: `Your order ${orderNumber} has shipped`,
    template: "orderShipped",
    variables: {
      name,
      order_number: orderNumber,
      tracking_number: trackingNumber,
      carrier_name: carrierName,
      ...tenantBrandVars(companyProfile),
    },
    attachments: [
      {
        filename: pdfFilename,
        content: pdfBase64,
        encoding: "base64",
      },
    ],
  });
}

/** Local delivery handed over; invoice attached as with shipped orders. */
async function sendOrderDelivered({ to, name, orderNumber, pdfBase64, pdfFilename, companyProfile, tenantId }) {
  return enqueueEmailJob({
    ...tenantSender(companyProfile, tenantId),
    to,
    subject: `Your order ${orderNumber} has been delivered`,
    template: "orderDelivered",
    variables: {
      name,
      order_number: orderNumber,
      ...tenantBrandVars(companyProfile),
    },
    attachments: [
      {
        filename: pdfFilename,
        content: pdfBase64,
        encoding: "base64",
      },
    ],
  });
}

/** Invoice PDF travels as base64 since Bull payloads are JSON. */
async function sendOrderReadyForPickup({ to, name, orderNumber, pdfBase64, pdfFilename, pickupLocation = {}, companyProfile, tenantId }) {
  return enqueueEmailJob({
    ...tenantSender(companyProfile, tenantId),
    to,
    subject: `Your order ${orderNumber} is ready for pickup`,
    template: "orderReadyForPickup",
    variables: {
      name,
      order_number: orderNumber,
      pickup_location_name: pickupLocation.name || "",
      pickup_address: pickupLocation.address || "",
      pickup_country: pickupLocation.country || "",
      trading_hours: pickupLocation.trading_hours || [],
      ...tenantBrandVars(companyProfile),
    },
    attachments: [
      {
        filename: pdfFilename,
        content: pdfBase64,
        encoding: "base64",
      },
    ],
  });
}

/** No invoice here; it goes with sendOrderShipped. */
async function sendOrderConfirmation({ to, name, orderNumber, companyProfile, tenantId }) {
  return enqueueEmailJob({
    ...tenantSender(companyProfile, tenantId),
    to,
    subject: `Order ${orderNumber} confirmed`,
    template: "orderConfirmation",
    variables: {
      name,
      order_number: orderNumber,
      ...tenantBrandVars(companyProfile),
    },
  });
}

/** No invoice here; it goes with sendOrderReadyForPickup. */
async function sendOrderReceivedPickup({ to, name, orderNumber, companyProfile, tenantId }) {
  return enqueueEmailJob({
    ...tenantSender(companyProfile, tenantId),
    to,
    subject: `We have received your order ${orderNumber}`,
    template: "orderReceivedPickup",
    variables: {
      name,
      order_number: orderNumber,
      ...tenantBrandVars(companyProfile),
    },
  });
}

/** Manual-sale receipt: no shipped/pickup framing, just invoice and balance. */
async function sendManualOrderReceipt({ to, name, orderNumber, amountDue, pdfBase64, pdfFilename, companyProfile, tenantId }) {
  return enqueueEmailJob({
    ...tenantSender(companyProfile, tenantId),
    to,
    subject: `Your invoice for order ${orderNumber}`,
    template: "manualOrderReceipt",
    variables: {
      name,
      order_number: orderNumber,
      amount_due: amountDue || null,
      ...tenantBrandVars(companyProfile),
    },
    attachments: [
      {
        filename: pdfFilename,
        content: pdfBase64,
        encoding: "base64",
      },
    ],
  });
}

/** No invoice PDF; the customer sees it once they pay. */
async function sendPaymentLink({ to, name, orderNumber, amountDue, paymentUrl, companyProfile, tenantId }) {
  return enqueueEmailJob({
    ...tenantSender(companyProfile, tenantId),
    to,
    subject: `Payment details for order ${orderNumber}`,
    template: "paymentLink",
    variables: {
      name,
      order_number: orderNumber,
      amount_due: amountDue || null,
      payment_url: paymentUrl,
      ...tenantBrandVars(companyProfile),
    },
  });
}

/** A popup subscriber's own code, so it survives closing the popup. */
async function sendSignupOfferCode({ to, code, offerLabel, minimumOrder, expiresOn, shopUrl, companyProfile, tenantId }) {
  return enqueueEmailJob({
    ...tenantSender(companyProfile, tenantId),
    marketing: true,
    to,
    subject: `Your ${offerLabel} code: ${code}`,
    template: "signupOfferCode",
    variables: {
      email: to,
      code,
      offer_label: offerLabel,
      minimum_order: minimumOrder || null,
      expires_on: expiresOn || null,
      shop_url: shopUrl,
      ...tenantBrandVars(companyProfile),
    },
  });
}

/** Staff-sent, so transactional: no marketing consent applies. */
async function sendOneTimeDiscountCode({ to, code, discount, minimumSpend, shopUrl, companyProfile, tenantId }) {
  const brand = tenantBrandVars(companyProfile);
  return enqueueEmailJob({
    ...tenantSender(companyProfile, tenantId),
    to,
    subject: `Your Exclusive Discount Code – ${brand.app_name}`,
    template: "oneTimeDiscountCode",
    variables: {
      code,
      discount,
      minimum_spend: minimumSpend,
      shop_url: shopUrl || null,
      logo_url: /^https?:\/\//.test(companyProfile?.logo_url || "") ? companyProfile.logo_url : null,
      ...brand,
    },
  });
}

/** To the store: a customer rated something low, worth a follow-up. */
async function sendLowRatingAlert({ to, feedback, companyProfile }) {
  return enqueueEmailJob({
    from: defaultFrom(),
    to,
    subject: `[Feedback] ${feedback.rating}★ for ${feedback.product_name}`,
    template: "lowRatingAlert",
    variables: {
      rating: feedback.rating,
      product_name: feedback.product_name,
      customer_name: feedback.customer_name || "A customer",
      customer_email: feedback.customer_email,
      comment: feedback.comment || null,
      inbox_url: `${config.emailBrand.clientUrl.replace(/\/$/, "")}/campaigns?tab=feedback`,
      ...tenantBrandVars(companyProfile),
    },
  });
}

/** Images attach by disk path, relying on the shared uploads volume. */
async function sendProductInfo({ to, name, productTitle, productSku, attachments = [], companyProfile, tenantId }) {
  return enqueueEmailJob(
    {
      ...tenantSender(companyProfile, tenantId),
      to,
      subject: `Product Info — ${productTitle}`,
      template: "productInfo",
      variables: {
        name,
        product_title: productTitle,
        product_sku: productSku || null,
        has_images: attachments.length > 0,
        ...tenantBrandVars(companyProfile),
      },
      attachments,
    },
    // Large photos are slow; a timeout can't cancel SMTP, so retries duplicate.
    { timeout: 180000, attempts: 2 },
  );
}

/** Store's own inbox, always from the platform mailbox (never BYOK SMTP). */
async function sendNewOrderToMerchant({ to, order, companyProfile }) {
  return enqueueEmailJob({
    from: defaultFrom(),
    to,
    subject: `New order ${order.number} — ${order.total} from ${order.customer_name}`,
    template: "newOrderMerchant",
    variables: { ...order, ...tenantBrandVars(companyProfile), platform_name: config.emailBrand.appName },
  });
}

/** Always from the platform mailbox (never BYOK SMTP); items is never empty. */
async function sendLowStockDigest({ to, items, companyProfile, pdfBase64, pdfFilename }) {
  return enqueueEmailJob({
    from: defaultFrom(),
    to,
    subject: `Low Stock Alert — ${items.length} item${items.length === 1 ? "" : "s"} need attention`,
    template: "lowStockDigest",
    variables: {
      items: items.map((i) => ({
        title: i.variant_name ? `${i.title} — ${i.variant_name}` : i.title,
        sku: i.sku || "—",
        stock: i.stock,
      })),
      item_count: items.length,
      item_word: items.length === 1 ? "item" : "items",
      ...tenantBrandVars(companyProfile),
    },
    attachments: [
      {
        filename: pdfFilename,
        content: pdfBase64,
        encoding: "base64",
      },
    ],
  });
}

const CHANGE_COLOR = { up: "#16a34a", down: "#ef4444", none: "#6b7280" };

// Six columns at most: an email table can't scroll sideways.
const EMAIL_REPORT_COLUMNS = 6;

function emailReportTable({ title, columns, rows, total_rows }) {
  const shown = columns.slice(0, EMAIL_REPORT_COLUMNS).map((c) => ({ ...c, align: isNumeric(c.type) ? "right" : "left" }));
  return {
    title,
    columns: shown,
    rows: rows.map((row) => ({ cells: shown.map((c) => ({ align: c.align, text: formatValue(row[c.key], c.type) })) })),
    more: total_rows - rows.length,
  };
}

/** Always from the platform mailbox, like the low-stock digest. */
async function sendScheduledReport({ to, name, title, range, summary, reports, companyProfile, attachments }) {
  const period = formatPeriod(range);
  return enqueueEmailJob({
    from: defaultFrom(),
    to,
    subject: `${title} — ${companyProfile?.company_name || config.emailBrand.appName}: ${period}`,
    template: "scheduledReport",
    variables: {
      title,
      name,
      period,
      figures: headlineFigures(summary).map(({ label, value, type, change }) => ({
        label,
        value: formatValue(value, type),
        change: formatChange(change),
        color: CHANGE_COLOR[change === null ? "none" : change >= 0 ? "up" : "down"],
      })),
      reports: reports.map(emailReportTable),
      reports_url: `${config.emailBrand.clientUrl.replace(/\/$/, "")}/reports`,
      ...tenantBrandVars(companyProfile),
    },
    attachments,
  });
}

/** Join link for someone who already has an account. */
async function sendTeamInvite({ to, organisationName, inviterName, roleName, inviteUrl, expiresAt }) {
  return enqueueEmailJob({
    // Sent by the platform, not the tenant's own mailbox.
    from: defaultFrom(),
    to,
    subject: `You've been invited to ${organisationName}`,
    template: "teamInvite",
    variables: {
      email: to,
      organisation_name: organisationName,
      inviter_name: inviterName,
      role_name: roleName,
      invite_url: inviteUrl,
      expires_on: expiresAt ? new Date(expiresAt).toLocaleDateString("en-AU", { day: "numeric", month: "long", year: "numeric" }) : null,
      ...platformBrandVars(),
    },
  });
}

/** New member: a link to set their first password. */
async function sendTeamSetPassword({ to, firstName, organisationName, inviterName, setPasswordUrl, expiresInHours }) {
  return enqueueEmailJob({
    // Sent by the platform, not the tenant's own mailbox.
    from: defaultFrom(),
    to,
    subject: `Set up your ${organisationName} account`,
    template: "teamSetPassword",
    variables: {
      email: to,
      first_name: firstName,
      organisation_name: organisationName,
      inviter_name: inviterName,
      set_password_url: setPasswordUrl,
      expires_in: `${expiresInHours} hour${expiresInHours === 1 ? "" : "s"}`,
      ...platformBrandVars(),
    },
  });
}

const longDate = (date) =>
  date ? new Date(date).toLocaleDateString("en-AU", { day: "numeric", month: "long", year: "numeric" }) : null;

/** A prospective dealer's link to the onboarding form. */
async function sendOnboardingInvite({ to, contactName, formUrl, expiresAt }) {
  return enqueueEmailJob({
    from: defaultFrom(),
    to,
    subject: `Set up your business on ${config.emailBrand.appName}`,
    template: "onboardingInvite",
    variables: { contact_name: contactName, form_url: formUrl, expires_on: longDate(expiresAt), email: to, ...platformBrandVars() },
  });
}

/** Super admins: a dealer finished the onboarding form. */
async function sendOnboardingSubmitted({ to, businessName, contactName, contactEmail, reviewUrl }) {
  return enqueueEmailJob({
    from: defaultFrom(),
    to,
    subject: `[Onboarding] ${businessName} submitted their application`,
    template: "onboardingSubmitted",
    variables: {
      business_name: businessName,
      contact_name: contactName,
      contact_email: contactEmail,
      review_url: reviewUrl,
      ...platformBrandVars(),
    },
  });
}

/** A new dealer's owner: welcome, enabled modules, and an activation link. */
async function sendDealerWelcome({ to, firstName, dealerName, actionUrl, hasAccount, expiresInHours, modules = [] }) {
  return enqueueEmailJob({
    from: defaultFrom(),
    to,
    subject: `Welcome to ${config.emailBrand.appName}, ${dealerName}`,
    template: "dealerWelcome",
    variables: {
      email: to,
      first_name: firstName,
      dealer_name: dealerName,
      action_url: actionUrl,
      has_account: hasAccount,
      expires_in: `${expiresInHours} hour${expiresInHours === 1 ? "" : "s"}`,
      modules,
      ...platformBrandVars(),
    },
  });
}

/** Store's own inbox, from the platform mailbox: a chat nobody saw live. */
async function sendChatNewConversation({ to, customer = {}, topic, message, siteName, companyProfile }) {
  return enqueueEmailJob({
    from: defaultFrom(),
    to,
    subject: `New chat — ${customer.name || customer.email || "a visitor"}`,
    template: "chatNewConversation",
    variables: {
      site_name: siteName,
      customer_name: customer.name || null,
      customer_email: customer.email || null,
      customer_phone: customer.phone || null,
      topic,
      message: message || null,
      dashboard_url: `${config.emailBrand.clientUrl.replace(/\/$/, "")}/messages`,
      ...tenantBrandVars(companyProfile),
    },
  });
}

/** A reply the customer left before seeing; their replies reach the store. */
async function sendChatReply({ to, name, staffName, message, siteName, chatUrl, companyProfile, tenantId }) {
  return enqueueEmailJob({
    ...tenantSender(companyProfile, tenantId),
    to,
    subject: `${siteName} replied to your chat`,
    template: "chatReply",
    variables: {
      name: name || null,
      staff_name: staffName,
      message,
      site_name: siteName,
      chat_url: chatUrl,
      ...tenantBrandVars(companyProfile),
    },
  });
}

module.exports = {
  sendChatNewConversation,
  sendChatReply,
  sendLowRatingAlert,
  sendSignupOfferCode,
  sendOneTimeDiscountCode,
  sendTeamInvite,
  sendTeamSetPassword,
  sendOnboardingInvite,
  sendOnboardingSubmitted,
  sendDealerWelcome,
  sendOTP,
  accountVerified,
  sendPasswordReset,
  sendInquiryNotification,
  sendNewsletterSignupNotification,
  sendDemoRequestNotification,
  sendOrderShipped,
  sendOrderReadyForPickup,
  sendOrderDelivered,
  sendOrderConfirmation,
  sendOrderReceivedPickup,
  sendManualOrderReceipt,
  sendPaymentLink,
  sendProductInfo,
  sendLowStockDigest,
  sendScheduledReport,
  sendNewOrderToMerchant,
};
