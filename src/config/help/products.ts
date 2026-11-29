import type { HelpArticle } from "@/types/help";

export const PRODUCT_ARTICLES: HelpArticle[] = [
  {
    slug: "add-a-product",
    title: "How to add a new product",
    summary: "Create a part with its title, pricing, fitment, stock, package size, shipping and photos.",
    category: "products",
    permission: "products.create",
    keywords: ["new product", "add product", "create product", "part", "listing", "mpn", "brand", "condition", "authenticity", "price", "draft"],
    steps: [
      {
        title: "Open a new product",
        body: "Click Products in the sidebar, then click New Product at the top right.\n\nThe form is split into numbered sections. The Live Preview on the right shows how the product will look as you fill it in.",
        image: "/help/products/new-product-basic.png",
        imageAlt: "New product form showing Basic Info and Pricing",
      },
      {
        title: "Fill in Basic Info",
        body: "Product title (required): a clear name buyers will search for, e.g. “Front brake pad set, ceramic”. The counter shows the longest title your sales channels accept (eBay allows 80 characters).\n\nManufacturer part number: the MPN printed on the part or box.\n\nBrand: the maker, e.g. Bosch.\n\nShow on storefront: leave on to show the product on your online store as soon as it's created.",
        tip: "The SKU is created automatically when you save, so you don't need to type one.",
      },
      {
        title: "Set the price",
        body: "Under Pricing, enter the Retail price (required) and, if you know it, the Cost price. All amounts are in A$.\n\nThe cost price is never shown to customers; it's used to work out your margin.",
      },
      {
        title: "Classify the part and add vehicle fitment",
        body: "Under Classification & fitment, choose one or more Categories, then pick the Condition (New or Used) and Authenticity (Genuine or Aftermarket).\n\nTo record which vehicles the part fits, click Add Vehicle and choose the Make, Model, Model Code, Year From and Year To. Leave Year To empty for “Present”. Click Add Vehicle again for each extra vehicle.\n\nVehicle 1 is the default and shows in Technical Specifications; every vehicle is listed under Vehicle Fitment.",
        image: "/help/products/new-product-fitment.png",
        imageAlt: "Classification & fitment section with categories, condition, authenticity and a vehicle row",
      },
      {
        title: "Enter stock and package details",
        body: "Under Stock, enter the Bay / bin location where the part sits on the shelf, e.g. A3-02. It's printed on the product tag. Then enter the Opening quantity you have on hand.\n\nUnder Package details, enter the packed Length (cm), Width (cm), Height (cm) and Weight (kg). Sales channels use these for postage unless you override them.",
        image: "/help/products/new-product-stock.png",
        imageAlt: "Stock section with bay location and opening quantity",
      },
      {
        title: "Choose how it ships",
        body: "Under Shipping, pick a Shipping method:\n\nStandard (flat rate): enter a Flat rate per unit (A$) that applies whatever the customer's postcode.\n\nCalculated (by customer postcode): priced at checkout from the customer's postcode via Transdirect, using the package details. Heavy items over 25 kg also offer Tailgate pickup and Tailgate delivery.\n\nLocal pickup only: customers collect in store and it can't be posted.",
      },
      {
        title: "Add photos and notes",
        body: "Under Media, click Click to add images and choose photos from your computer. The first image becomes the cover.\n\nUnder Internal notes, type anything staff should know, e.g. supplier lead time, and click Add note. Notes are never shown to customers.",
        image: "/help/products/new-product-media.png",
        imageAlt: "Empty Media section with Click to add images",
      },
      {
        title: "Save the product",
        body: "Click Create product at the top right to make the product active, or Save draft to keep it hidden everywhere until you're ready.\n\nAfter it's created, the product opens and offers to print its shelf tag.",
        tip: "If a required field is missing, the form shows a red message under it and nothing is saved.",
      },
    ],
    related: ["upload-product-photos", "print-a-product-tag", "edit-a-product"],
  },
  {
    slug: "upload-product-photos",
    title: "How to upload and reorder product photos",
    summary: "Add photos to a product, choose the cover image, change the order and remove photos.",
    category: "products",
    permission: "products.update",
    keywords: ["photos", "images", "pictures", "upload", "cover", "reorder", "media", "drag"],
    steps: [
      {
        title: "Open the product's Media section",
        body: "Open the product from Products (or start a new one) and scroll to section 7, Media. The badge beside the heading shows how many images it has.",
        image: "/help/products/product-media.png",
        imageAlt: "Media section with a cover image and smaller thumbnails",
      },
      {
        title: "Upload photos",
        body: "Click Click to add images, or the Add tile once there are photos, and choose one or more images from your computer. You can also drop files onto the box. PNG and JPG files up to 5MB work. Wait for them to finish uploading before you save.",
      },
      {
        title: "Choose the cover photo",
        body: "The first image is the cover shown in listings and on the storefront. To use a different photo as the cover, hover over it and click the ★ (Set as cover).",
      },
      {
        title: "Change the order",
        body: "Drag a photo and drop it onto another position to reorder them.",
      },
      {
        title: "Remove a photo",
        body: "Hover over a photo and click its Remove (×) button to take it off the product.",
      },
      {
        title: "Save your changes",
        body: "On an existing product, click Save at the top right. On a new product, the photos are saved when you click Create product or Save draft.",
        tip: "Saving resyncs the new photos to any sales channels the product is listed on.",
      },
    ],
    related: ["add-a-product", "edit-a-product", "email-product-to-customer"],
  },
  {
    slug: "edit-a-product",
    title: "How to edit a product",
    summary: "Change a product's details, switch it between Active and Draft, and save or discard changes.",
    category: "products",
    permission: "products.update",
    keywords: ["edit product", "update product", "change price", "active", "draft", "status", "save", "discard"],
    steps: [
      {
        title: "Open the product",
        body: "Go to Products and click the product's row. You can also click ⋯ at the end of the row and choose Edit, or find it with the global search (⌘K).",
      },
      {
        title: "Make your changes",
        body: "The Details tab holds the same sections as when you created it. Change any field you need.\n\nAs soon as something changes, Unsaved changes appears in the header.",
        image: "/help/products/edit-product.png",
        imageAlt: "Product edit page with Details, Sales channels and Internal notes tabs",
      },
      {
        title: "Save or discard",
        body: "Click Save at the top right to keep your changes. If the product is listed on a sales channel, the channels resync within about 5–10 seconds.\n\nClick Discard to undo everything since the last save.",
      },
      {
        title: "Switch between Active and Draft",
        body: "Click the Active or Draft badge beside the product name and choose the other option.\n\nActive: visible and sellable now.\n\nDraft: hidden everywhere until activated.\n\nThis takes effect straight away, without clicking Save.",
        image: "/help/products/product-status.png",
        imageAlt: "Status menu with Active and Draft options",
      },
      {
        title: "Use the other tabs",
        body: "Sales channels shows where the product is listed. Internal notes holds staff notes about the part.",
      },
    ],
    related: ["publish-product-online", "add-product-notes", "upload-product-photos"],
  },
  {
    slug: "publish-product-online",
    title: "How to show or hide a product on your online store",
    summary: "Publish a product to your storefront or hide it, without deleting it.",
    category: "products",
    permission: "products.update",
    keywords: ["publish", "unpublish", "hide", "storefront", "online store", "website", "visible", "published", "hidden"],
    steps: [
      {
        title: "Find the product in the list",
        body: "Go to Products. The Storefront column shows Published or Hidden for each product.",
      },
      {
        title: "Change it from the list",
        body: "Click the Published or Hidden badge and choose Publish or Hide. The change is saved straight away.\n\nIn grid view, the same badge sits at the top of each product card.",
        image: "/help/products/publish-toggle.png",
        imageAlt: "Storefront badge menu with Publish and Hide options",
      },
      {
        title: "Or change it on the product page",
        body: "Open the product and, under Basic Info, switch Show on storefront on or off. Click Save.",
      },
    ],
    related: ["edit-a-product", "add-a-product"],
  },
  {
    slug: "delete-a-product",
    title: "How to delete a product",
    summary: "Permanently remove a product you no longer sell.",
    category: "products",
    permission: "products.delete",
    keywords: ["delete product", "remove product", "trash", "discontinued"],
    steps: [
      {
        title: "Open the product's actions",
        body: "Go to Products, find the product and click ⋯ in the Actions column at the end of its row (scroll the list sideways if you can't see it), or on its card in grid view.",
      },
      {
        title: "Choose Delete",
        body: "Click Delete. Read the confirmation carefully: deleting can't be undone.",
      },
      {
        title: "Remove marketplace listings first",
        body: "If the product is listed on a marketplace, you'll see Cannot delete product instead. Remove the listing first, then delete the product.",
      },
      {
        title: "Confirm",
        body: "Click Delete in the confirmation to remove the product, or Cancel to keep it.",
        tip: "To take a product off sale temporarily, set it to Draft or hide it from the storefront instead.",
      },
    ],
    related: ["edit-a-product", "publish-product-online"],
  },
  {
    slug: "search-filter-products",
    title: "How to search and filter products",
    summary: "Find parts by title, SKU, status, stock, category, sales channel or the vehicle they fit.",
    category: "products",
    permission: "products.view",
    keywords: ["search products", "filter", "vehicle filter", "make", "model", "year", "fitment", "stock", "category", "channel", "find part"],
    steps: [
      {
        title: "Search by keyword",
        body: "Go to Products and type in Search products… The list updates as you type.",
        image: "/help/products/products-list.png",
        imageAlt: "Products page with search, filters and the product list",
      },
      {
        title: "Filter by status, stock and category",
        body: "Use the drop-downs beside the search box:\n\nAll Status: Active or Draft.\n\nAll Stock: In Stock, Low Stock or Out of Stock.\n\nAll categories: tick one or more categories.",
      },
      {
        title: "Filter by sales channel",
        body: "Use the channel buttons above the list to show only products on a channel, or Not Listed for products that aren't on any channel. All Channels clears it.",
      },
      {
        title: "Find parts that fit a vehicle",
        body: "Click the filter button at the right of the search box to open Filter by vehicle. Choose one or more of Make, Model, Model code and Year, then click Apply filters.\n\nOnly parts that fit the selected vehicles are shown.",
        image: "/help/products/vehicle-filter.png",
        imageAlt: "Filter by vehicle window with Make, Model, Model code and Year",
      },
      {
        title: "Change or clear the vehicle filter",
        body: "Each active vehicle filter shows as a chip above the list. Click a chip to change it, its × to remove it, or Clear all to remove every vehicle filter.",
      },
      {
        title: "Use the stat cards as shortcuts",
        body: "Click Out of Stock at the top of the page to show only out-of-stock products. Channel Listings opens Channel sync.",
        tip: "Filters are saved in the page address, so you can bookmark or share a filtered list.",
      },
    ],
    related: ["customise-product-list", "search-everything"],
  },
  {
    slug: "customise-product-list",
    title: "How to change the product list view and columns",
    summary: "Switch between list and grid view, choose which columns show and change how many products appear per page.",
    category: "products",
    permission: "products.view",
    keywords: ["columns", "manage columns", "grid view", "list view", "layout", "per page", "view"],
    steps: [
      {
        title: "Switch between list and grid",
        body: "On the Products page, use the two layout buttons at the right of the channel bar: List view shows a table, Grid view shows product cards with photos.",
      },
      {
        title: "Choose which columns show",
        body: "In list view, click Manage Columns. Switch columns on or off: Status, Storefront, Stock, Condition, Authenticity, Channels, Price and Created. Product is always shown.\n\nYour choice is remembered on this computer.",
      },
      {
        title: "See channel status for a product",
        body: "In the Channels column, each dot is a sales channel: green is live, amber needs a push or is on sale, red is an error and grey is not listed. Click the dots to expand the row and see each channel.",
      },
      {
        title: "Change the page size",
        body: "Use Rows per page at the bottom of the list to show more or fewer products, and the page buttons to move between pages.",
      },
    ],
    related: ["search-filter-products"],
  },
  {
    slug: "add-product-notes",
    title: "How to add internal notes to a product",
    summary: "Keep staff-only notes on a part, such as supplier lead times or fitment quirks.",
    category: "products",
    permission: "products.update",
    keywords: ["notes", "internal notes", "staff notes", "comments", "memo"],
    steps: [
      {
        title: "Open the Internal notes tab",
        body: "Open the product and click the Internal notes tab under the product name. The number beside it shows how many notes there are.",
      },
      {
        title: "Write a note",
        body: "Type in Write a note about this product… and click Save note. Notes are for staff only and never shown to customers.",
        image: "/help/products/product-notes.png",
        imageAlt: "Internal notes tab with a note box and Save note button",
        tip: "The latest note is printed on the product tag, so keep it short and useful.",
      },
      {
        title: "Edit or delete a note",
        body: "Click ⋯ beside a note and choose Edit to change it, or Delete to remove it. Deleting removes it for all staff and can't be undone.",
      },
    ],
    related: ["edit-a-product", "print-a-product-tag"],
  },
  {
    slug: "email-product-to-customer",
    title: "How to email a product's details and photos to a customer",
    summary: "Send a customer the part's title, SKU and every photo by email.",
    category: "products",
    permission: "orders.create",
    keywords: ["email", "send email", "send photos", "parts images", "customer", "quote", "share product"],
    steps: [
      {
        title: "Open the product",
        body: "Go to Products and open the part you want to send.",
      },
      {
        title: "Open Send email",
        body: "At the top right, click the small arrow beside Add to Cart, then click Send email.",
        image: "/help/products/send-email-menu.png",
        imageAlt: "Arrow beside Add to Cart opened, showing Send email",
      },
      {
        title: "Enter the customer's details",
        body: "Fill in Recipient name and Recipient email. The email includes the product's title, SKU and every product photo as attachments.",
        image: "/help/products/send-email.png",
        imageAlt: "Send product by email window with recipient name and email",
      },
      {
        title: "Send it",
        body: "Click Send Email. A message confirms it was sent.",
        tip: "Upload clear photos first: the customer gets exactly the photos on the product.",
      },
    ],
    related: ["upload-product-photos"],
  },
  {
    slug: "manage-categories",
    title: "How to create, edit and delete categories",
    summary: "Organise your products into categories with a name, description and thumbnail.",
    category: "products",
    permission: "categories.view",
    keywords: ["categories", "category", "new category", "organise", "group", "thumbnail", "collection"],
    steps: [
      {
        title: "Open Categories",
        body: "Click Categories in the sidebar. Use Search categories… to find one.",
      },
      {
        title: "Create a category",
        body: "Click New Category. Enter a Name (required), e.g. Engine Parts, and an optional Description, which is shown to customers.\n\nUnder Thumbnail, click Upload image to add a picture. Click Create category.",
      },
      {
        title: "Edit a category",
        body: "Click the pencil button at the end of the category's row, change the details and click Save changes.",
      },
      {
        title: "Delete a category",
        body: "Click the red bin button at the end of the row, then click Delete to confirm. This can't be undone.",
      },
      {
        title: "Add products to a category",
        body: "Open a product and choose the category under Categories in the Classification & fitment section, then click Save.",
      },
    ],
    related: ["add-a-product", "search-filter-products"],
  },
  {
    slug: "view-stock-levels",
    title: "How to check stock levels",
    summary: "See how much of each part you have, which items are low and the history of every stock change.",
    category: "products",
    permission: "inventory.view",
    keywords: ["inventory", "stock", "stock levels", "low stock", "out of stock", "history", "units"],
    steps: [
      {
        title: "Open Inventory",
        body: "Click Inventory in the sidebar. The cards at the top show Tracked Items, Units in Stock, Low Stock and Out of Stock.",
      },
      {
        title: "Find a part",
        body: "Type a product name or SKU in Search inventory… Each row shows the Location, Stock and Status.",
        tip: "Click Manage Columns to show or hide SKU, Status, Last Updated and Date Added.",
      },
      {
        title: "See the stock history",
        body: "Click ⋯ at the end of a row and choose View History. Stock History lists every change, who made it and why.",
      },
      {
        title: "Check stock on the product page",
        body: "You can also see a product's stock under section 4, Stock, when you open it from Products.",
      },
    ],
    related: ["adjust-stock", "low-stock-alerts"],
  },
  {
    slug: "adjust-stock",
    title: "How to adjust or set stock",
    summary: "Add or remove units with a reason, or set the exact count after a stocktake.",
    category: "products",
    permission: "inventory.update",
    keywords: ["adjust stock", "set stock", "stocktake", "restock", "damaged", "lost", "stolen", "transfer", "correction", "count"],
    steps: [
      {
        title: "Open the row's actions",
        body: "Go to Inventory, find the part and click ⋯ at the end of its row.",
      },
      {
        title: "Add or remove units with Adjust Stock",
        body: "Choose Adjust Stock. Use − and + (or type a number) to set the Adjustment, e.g. +5 or −2. The new total shows above.\n\nPick a Reason: Restock, Transfer In, Correction or Other when adding; Damaged, Lost, Stolen, Transfer Out, Correction or Other when removing. Add a Note (optional) and click Save Changes.",
      },
      {
        title: "Set an exact count with Set Stock",
        body: "After a stocktake, choose Set Stock instead. Enter the New Stock Count and, optionally, a Reason, e.g. Physical count. Click Set Stock.",
        tip: "Every change is recorded in View History with your name, so always give a reason.",
      },
    ],
    related: ["view-stock-levels", "low-stock-alerts"],
  },
  {
    slug: "low-stock-alerts",
    title: "How to set up low stock alerts",
    summary: "Choose when a part counts as low stock and get a regular email of items to reorder.",
    category: "products",
    permission: "inventory.update",
    keywords: ["low stock", "threshold", "alert", "email", "digest", "reorder", "inventory settings"],
    steps: [
      {
        title: "Open Inventory Settings",
        body: "Go to Inventory and click Settings at the top right.",
      },
      {
        title: "Set the threshold",
        body: "Enter the Low Stock Threshold. A part is flagged as low stock when its count falls to or below this number.",
      },
      {
        title: "Turn on the alert email",
        body: "Switch on Email Notifications, enter the Recipient Email and choose the Frequency: Daily, Weekly or Monthly. Pick the Day or Day of month if asked, and the Send time (Sydney time).",
      },
      {
        title: "Save",
        body: "Click Save changes.",
      },
    ],
    related: ["view-stock-levels", "adjust-stock"],
  },
  {
    slug: "print-a-product-tag",
    title: "How to print a shelf tag for a product",
    summary: "Print a product's tag straight away or add it to the tag queue to print later.",
    category: "products",
    permission: "tags.print",
    keywords: ["tag", "label", "print", "shelf tag", "barcode", "qr code", "bay", "sticker"],
    steps: [
      {
        title: "Open the product and click Print tag",
        body: "Open the product from Products and click Print tag at the top right. A new product offers this automatically right after it's created.",
      },
      {
        title: "Check the preview",
        body: "Print product tag shows exactly what will print, including the title, stock number and bay. If you see No bay set yet, add a Bay / bin location under Stock and save first.",
        image: "/help/products/print-tag.png",
        imageAlt: "Print product tag window with a tag preview",
      },
      {
        title: "Print now or queue it",
        body: "Click Print tag, then Print, to print one now. Or click Add to tag queue to queue one tag per unit in stock and print them later from Tag manager.",
      },
      {
        title: "Confirm the print",
        body: "After printing, you're asked Did the tags print correctly? Click Yes, printed to record it in the print history, or Print again if it didn't come out right.",
      },
    ],
    related: ["print-tags-from-queue", "customise-tag-style"],
  },
  {
    slug: "print-tags-from-queue",
    title: "How to queue and print tags in Tag manager",
    summary: "Build a queue of product tags and print them all at once.",
    category: "products",
    permission: "tags.view",
    keywords: ["tag manager", "tag queue", "print tags", "labels", "bulk print", "never printed", "print history"],
    steps: [
      {
        title: "Open Tag manager",
        body: "Click Tag manager in the sidebar. The cards show Tags to print, Products queued and when tags were Last printed.",
      },
      {
        title: "Add products to the queue",
        body: "On the Product tags tab, search by title or stock number in the Tag queue box. Click Add for one tag, or Add all to queue one tag per unit in stock.\n\nTo queue every in-stock product that has never had a tag, click Actions and choose Import all products never printed.",
      },
      {
        title: "Adjust the queue",
        body: "Change the number in Tags to print for any row. Click the printer button on a row to print just that product, or the bin to remove it. Actions › Clear tag queue empties the whole queue.",
      },
      {
        title: "Print everything",
        body: "Click a row to preview its tag on the right. When ready, click Print all tags, check the list and click Print.\n\nWhen asked Did the tags print correctly?, click Yes, printed to move them to the history, or Keep in queue to try again later.",
      },
      {
        title: "Check what was printed",
        body: "The History tab lists every print run, who printed it, where it came from and how many tags.",
      },
    ],
    related: ["print-a-product-tag", "customise-tag-style"],
  },
  {
    slug: "customise-tag-style",
    title: "How to change the tag size and layout",
    summary: "Match tags to the labels in your printer and choose what's printed on them.",
    category: "products",
    permission: "tags.update",
    keywords: ["tag style", "label size", "font", "qr code", "layout", "printer", "margins"],
    steps: [
      {
        title: "Open Tag style",
        body: "Go to Tag manager and click the Tag style tab, or click Customise tag style under Ready to print.",
      },
      {
        title: "Set the layout",
        body: "Under Layout, choose the Label size (W × H) loaded in your printer, then the Font, QR code, Alignment, Line spacing and Margins.",
      },
      {
        title: "Arrange what's printed",
        body: "Under Body · top to bottom, use the arrows to move fields up or down and set each one's size and bold. Set the size and bold for each Footer field the same way.\n\nThe Preview on the right updates as you go and matches the print.",
      },
      {
        title: "Save",
        body: "Click Save style. The style applies to every tag.",
      },
    ],
    related: ["print-tags-from-queue", "print-a-product-tag"],
  },
];
