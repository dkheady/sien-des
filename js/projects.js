// Edit this list to add, remove or rename projects.
// credit: "both" = shot & edited by me, "iphone" = shot on iPhone & edited by me,
//         "edit" = edited by me, "motion" = motion graphics, "uni" = university project
// also: a second credit, shown as an extra tag and counted in that filter too.
// vertical: true for 9:16 videos. youtube: a YouTube id instead of a local file.
// preview: true if a YouTube video also has its own loop and poster in media/.

export const WHATSAPP = "60126497601";
export const WHATSAPP_TEXT = "Hi sien.des! I found your website and I'd like to talk about a video project.";

export const CREDIT_LABEL = {
  both: "Shot & edited by me",
  iphone: "Shot on iPhone & edited",
  edit: "Edited by me",
  motion: "Motion graphics",
  uni: "Uni project",
};

export const projects = [
  { slug: "wedding", title: "Wedding", type: "Wedding film", credit: "both", featured: 1, youtube: "VEC22HfHwJc", preview: true },
  { slug: "shenzhen", title: "Shenzhen", type: "China travel film", credit: "iphone", featured: 2 },
  { slug: "nexliving-marriott", title: "Nexliving × Marriott", type: "Luxury residence film", credit: "iphone", featured: 3 },
  { slug: "edison", title: "Edison Signature Story", type: "Personal IP story", credit: "both", featured: 4, youtube: "XX1zKtTm9zI" },
  { slug: "kopitan", title: "Kopitan Classic", type: "F&B commercial", credit: "edit", featured: 5 },
  { slug: "hangar-day", title: "Supercar Event, Subang Airport", type: "Event film", credit: "both", featured: 6, vertical: true },

  { slug: "angel-story", title: "Angel's Personal Story", type: "Personal branding", credit: "iphone", also: "motion", vertical: true },
  { slug: "angel-recruitment", title: "Angel's Recruitment Video", type: "Recruitment video", credit: "iphone", vertical: true },
  { slug: "lo-sang-chicken", title: "捞生鸡 Lo Sang Chicken", type: "CNY restaurant ad", credit: "edit", vertical: true },
  { slug: "carte-setia-fontaines", title: "Carte Kitchen, Setia Fontaines", type: "Home tour", credit: "iphone", vertical: true },
  { slug: "carte-eco-horizon", title: "Carte Kitchen, Eco Horizon", type: "Home tour", credit: "iphone" },
  { slug: "hong-kong", title: "Hong Kong", type: "Travel reel", credit: "iphone" },
  { slug: "tang-xiao-long", title: "唐小龙 Tang Xiao Long", type: "Restaurant promo", credit: "edit", youtube: "M4jFy348apc", preview: true },
  { slug: "stramax", title: "Stramax", type: "Property tour", credit: "edit", vertical: true },
  { slug: "the-collection-house", title: "The Collection House", type: "Property tour", credit: "edit", vertical: true },
  { slug: "penthouse-views", title: "Penthouse Views", type: "Property tour", credit: "edit", vertical: true },
  { slug: "hillside-residence", title: "Hillside Residence", type: "Property tour", credit: "edit", vertical: true },
  { slug: "poolside-bungalow", title: "Poolside Bungalow", type: "Property tour", credit: "edit", vertical: true },
  { slug: "condo-showroom", title: "Condo Showroom", type: "Property tour", credit: "edit", vertical: true },
  { slug: "podcast", title: "Property Podcast", type: "Podcast clip", credit: "edit", vertical: true },
  { slug: "football-6", title: "足球说 #6", type: "Football talk short", credit: "edit", vertical: true },
  { slug: "football-7", title: "足球说 #7", type: "Football talk short", credit: "edit", vertical: true },
  { slug: "football-talk", title: "足球说", type: "Football commentary edit", credit: "edit" },
  { slug: "recruitment-ad", title: "Recruitment Ad", type: "Motion graphics ad", credit: "motion", vertical: true },
  { slug: "pc-clips", title: "Tech Motion Graphic", type: "YouTube motion graphics", credit: "motion" },
  { slug: "shuttergoat", title: "ShutterGoat", type: "Brand story", credit: "uni" },
];
