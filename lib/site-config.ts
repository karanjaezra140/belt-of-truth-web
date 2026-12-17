export const SITE_NAME = "Belt of Truth Mentorship";

export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/team", label: "Team" },
  { href: "/devotion", label: "Devotion" },
  { href: "/programs", label: "Programs" },
  { href: "/resources", label: "Books" },
  { href: "/shop", label: "Shop" },
  { href: "/blog", label: "Stories" },
  { href: "/contact", label: "Contact" },
] as const;

// Used unless a different number is set in Studio -> Site Settings.
export const WHATSAPP_NUMBER = "+254 142 699579";

// WhatsApp is added to these automatically.
export const SOCIAL_LINKS = [
  {
    label: "Facebook",
    href: "https://www.facebook.com/share/1PXve5PxR4/",
    icon: "facebook",
  },
  {
    label: "Instagram",
    href: "https://www.instagram.com/belt_of_truth_mentorship",
    icon: "instagram",
  },
  {
    label: "YouTube",
    href: "https://www.youtube.com/@beltoftruthmentorship",
    icon: "youtube",
  },
  {
    label: "TikTok",
    href: "https://www.tiktok.com/@belt.of.truth.men",
    icon: "tiktok",
  },
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/in/belt-of-truth-17611a443",
    icon: "linkedin",
  },
] as const;

export const IMPACT_STATS = [
  { number: "50+", label: "High Schools & Colleges Visited" },
  { number: "2,000+", label: "Students Impacted" },
  { number: "20+", label: "Transformation Testimonies" },
] as const;

export const FOCUS_AREAS = [
  {
    emoji: "🧠",
    title: "Mental Health",
    description:
      "Stress, loneliness and pressure are real. We make room for honest conversation, pray together, and walk with young people towards hope and the right help.",
  },
  {
    emoji: "🚫",
    title: "Substance Abuse",
    description:
      "We speak openly about alcohol, drugs and peer pressure, and help young people replace destructive habits with accountability and purpose.",
  },
  {
    emoji: "❤️",
    title: "Sexual Purity",
    description:
      "Clear, judgement-free teaching on relationships, identity and self-control, rooted in God's Word and backed by personal mentorship.",
  },
  {
    emoji: "📱",
    title: "Social Media Discipline",
    description:
      "Learning to use the phone instead of being used by it: healthy limits, guarded hearts and time given back to what matters.",
  },
] as const;

export const CORE_VALUES = [
  {
    title: "Truth",
    description:
      "We believe in the transforming power of God's truth to bring freedom, guiding young people to live according to His Word in every aspect of life.",
  },
  {
    title: "Purpose & Calling",
    description:
      "We affirm that every young person is created with divine purpose, and we help them discover and walk confidently in their calling.",
  },
  {
    title: "Purity & Righteous Living",
    description:
      "We uphold a lifestyle of purity, self-control, and righteousness, honoring God in thoughts, words, and actions.",
  },
  {
    title: "Accountability & Discipleship",
    description:
      "We foster mentorship and accountability where young people uplift one another in faith.",
  },
  {
    title: "Love & Compassion",
    description:
      "We create safe, supportive, and non-judgmental spaces where every young person is valued and heard.",
  },
  {
    title: "Transformation & Renewal",
    description:
      "We believe in the renewing power of the Holy Spirit to transform lives for lasting growth and impact.",
  },
] as const;

export const PROGRAMS = [
  {
    emoji: "🎓",
    title: "School & Campus Missions",
    description:
      "Outreach in schools and universities through mentorship talks and interactive forums that guide students toward intentional, truth-driven choices.",
  },
  {
    emoji: "⛪",
    title: "Church Youth Mentorship",
    description:
      "Partnering with churches to build spiritually grounded youth through discipleship, mentorship, and accountability.",
  },
  {
    emoji: "🏘️",
    title: "Community Outreach",
    description:
      "Safe spaces for youth engagement through discussions, mentorship forums, and life-skills training in local communities.",
  },
  {
    emoji: "🔁",
    title: "Habit Transformation",
    description:
      "Structured programs that help young people break destructive habits and build lasting discipline and consistency rooted in biblical principles.",
  },
  {
    emoji: "🧠",
    title: "Awareness & Empowerment",
    description:
      "Combining biblical guidance with practical strategies for real-life challenges: sexual purity, substance abuse, mental health, and social media pressure.",
  },
  {
    emoji: "🤝",
    title: "One-on-One Mentorship",
    description:
      "Personal mentorship and accountability to help individuals stay committed to growth and purpose on their unique journey.",
  },
] as const;

