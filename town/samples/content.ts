import type { ShopConfig } from "../../server/domain.ts";
import type { Post, PostContent } from "../../server/post-domain.ts";
import type { Store } from "../../server/store.ts";
import { decorateRestaurant } from "./theme.ts";

const restaurants: Record<string, { name: string; description: string }> = {
  akari: { name: "Robata Akari", description: "Charcoal-grilled fish and vegetables in Okurayama. Sit at the counter to watch the grill, or share a low table with friends." },
  "trattoria-sole": { name: "Trattoria Sole", description: "A neighborhood trattoria serving wood-fired pizza and handmade pasta. Groups are welcome for private parties." },
  "kanton-ryu": { name: "Cantonese Ryu", description: "Share a Cantonese set course around a round table. We take course reservations for groups of four or more." },
};
const menus: Record<string, string> = {
  "winter-robata": "Winter robata course", "seafood-robata": "Seafood robata course", "ebi-kushi": "Shrimp skewer", "yaki-onigiri": "Grilled rice ball", "hot-sake": "Warm sake (180 ml)",
  "party-plan": "Party set menu", "gluten-light": "Risotto party menu", margherita: "Margherita pizza", "seafood-salad": "Seafood salad", "house-wine": "House wine by the glass",
  "round-table": "Round-table banquet", "veggie-table": "Vegetable set menu", "mapo-tofu": "Mapo tofu",
};
const ingredients: Record<string, string> = {
  "鶏もも":"chicken thigh", "長ねぎ":"Japanese leek", "ほっけ":"Atka mackerel", "大根":"daikon", "米":"rice", "醤油":"soy sauce", "えび":"shrimp", "ほたて":"scallops", "いか":"squid", "あさり":"clams", "塩":"salt", "日本酒":"sake",
  "パスタ":"pasta", "トマト":"tomato", "モッツァレラ":"mozzarella", "生ハム":"prosciutto", "バジル":"basil", "リゾット":"risotto", "牛肉":"beef", "季節の野菜":"seasonal vegetables", "パルミジャーノ":"Parmigiano", "小麦粉":"wheat flour", "レタス":"lettuce", "オリーブオイル":"olive oil", "ぶどう":"grapes",
  "えびチリ":"shrimp in chili sauce", "小籠包":"soup dumplings", "北京ダック":"Peking duck", "青菜炒め":"stir-fried greens", "炒飯":"fried rice", "豆腐":"tofu", "青菜":"leafy greens", "きのこ":"mushrooms", "春雨":"glass noodles", "豚ひき肉":"ground pork", "豆板醤":"chili bean paste",
};
const allergenNotes: Record<string, string> = {
  "同じ厨房でえびを扱います。":"Shrimp is handled in the same kitchen.",
  "小麦を扱う厨房で調理します。":"Prepared in a kitchen that also handles wheat.",
  "同じ厨房でえび・かにを扱います。":"Shrimp and crab are handled in the same kitchen.",
};
export function englishRestaurant(source: ShopConfig, slug: string) {
  const config = structuredClone(source);
  Object.assign(config, restaurants[slug], { address: "Okurayama, Kohoku Ward, Yokohama (fictional demo location)" });
  config.menus = config.menus.map(menu => ({ ...menu, name: menus[menu.id] ?? menu.name,
    ingredients: menu.ingredients?.map(item => ingredients[item] ?? item),
    allergenNote: menu.allergenNote && (allergenNotes[menu.allergenNote] ?? menu.allergenNote) }));
  decorateRestaurant(config, slug, true);
  config.description += " This is a fictional demo. Use a test name and phone number when trying a reservation.";
  return config;
}

