import Link from "next/link";
import {
  HiOutlineAcademicCap,
  HiOutlineHeart,
  HiOutlineSparkles,
  HiOutlineUserGroup,
} from "react-icons/hi";
import { AskSection } from "@/components/AskSection";
import { BookCard } from "@/components/BookCard";
import { DailyDevotion } from "@/components/DailyDevotion";
import { FocusTabs } from "@/components/home/FocusTabs";
import { HeroSlider } from "@/components/home/HeroSlider";
import { TruthChallenge } from "@/components/home/TruthChallenge";
import { NoticeCard } from "@/components/NoticeCard";
import { TestimonyCard } from "@/components/TestimonyCard";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import { Button } from "@/components/ui/Button";
import { CTASection } from "@/components/ui/CTASection";
import { Photo } from "@/components/ui/Photo";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { toBookCard } from "@/lib/cards";
import { imageUrl } from "@/lib/sanity/image";
import {
  getBooks,
  getDevotions,
  getFocusAreas,
  getNotices,
  getSiteSettings,
  getTestimonies,
} from "@/lib/sanity/queries";
import {
  HOW_IT_WORKS_STEPS,
  MISSION_STATEMENT,
  MISSION_VISION_POINTS,
  VISION_STATEMENT,
} from "@/lib/site-config";

// Served from cache; refreshed in the background at most once a minute.
export const revalidate = 60;

const STAT_ICONS = [
  HiOutlineAcademicCap,
  HiOutlineUserGroup,
  HiOutlineSparkles,
  HiOutlineHeart,
];