export const FREE_RESOURCES = [
  {
    emoji: "📖",
    title: "Bible Study Guides",
    description:
      "Structured guides to help young people dig deeper into God's Word and apply biblical truth to everyday life.",
  },
  {
    emoji: "🎧",
    title: "Podcast & Talks",
    description:
      "Audio messages covering topics like identity, purity, mental health, and purpose.",
  },
  {
    emoji: "📝",
    title: "Habit Journals",
    description:
      "Downloadable journals to track growth, set goals, and stay accountable.",
  },
] as const;

export const MISSION_VISION_POINTS = [
  "Walk alongside young people through mentorship, discipleship, and honest accountability.",
  "Partner with schools, churches, and communities to reach youth where they already are.",
  "Root every program in biblical truth, from purity to purpose to habit transformation.",
] as const;

export const MISSION_STATEMENT =
  "To raise a generation of young people who know the truth, live it out with integrity, and walk confidently in their God-given purpose — free from the destructive habits that hold so many back.";

export const VISION_STATEMENT =
  "A generation across Kenya's schools, churches, and communities equipped with the Belt of Truth — grounded, purposeful, and transformed from the inside out, as inspired by Ephesians 6:14.";

export const HOW_IT_WORKS_STEPS = [
  {
    step: "1",
    title: "Reach Out",
    description:
      "Get in touch through the contact form — as a student, parent, school, or church wanting to partner with us.",
  },
  {
    step: "2",
    title: "Join a Program",
    description:
      "We connect you to the right program: school missions, church mentorship, or one-on-one discipleship.",
  },
  {
    step: "3",
    title: "Walk the Journey",
    description:
      "Grow through ongoing mentorship and accountability, built for lasting transformation, not a one-time talk.",
  },
] as const;

export const FAQS = [
  {
    question: "How do I get one of the books?",
    answer:
      "Add it to your cart on the Books page and enter your M-Pesa number. A payment prompt appears on your phone; enter your PIN and the book is yours. Cards work too.",
  },
  {
    question: "Can I download the ebook as a PDF?",
    answer:
      "No. To protect the author's work, books open only in our reader, and your copy is watermarked with your email. You receive a personal link by email straight after paying.",
  },
  {
    question: "Can I read my book without an internet connection?",
    answer:
      "Yes. Install the free Belt of Truth app, sign in with the email you bought with, and tap \"Download to app\". The book then opens without internet.",
  },
  {
    question: "Can I read on more than one device?",
    answer:
      "Yes. Open the Library on any of your devices and sign in with the code we email you. Every page carries your email address, so please don't share your copy.",
  },
  {
    question: "I didn't get my access email — what do I do?",
    answer:
      "Check your spam folder first. You can also open the Library and sign in with the email you used to buy. If that fails, contact us with your payment reference.",
  },
] as const;

export const FOUNDER = {
  name: "M.D Njuguna",
  photo: "/images/founder.jpeg",
  bio: [
    "Mr. David Njuguna, widely known as M.D. Njuguna, is a devoted born-again Christian, a loving husband to Ann, and a proud father of two, Uebert and Karen. He is the visionary founder of Belt of Truth Mentorship, a purpose-driven initiative dedicated to raising a generation grounded in truth and righteousness.",
    "With a deep passion for youth mentorship, Mr. Njuguna actively serves as a Youth Patron in his local church, walking closely with young people as a guide, mentor, and spiritual father. His journey in youth ministry began in 2018 when he joined high school missions under a movement of young believers known as Ambassadors for Christ.",
    "Through this platform, he has ministered to and engaged with students across more than 50 high schools and colleges. Over the years, he developed a growing burden for the moral and spiritual struggles affecting young people. In 2023, Mr. Njuguna received a divine revelation guided by Ephesians 6:14, inspiring him to establish Belt of Truth Mentorship.",
  ],
} as const;

export const CONTACT_INTERESTS = [
  "Joining a mentorship program",
  "Volunteering as a mentor",
  "Church/school partnership",
  "General inquiry",
] as const;

export const DONATION_PRESETS_KES = [500, 1000, 2500, 5000] as const;

export const PRODUCT_CATEGORIES = [
  "T-Shirts",
  "Hoodies",
  "Caps",
  "Bags",
  "Mugs & Bottles",
  "Accessories",
  "Stationery",
  "Other",
];