type ArticleText = Pick<PostContent, "title" | "excerpt" | "body">;
type DemoArticle = { slug: string; category: PostContent["category"]; date: string; ja: ArticleText; en: ArticleText };
const articles: Record<string, DemoArticle[]> = {
  akari: [
    { slug: "at-the-grill", category: "blogs", date: "2026-11-20",
      ja: { title: "焼きおにぎりが香ばしくなるまで", excerpt: "炉端の端で、醤油を二度塗りします。", body: "おにぎりは炭の真上から少し外して、まず表面を乾かします。ひと刷毛の醤油が乾いたら、もう一度。縁がぱちぱちと鳴った頃が食べごろです。カウンターからは、焼き色が変わっていく様子も見えます。" },
      en: { title: "At the grill with our rice balls", excerpt: "Two light coats of soy sauce build a crisp crust.", body: "We start each rice ball at the edge of the charcoal bed. Once the surface dries, we brush it with soy sauce, wait, and brush it again. From a counter seat you can hear the edges crackle just before we lift it off the grill." } },
    { slug: "winter-course", category: "announcements", date: "2026-11-25",
      ja: { title: "冬の炉端コースのご案内", excerpt: "鶏もも、長ねぎ、ほっけを炭火で焼きます。", body: "冬の炉端コースはお一人様5,000円です。コースを選ばず席だけをご予約いただくこともできます。厨房ではえびを扱います。食物アレルギーについては、ご予約前にご相談ください。" },
      en: { title: "Our winter robata course", excerpt: "Chicken, Japanese leek and Atka mackerel from the charcoal grill.", body: "The winter robata course is ¥5,000 per person. You can also book a table without choosing a course. We handle shrimp in our kitchen. Please ask about food allergies before booking." } },
  ],
  "trattoria-sole": [
    { slug: "pizza-oven", category: "blogs", date: "2026-11-19",
      ja: { title: "薪窯の前で仕上げるマルゲリータ", excerpt: "生地の縁とバジルの香りが焼き上がりの合図です。", body: "トマトを薄く広げてモッツァレラをのせ、窯の中で少しずつ向きを変えます。縁に焼き色がついたらバジルを添えてテーブルへ。初めての方にもおすすめの一枚です。" },
      en: { title: "A Margherita from the wood-fired oven", excerpt: "Watch the rim rise and the mozzarella melt.", body: "We spread a thin layer of tomato over the dough, add mozzarella and turn the pizza a little at a time in the oven. When the rim is spotted and puffed, we finish it with basil and take it straight to the table." } },
    { slug: "group-menu", category: "announcements", date: "2026-11-24",
      ja: { title: "グループで楽しむパーティープラン", excerpt: "手打ちパスタを囲む会食に。", body: "パーティープランはお一人様4,500円、2名様からご利用いただけます。ご予約画面で人数とご希望の時間を選び、空席をご確認ください。" },
      en: { title: "A party menu for your table", excerpt: "Gather for an evening of pasta and shared plates.", body: "Our party set menu is ¥4,500 per person for groups of two or more. Choose your party size and preferred time on the reservation page to see available seats." } },
  ],
  "kanton-ryu": [
    { slug: "round-table", category: "blogs", date: "2026-11-18",
      ja: { title: "円卓で分け合う青菜炒め", excerpt: "強火で手早く仕上げて、大皿のまま食卓へ。", body: "青菜は茎と葉で火の通り方が違います。茎を先に鍋へ入れ、葉は最後にひと混ぜ。湯気の立つうちに円卓を回して、少しずつ取り分けてください。" },
      en: { title: "Greens to share around the table", excerpt: "A hot wok and a platter for everyone.", body: "Stems take longer to cook than leaves, so they go into the wok first. We add the leaves for one last toss, then send the platter out while it is still steaming. Turn the table and help yourself to a little of everything." } },
    { slug: "course-bookings", category: "announcements", date: "2026-11-23",
      ja: { title: "円卓宴会のご予約について", excerpt: "4名様から16名様まで、コースで承ります。", body: "円卓宴会はお一人様6,000円です。野菜中心のコースもございます。ご予約の際はご希望のコースをお選びください。席のみのご予約は承っておりません。" },
      en: { title: "Booking a round-table banquet", excerpt: "Set courses for groups of four to sixteen.", body: "Our round-table banquet is ¥6,000 per person. A vegetable set menu is also available. Please choose your course when booking. All reservations include a set course." } },
  ],
  komado: [
    { slug: "choosing-paper", category: "blogs", date: "2026-11-17",
      ja: { title: "手帳に合う紙を選ぶ", excerpt: "ペン先と紙の相性を、試し書きで確かめます。", body: "細い線を引いたあと、同じ場所にゆっくり丸を描くと、インクのにじみ方が分かります。紙の手触りと裏面への抜け具合を比べて、自分のペンに合う一冊を探してみてください。" },
      en: { title: "Finding paper for your pen", excerpt: "A few lines can tell you a lot about a notebook.", body: "Draw a fine line, then slowly trace a circle beside it. Look at how the ink spreads and check the back of the page. Comparing two sheets this way is a simple way to find a notebook that suits your pen." } },
    { slug: "saturday-shop", category: "announcements", date: "2026-11-21",
      ja: { title: "土曜日の営業のご案内", excerpt: "12時から21時までお待ちしています。", body: "土曜日は12時開店、21時閉店です。店頭では作家の器、手帳、紙雑貨をご覧いただけます。贈り物選びに迷ったらお声がけください。" },
      en: { title: "Visiting us on Saturdays", excerpt: "Our doors are open from noon to 9 pm.", body: "Visit on Saturdays between noon and 9 pm to browse handmade ceramics, planners and paper goods. If you are looking for a gift, ask us to help you choose." } },
  ],
};

export async function seedSampleArticles(store: Store, shopId: string, slug: string) {
  const english = new Map<string, ArticleText>();
  for (const { slug: articleSlug, category, date, ja, en } of articles[slug]) {
    const id = `${shopId}:${articleSlug}`;
    const content = { slug: articleSlug, category, date, ...ja };
    const at = `${date}T03:00:00.000Z`;
    await store.put("post", id, { id, shopId, draft: content, published: content, version: 1,
      createdAt: at, publishedAt: at, updatedAt: at, updatedBy: "challenge-demo" } satisfies Post);
    english.set(id, en);
  }
  return english;
}
