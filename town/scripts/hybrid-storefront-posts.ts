import { postAddress, postContentSchema, type Post, type PostContent } from "../../server/post-domain.ts";
import type { Shop, Store } from "../../server/store.ts";

const articles: Record<string, PostContent[]> = {
  akari: [
    {
      category: "blogs", date: "2026-11-23", slug: "grilled-rice-ball",
      title: "The last bite at the charcoal counter",
      excerpt: "Why we like finishing a robata dinner with a grilled rice ball.",
      body: "A rice ball has two sides to its character at the hearth. The outside takes on a crisp crust where the soy sauce meets the heat. Break it open and the rice inside is still soft.\n\nIf you're sitting at the counter, watch the grill while you eat your fish. By the time you're ready for one last bite, the smell of toasted soy is a pretty good argument for ordering the grilled rice ball.",
    },
    {
      category: "announcements", date: "2026-11-27", slug: "winter-robata-course",
      title: "What's on the winter robata menu",
      excerpt: "Atka mackerel, chicken thigh and Japanese leek feature in our winter course.",
      body: "Our Winter robata course brings Atka mackerel, chicken thigh and Japanese leek to the table, along with daikon and rice. It's a good introduction to the different things a charcoal fire does to fish and vegetables.\n\nTo pick this menu in advance, choose **Winter robata course** on the booking page. You can also reserve seats only and decide what to order when you arrive.",
    },
  ],
  "trattoria-sole": [
    {
      category: "blogs", date: "2026-11-21", slug: "margherita-from-the-oven",
      title: "A Margherita, straight from the oven",
      excerpt: "Tomato, mozzarella and basil each get a turn on our wood-fired pizza.",
      body: "Look at a Margherita just out of the wood-fired oven. The mozzarella has melted into little pools, and you can still see the tomato between them. Tear off a piece of the rim and drag it through the middle while the pizza is hot.\n\nThere are just a few things on top: tomato, mozzarella and basil. That's how we like it at Sole. If there's more than one of you at the table, leave a little room for the handmade pasta, too.",
    },
    {
      category: "announcements", date: "2026-11-26", slug: "party-menu",
      title: "Planning a group dinner at Sole",
      excerpt: "A look at the Party menu and how to request a table for your group.",
      body: "If you're gathering friends around one table, our **Party menu** features pasta, tomato, mozzarella, prosciutto and basil. Start with **Book now**, enter your date and party size, then select the Party menu to check available times.\n\nThinking of a private party? Please mention that when you get in touch so we can discuss the arrangements.",
    },
  ],
  "kanton-ryu": [
    {
      category: "blogs", date: "2026-11-22", slug: "around-the-round-table",
      title: "Pass the greens: dinner around a round table",
      excerpt: "Chili shrimp, soup dumplings and a plate of greens to share at Canton Ryu.",
      body: "Someone usually reaches for the chili shrimp first. Across the table, another guest makes room for the soup dumplings. That's the pleasure of a round table: you can offer someone a dish without interrupting the conversation.\n\nOur Round-table banquet also includes Peking duck, stir-fried greens and fried rice. Save a little of the greens for the last spoonful of rice.",
    },
    {
      category: "announcements", date: "2026-11-28", slug: "choosing-a-banquet",
      title: "Booking a banquet for four or more",
      excerpt: "Choose the Round-table banquet or the Vegetable banquet when reserving.",
      body: "We take course reservations for groups of **4 to 16 guests**. The Round-table banquet includes chili shrimp and Peking duck. The Vegetable banquet features tofu, greens, mushrooms and glass noodles.\n\nOn the booking page, enter the number of guests and choose the course for your table. If someone has a food allergy, please ask us before booking. Our kitchen also handles shrimp and crab.",
    },
  ],
};

export async function seedStorefrontPosts(store: Store, shop: Shop) {
  for (const entry of articles[shop.slug] || []) {
    const content = postContentSchema.parse(entry);
    const id = `${shop.id}-${content.slug}`;
    if (await store.get("post", id)) continue;
    const at = `${content.date}T03:00:00.000Z`;
    const post: Post = { id, shopId: shop.id, draft: content, published: content, address: postAddress(content),
      version: 1, createdAt: at, updatedAt: at, publishedAt: at, updatedBy: shop.owner };
    await store.put("post", id, post);
  }
}
