// Automation kinds, their wait limits and starting content.

import { HeartHandshake, ShoppingCart, Sparkles } from "lucide-react";
import type { AutomationKind, AutomationKindMeta } from "@/types/automation";

export const AUTOMATIONS_BASE_PATH = "/campaigns/automations";

// Limits mirror the server's AUTOMATION_DELAY.
export const AUTOMATION_KINDS: Record<AutomationKind, AutomationKindMeta> = {
  abandoned_cart: {
    label: "Abandoned cart",
    icon: ShoppingCart,
    description: "Reminds shoppers who started checkout but didn't pay, with the parts they left behind.",
    unit: "hours",
    min: 1,
    max: 72,
    delayLabel: "Hours after they leave checkout",
    starterKey: "cart_reminder",
    subject: "You left something behind, {{first_name|there}}",
    preheader: "Your cart is saved and ready when you are",
    note: "Only shoppers who ticked the marketing box at checkout get it. Product blocks show their cart, and buttons linking to /cart reopen it.",
    productsSource: "Fills with each shopper's own cart when it sends. Preview shows a sample.",
  },
  welcome: {
    label: "Welcome",
    icon: Sparkles,
    description: "Greets new newsletter subscribers from your website.",
    unit: "hours",
    min: 0,
    max: 168,
    delayLabel: "Hours after they sign up",
    starterKey: "welcome",
    subject: "Welcome to {{store_name}}, {{first_name|there}}",
    preheader: "Thanks for joining, here's what to expect",
    note: "Sent once per subscriber. Imported contacts and earlier signups aren't emailed.",
  },
  win_back: {
    label: "Win-back",
    icon: HeartHandshake,
    description: "Reaches past customers who haven't ordered in a while.",
    unit: "days",
    min: 30,
    max: 365,
    delayLabel: "Days since their last order",
    starterKey: "win_back",
    subject: "We miss you, {{first_name|there}}",
    preheader: "A little something to welcome you back",
    note: "Only subscribed contacts get it, once per lapse. eBay orders are never counted.",
  },
};

export const AUTOMATION_KIND_ORDER: AutomationKind[] = ["abandoned_cart", "welcome", "win_back"];
