// services/seo/seo-suggestions.js
// Built-in search text per page, used wherever staff leave a field blank.

const AU_STATE = /,\s*([A-Za-z][A-Za-z .'-]+?)\s+(VIC|NSW|QLD|SA|WA|TAS|NT|ACT)\b/i;

/** "34 Killara Rd, Campbellfield VIC 3061" → "Campbellfield VIC". */
function localityFrom(address) {
  const match = AU_STATE.exec(address || "");
  return match ? `${match[1].trim()} ${match[2].toUpperCase()}` : "";
}

/** Same rules as the storefront: a blank or bare "%s" keeps the brand. */
function applyTitleTemplate(template, title, siteName) {
  const t = (template || "").trim();
  if (!t || t === "%s") return siteName ? `${title} | ${siteName}` : title;
  return t.includes("%s") ? t.replace("%s", title) : `${title} | ${t}`;
}

function pageMetaSuggestions({ site, from, wrap }) {
  const page = (title, meta_description) => ({ meta_title: wrap(title), meta_description });
  return {
    home: {
      meta_title: site ? `Genuine & Aftermarket Car Parts Online | ${site}` : "Genuine & Aftermarket Car Parts Online",
      meta_description: `Genuine and aftermarket car parts online: lighting, body, engine and suspension parts for every major make, delivered Australia-wide${from}.`,
    },
    shop: page("Shop All Car Parts", `Browse our full range of genuine and aftermarket car parts, with fitment details on every part and Australia-wide delivery${from}.`),
    categories: page("Shop Car Parts by Category", "Find parts fast by category, from headlights and tail lights to body panels, engine, suspension and electrical components."),
    bundles: page("Car Part Bundles", "Save with curated car part bundles: parts chosen to fit together for popular makes and models, at a bundle price."),
    blog: page("Car Parts Guides & News", `How-to guides, fitment tips and parts news from the team${site ? ` at ${site}` : ""}.`),
    parts: page("Shop Car Parts by Vehicle", "Choose your make and model to see every part we stock that fits it, with Australia-wide delivery."),
    about: page("About Us", `${site ? `${site} supplies` : "We supply"} genuine and aftermarket car parts to workshops and drivers across Australia${from}.`),
    contact: page("Contact Us", `Questions about a part, fitment or an order? Call, email or visit ${site || "us"}${from}.`),
    returns_policy: page("Returns Policy", `${site ? `${site} returns policy` : "Our returns policy"}: the return window, condition requirements and how refunds are processed.`),
    shipping_policy: page("Shipping Policy", `${site ? `${site} shipping policy` : "Our shipping policy"}: dispatch times, delivery costs, tracking and click and collect.`),
  };
}

function templateSuggestions({ from, wrap }) {
  return {
    product: {
      meta_title: wrap("{title}"),
      meta_description: `{condition} {title}{vehicle: fits }. {brand} {category}{part_number:, part no. }. Australia-wide delivery${from}.`,
    },
    category: {
      meta_title: wrap("{name}: Genuine & Aftermarket Car Parts"),
      meta_description: `Shop {name} online: genuine and aftermarket parts with fitment details, delivered Australia-wide${from}.`,
    },
    vehicle: {
      meta_title: wrap("{vehicle} Parts"),
      meta_description: `Shop {count} genuine and aftermarket parts for the {vehicle}: lighting, body, engine and more, shipped Australia-wide${from}.`,
    },
    blog_tag: {
      meta_title: wrap("{tag} Articles"),
      meta_description: "Guides, tips and news about {tag} from our team.",
    },
  };
}

/** Defaults for every SEO text field, from the store's name and address. */
function buildSeoSuggestions({ siteName, titleTemplate, address }) {
  const locality = localityFrom(address);
  const ctx = {
    site: siteName || "",
    from: locality ? ` from ${locality}` : "",
    wrap: (title) => applyTitleTemplate(titleTemplate, title, siteName),
  };
  return {
    default_description: pageMetaSuggestions(ctx).home.meta_description,
    page_meta: pageMetaSuggestions(ctx),
    meta_templates: templateSuggestions(ctx),
  };
}

module.exports = { buildSeoSuggestions, localityFrom, applyTitleTemplate };