export default async function HomePage() {
  const [settings, focusAreas, books, stories, devotions, notices] = await Promise.all([
    getSiteSettings(),
    getFocusAreas(),
    getBooks(),
    getTestimonies(),
    getDevotions(0),
    getNotices(),
  ]);

  const photos = (width: number, height: number) => {
    const own = settings.heroImages
      .map((image) => imageUrl(image, width, height))
      .filter((url): url is string => Boolean(url));
    return own.length ? own : ["/images/school_visit.jpeg"];
  };
  const square = photos(800, 800);
  const pick = (i: number) => square[i % square.length];
  const missionPhoto = imageUrl(settings.missionVisionPhoto, 1000, 800) ?? pick(3);
  const missionVideo = settings.missionVisionVideo?.asset?.url;

  const paths = [
    {
      title: "Programs",
      text: "School missions, church mentorship, habit change and one-on-one discipleship. Find the one that fits you.",
      href: "/programs",
      label: "See programs",
      photo: pick(0),
    },
    {
      title: "Partner with us",
      text: "Invite us to your school, church or community, or volunteer as a mentor and walk with a young person.",
      href: "/contact",
      label: "Get in touch",
      photo: pick(1),
    },
    {
      title: "Books and shop",
      text: "Read our books online or offline in the app, and wear the message with Belt of Truth products.",
      href: "/shop",
      label: "Visit the shop",
      photo: pick(2),
    },
  ];

  return (
    <>
      <HeroSlider photos={photos(1920, 1200)} />

      {/* Moving strip */}
      <div className="group overflow-hidden bg-gold-500 py-4 text-navy-950">
        <div className="flex w-max animate-marquee group-hover:[animation-play-state:paused]">
          {[0, 1].map((copy) => (
            <ul key={copy} aria-hidden={copy === 1} className="flex shrink-0">
              {["Truth", "Purpose", "Purity", "Accountability", "Discipleship", "Compassion", "Transformation", "Ephesians 6:14"].map(
                (word) => (
                  <li key={word} className="flex items-center font-display text-xl font-bold">
                    <span className="px-8">{word}</span>
                    <span aria-hidden>✦</span>
                  </li>
                )
              )}
            </ul>
          ))}
        </div>
      </div>

      {notices.length > 0 && (
        <section className="bg-white px-5 py-16">
          <SectionHeading title="What's new" className="mb-10" />
          <div className="mx-auto max-w-4xl space-y-7">
            {notices.slice(0, 2).map((notice) => (
              <NoticeCard key={notice._id} notice={notice} />
            ))}
          </div>
          {notices.length > 2 && (
            <p className="mt-9 text-center">
              <Button href="/notices" variant="navy">
                See all notifications
              </Button>
            </p>
          )}
        </section>
      )}

      {/* Impact */}
      <section className="relative isolate px-5 py-20">
        <div className="dotted absolute inset-0 -z-10 opacity-70 [mask-image:radial-gradient(ellipse_55%_65%_at_center,black,transparent)]" />
        <SectionHeading title="Action to impact" />
        <div className="mx-auto mt-12 grid max-w-6xl grid-cols-[repeat(auto-fit,minmax(230px,1fr))] gap-6">
          {settings.heroStats.map((stat, i) => {
            const Icon = STAT_ICONS[i % STAT_ICONS.length];
            return (
              <div
                key={stat.label}
                data-reveal="zoom"
                style={{ "--delay": `${i * 120}ms` } as React.CSSProperties}
              >
                <div className="glow-card notch group h-full bg-white p-8">
                  <Icon className="text-5xl text-gold-600 transition-transform duration-500 group-hover:-rotate-12 group-hover:scale-110" />
                  <p className="mt-4 font-display text-5xl font-bold text-navy-800">
                    <AnimatedCounter value={stat.number} />
                  </p>
                  <p className="mt-2 text-gray-700">{stat.label}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Three ways in */}
      <section className="px-5 pb-20">
        <SectionHeading
          title="Who we are"
          description="Belt of Truth Mentorship is a Christ-centred organisation that walks alongside young people, helping them break destructive habits, discover their God-given purpose, and live with integrity."
        />
        <div className="mx-auto mt-12 grid max-w-7xl gap-7 md:grid-cols-3">
          {paths.map((path, i) => (
            <div
              key={path.title}
              data-reveal
              style={{ "--delay": `${i * 120}ms` } as React.CSSProperties}
            >
              <Link
                href={path.href}
                className="glow-card notch group flex h-full flex-col bg-white text-center"
              >
                <Photo
                  src={path.photo}
                  alt=""
                  sizes="(min-width: 768px) 33vw, 100vw"
                  className="notch aspect-[5/4]"
                />
                <span className="flex flex-1 flex-col items-center p-8">
                  <span className="font-display text-2xl font-bold text-navy-950">{path.title}</span>
                  <span className="mt-3 leading-relaxed text-gray-700">{path.text}</span>
                  <span className="mt-auto pt-6">
                    <span className="inline-block border-2 border-navy-800 px-6 py-2.5 text-sm font-bold uppercase tracking-wide text-navy-800 transition-colors duration-300 group-hover:bg-navy-800 group-hover:text-white">
                      {path.label}
                    </span>
                  </span>
                </span>
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* Mission and vision */}
      <section className="bg-white px-5 py-20">
        <div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-2">
          <div data-reveal="left">
            <p className="text-sm font-semibold uppercase tracking-[2.5px] text-gold-700">
              Mission and vision
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold leading-tight text-navy-950 md:text-[42px]">
              Helping young people find their way back to truth
            </h2>
            <p className="mt-6 text-lg leading-relaxed text-gray-700">{MISSION_STATEMENT}</p>
            <p className="mt-4 border-l-4 border-gold-500 pl-5 leading-relaxed text-gray-700">
              {VISION_STATEMENT}
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Button href="/about" variant="navy">
                About us
              </Button>
              <Button href="/donate">Donate now</Button>
            </div>
          </div>
          <div data-reveal="right" className="notch group overflow-hidden shadow-2xl">
            {missionVideo ? (
              <video
                src={missionVideo}
                poster={missionPhoto}
                controls
                preload="none"
                playsInline
                className="aspect-[5/4] w-full bg-navy-950 object-cover"
              />
            ) : (
              <Photo
                src={missionPhoto}
                alt="Belt of Truth mentorship session"
                sizes="(min-width: 1024px) 50vw, 100vw"
                className="aspect-[5/4]"
              />
            )}
          </div>
        </div>
      </section>

      {/* Overlapping photos + approach */}
      <section className="relative isolate px-5 py-24">
        <div className="mx-auto grid max-w-7xl items-center gap-14 lg:grid-cols-2">
          <div className="relative mx-auto aspect-square w-full max-w-lg">
            <div className="dotted absolute inset-0 -z-10 rounded-full opacity-80 [mask-image:radial-gradient(circle,black_45%,transparent_72%)]" />
            <div data-reveal="zoom" className="group absolute inset-[14%]">
              <Photo src={pick(4)} alt="Students at a Belt of Truth session" sizes="400px" className="h-full rounded-full shadow-2xl" />
            </div>
            <div className="group absolute right-0 top-[10%] h-[34%] w-[34%] animate-float">
              <Photo src={pick(5)} alt="" sizes="180px" className="h-full rounded-full border-4 border-white shadow-xl" />
            </div>
            <div className="group absolute bottom-[8%] left-0 h-[28%] w-[28%] animate-float [animation-delay:-3s]">
              <Photo src={pick(6)} alt="" sizes="150px" className="h-full rounded-full border-4 border-white shadow-xl" />
            </div>
            <span className="absolute left-[12%] top-[18%] h-6 w-6 rounded-full bg-gold-500" />
            <span className="absolute bottom-[20%] right-[10%] h-5 w-5 rounded-full border-4 border-navy-800" />
          </div>
          <div data-reveal="right">
            <h2 className="font-display text-3xl font-bold leading-tight text-navy-950 md:text-[42px]">
              More than a one-time talk
            </h2>
            <ul className="mt-7 space-y-5">
              {MISSION_VISION_POINTS.map((point) => (
                <li key={point} className="flex gap-4 text-lg leading-relaxed text-gray-700">
                  <span aria-hidden className="mt-1 text-gold-600">✦</span>
                  {point}
                </li>
              ))}
            </ul>
            <Button href="/programs" className="mt-9">
              How we do it
            </Button>
          </div>
        </div>
      </section>

      {/* Focus areas */}
      <section className="px-5 pb-20">
        <div className="mx-auto max-w-7xl">
          <SectionHeading
            title="What we talk about"
            description="The things young people face but rarely get to discuss. Choose one."
            className="mb-10"
          />
          <FocusTabs
            tabs={focusAreas.map((area) => ({
              id: area._id,
              title: area.title,
              emoji: area.emoji,
              description: area.description ?? "",
              photo: imageUrl(area.image, 800, 900),
            }))}
          />
        </div>
      </section>

      {/* How it works */}
      <section className="bg-navy-800 px-5 py-20 text-white">
        <h2 data-reveal className="text-center font-display text-3xl font-bold md:text-[42px]">
          Getting started is simple
        </h2>
        <ol className="mx-auto mt-14 grid max-w-6xl gap-10 md:grid-cols-3">
          {HOW_IT_WORKS_STEPS.map((step, i) => (
            <li
              key={step.step}
              data-reveal
              style={{ "--delay": `${i * 150}ms` } as React.CSSProperties}
              className="group text-center"
            >
              <span className="notch mx-auto flex h-24 w-24 items-center justify-center bg-gold-500 font-display text-4xl font-bold text-navy-950 transition-transform duration-500 group-hover:rotate-6 group-hover:scale-110">
                {step.step}
              </span>
              <h3 className="mt-6 font-display text-2xl font-bold">{step.title}</h3>
              <p className="mx-auto mt-3 max-w-xs leading-relaxed text-white/85">{step.description}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Daily devotion + challenge */}
      <section className="bg-white px-5 py-20">
        <DailyDevotion {...devotions} />
        <div id="challenge" className="mx-auto mt-16 max-w-6xl">
          <TruthChallenge />
        </div>
      </section>

      {books.length > 0 && (
        <section className="px-5 py-20">
          <SectionHeading
            title="Read the book"
            description="Pay with M-Pesa and start reading in under a minute."
            className="mb-12"
          />
          <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-[repeat(auto-fit,minmax(480px,1fr))]">
            {books.slice(0, 2).map((book) => (
              <div key={book._id} data-reveal className="mx-auto w-full max-w-3xl">
                <BookCard book={toBookCard(book)} />
              </div>
            ))}
          </div>
        </section>
      )}

      {stories.length > 0 && (
        <section className="bg-white px-5 py-20">
          <SectionHeading title="Real stories" className="mb-12" />
          <div className="mx-auto grid max-w-7xl gap-7 md:grid-cols-3">
            {stories.slice(0, 3).map((story) => (
              <TestimonyCard key={story._id} testimony={story} />
            ))}
          </div>
        </section>
      )}

      <AskSection photo={pick(1)} email={settings.contactEmail} />
      <CTASection
        title="Help us reach the next school"
        description="Every gift puts mentors in front of students who need to hear the truth."
        buttonLabel="Donate now"
        buttonHref="/donate"
        secondaryLabel="Volunteer"
        secondaryHref="/contact"
      />
    </>
  );
}
