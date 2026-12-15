import Image from "next/image";
import { SectionHeading } from "@/components/SectionHeading";
import { Reveal } from "@/components/Reveal";
import { Icon } from "@/components/Icon";
import { JournalCarousel } from "@/components/JournalCarousel";
import { Carousel } from "@/components/Carousel";
import { Motorcycle360 } from "@/components/Motorcycle360";
import { LazyDaytona660ThreeModel } from "@/components/LazyDaytona660ThreeModel";
import { DreamGarageGallery } from "@/components/DreamGarageGallery";
import { MemoryGallery } from "@/components/MemoryGallery";
import { GarageOwnership } from "@/components/GarageOwnership";
import { garageOwnership } from "@/data/garage";
import { interestMemories, interests } from "@/data/interests";
import {
  cbr1000rrGallery,
  daytonaGallery,
  daytona660360Frames,
  dreamGarage,
  gsxr150Gallery,
  mantouJournal,
  merlotJournal,
  poolGallery,
  poolJournal,
  poolWordmark,
  r3Gallery,
  r3Wordmark,
  r3Journal,
  r3Modifications,
  tofuJournal,
  tofuWordmark,
} from "@/data/motorcycles";

export function LifeInterests() {
  return (
    <section id="life" className="scroll-mt-28 border-t border-ink-600/60 py-24 sm:py-32">
      <div className="container-x">
        <SectionHeading
          eyebrow="05 / Life & Interests"
          title="生活與興趣"
          description="工作之外，重機、電腦與影像也一起構成我累積生活感與工具感的方式。"
        />

        {/* 興趣分類卡片；重機為重點，視覺上稍微突出 */}
        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {interests.map((interest, i) => (
            <Reveal
              key={interest.title}
              delay={(i % 4) * 60}
              className={interest.featured ? "sm:col-span-2 lg:col-span-2" : ""}
            >
              <article
                className={`group flex h-full flex-col rounded-md border p-6 transition-colors ${
                  interest.featured
                    ? "border-merlot-400/50 bg-ink-800/60 hover:border-merlot-400"
                    : "border-ink-600 bg-ink-800/40 hover:border-steel-600"
                }`}
              >
                <div className="flex items-center gap-2">
                  <Icon name={interest.icon} className="h-6 w-6 text-merlot-300" />
                  {interest.featured ? (
                    <span className="rounded-sm border border-merlot-400/50 px-1.5 py-0.5 font-mono text-[10px] tracking-label text-merlot-300">
                      重點
                    </span>
                  ) : null}
                </div>
                <h3 className="mt-4 text-base font-semibold text-steel-100">
                  {interest.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-steel-400">
                  {interest.description}
                </p>
              </article>
            </Reveal>
          ))}
        </div>

        <div className="mt-14 border-t border-ink-600/60 pt-12">
          {interestMemories.map((memory) => (
            <Reveal key={memory.src}>
              <article className="grid items-center gap-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(18rem,0.8fr)]">
                <MemoryGallery slides={memory.slides ?? [memory]} />

                <div className="border-l border-ink-600/70 pl-5 lg:pl-7">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                    {"date" in memory && memory.date ? (
                      <time
                        dateTime={memory.date.replaceAll("/", "-")}
                        className="font-mono text-[10px] text-merlot-300"
                      >
                        {memory.date}
                      </time>
                    ) : null}
                    <span className="font-mono text-[10px] text-steel-500">
                      {memory.eyebrow}
                    </span>
                  </div>
                  <h3 className="text-gold-glow mt-4 text-xl font-semibold leading-relaxed sm:text-2xl">
                    {memory.title}
                  </h3>
                  <p className="prose-hover-gold mt-3 max-w-lg text-sm leading-7 text-steel-300/90">
                    {memory.description}
                  </p>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </div>

      {/* 重機重點：車庫全寬相簿 */}
      <div id="garage" className="mt-20 scroll-mt-28 border-t border-ink-600/60 pt-16">
        <div className="container-x">
          <Reveal>
            <p className="eyebrow">
              <span className="h-px w-6 bg-merlot-500" aria-hidden />
              Garage · 我的車庫
            </p>
            <h2 className="text-gold-glow mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
              車庫
            </h2>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-steel-400">
              現役、歷代與夢想中的車 —— 一台一台記錄下來。
            </p>
          </Reveal>
        </div>

        <div className="container-x mt-14">
          <Reveal>
            <div className="garage-section-heading">
              <span className="garage-section-heading-en" aria-hidden>
                Garage Archive
              </span>
              <h3 className="garage-section-heading-zh">歷代車庫</h3>
              <span className="garage-section-heading-rule" aria-hidden />
              <GarageOwnership
                record={garageOwnership.archiveRange}
                showDays={false}
                className="garage-section-heading-period"
              />
            </div>
            <div className="mt-8 flex flex-wrap items-end justify-between gap-2">
              <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                <h3 className="garage-model-name">
                  2018 Suzuki GSX-R150
                </h3>
                <GarageOwnership
                  record={garageOwnership.pool}
                  className="font-mono text-[11px] text-steel-500/65"
                />
              </div>
              <p className="garage-vehicle-name">
                <Image {...poolWordmark} className="garage-name-pool" />
              </p>
            </div>
          </Reveal>
        </div>
        <Reveal className="mt-6">
          <Carousel slides={poolGallery} />
        </Reveal>

        <section
          id="pool-journal"
          aria-labelledby="pool-journal-title"
          className="container-x mt-16 scroll-mt-28"
        >
          <Reveal>
            <p className="eyebrow">
              <span className="h-px w-6 bg-merlot-500" aria-hidden />
              {poolJournal.eyebrow}
            </p>
            <h3 id="pool-journal-title" className="garage-model-name mt-4">
              {poolJournal.title}
            </h3>
            <div className="mt-8">
              <JournalCarousel items={poolJournal.items} />
            </div>
          </Reveal>
        </section>

        <div className="container-x mt-20">
          <Reveal>
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                <h3 className="garage-model-name">
                  2016 Yamaha YZF-R3
                </h3>
                <GarageOwnership
                  record={garageOwnership.r3}
                  className="font-mono text-[11px] text-steel-500/65"
                />
              </div>
              <p className="garage-vehicle-name ryuga-mist">
                <Image {...r3Wordmark} className="garage-name-ryuga" />
              </p>
            </div>
          </Reveal>
        </div>
        <Reveal className="mt-6">
          <Carousel slides={r3Gallery} />
        </Reveal>

        {/* RyuGa の生活手帖：換頁瀏覽 */}
        <div className="container-x mt-16">
          <Reveal>
            <p className="eyebrow">
              <span className="h-px w-6 bg-merlot-500" aria-hidden />
              RyuGa · Life Journal
            </p>
            <h3 className="garage-model-name mt-4">
              RyuGa の生活手帖
            </h3>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-steel-400">
              改裝、騎乘與最後道別的記錄。
            </p>
          </Reveal>
        </div>

        <div className="container-x mt-8">
          <Reveal>
            <JournalCarousel items={r3Journal} />
          </Reveal>
        </div>

        <section
          id="r3-modifications"
          aria-labelledby="r3-modifications-title"
          className="container-x mt-12 scroll-mt-28"
        >
          <Reveal>
            <h4
              id="r3-modifications-title"
              className="text-gold-glow text-xl font-semibold text-steel-100 sm:text-2xl"
            >
              {r3Modifications.title}
            </h4>
            <div className="mt-6">
              <JournalCarousel items={r3Modifications.videos} />
            </div>
          </Reveal>
        </section>

        <div className="container-x mt-20">
          <Reveal>
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                <h3 className="garage-model-name">
                  2024 Triumph Daytona 660
                </h3>
                <GarageOwnership
                  record={garageOwnership.merlot}
                  className="font-mono text-[11px] text-steel-500/65"
                />
              </div>
              <p className="garage-vehicle-name garage-name-merlot">
                Merlot
              </p>
            </div>
          </Reveal>
        </div>
        <Reveal className="mt-6">
          <Carousel slides={daytonaGallery} />
        </Reveal>

        <div id="daytona-360" className="container-x mt-16 scroll-mt-28">
          <Reveal>
            <p className="eyebrow">
              <span className="h-px w-6 bg-merlot-500" aria-hidden />
              Interactive View · Realtime 3D
            </p>
            <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
              <h3 className="garage-model-name">Merlot 3D</h3>
              <span className="font-mono text-[10px] uppercase tracking-label text-steel-500/70">
                Orbit · Zoom · Fullscreen
              </span>
            </div>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-steel-400">
              依多角度圖面建立的程序化模型；拖曳旋轉、滾輪縮放，自由查看車身結構。
            </p>
          </Reveal>

          <Reveal className="mt-8">
            <Motorcycle360
              frames={daytona660360Frames}
              alt="Triumph Daytona 660 實拍 360 度展示"
              crop
              focusCrop
              frameClipPath="inset(36% 18% 22% 25%)"
              imageScale={1.55}
              imageOffsetY="-2%"
            />

            <div id="daytona-3d" className="mt-12 scroll-mt-24 border-t border-ink-600/60 pt-10">
              <p className="eyebrow">
                <span className="h-px w-6 bg-merlot-500" aria-hidden />
                Procedural 3D Model
              </p>
              <h3 className="garage-model-name mt-4">Daytona 660 3D</h3>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-steel-400">
                拖曳旋轉車身，點選零件查看名稱。開啟爆炸圖，從不同角度查看 11 組零件的位置。
              </p>
              <div className="mt-8">
                <LazyDaytona660ThreeModel />
              </div>
            </div>
          </Reveal>
        </div>

        {/* Merlot 生活札記 大標 */}
        <div className="container-x mt-16">
          <Reveal>
            <p className="eyebrow">
              <span className="h-px w-6 bg-merlot-500" aria-hidden />
              Merlot · Life Journal
            </p>
            <h3 className="garage-model-name mt-4">
              Merlot の生活手帖
            </h3>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-steel-400">
              ツーリング、試乗レビュー、日常の映像記録。
            </p>
          </Reveal>
        </div>

        {/* Merlot の生活手帖：換頁瀏覽（一次一則，依日期排序） */}
        <div className="container-x mt-8">
          <Reveal>
            <JournalCarousel items={merlotJournal} />
          </Reveal>
        </div>

        <div className="container-x mt-24 border-t border-ink-600/60 pt-14">
          <Reveal>
            <div className="garage-section-heading">
              <span className="garage-section-heading-en" aria-hidden>
                Current Garage
              </span>
              <h3 className="garage-section-heading-zh">現役車庫</h3>
              <span className="garage-section-heading-rule" aria-hidden />
              <GarageOwnership
                record={garageOwnership.tofu}
                showDays={false}
                className="garage-section-heading-period"
              />
            </div>
            <div className="mt-8 flex flex-wrap items-end justify-between gap-2">
              <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                <h3 className="garage-model-name">
                  2020 Suzuki GSX-R150
                </h3>
                <GarageOwnership
                  record={garageOwnership.tofu}
                  className="font-mono text-[11px] text-steel-500/65"
                />
              </div>
              <p className="garage-vehicle-name">
                <Image {...tofuWordmark} className="garage-name-tofu" />
              </p>
            </div>
          </Reveal>
        </div>
        <Reveal className="mt-6">
          <Carousel slides={gsxr150Gallery} />
        </Reveal>

        {/* 豆腐 生活手帖 大標 */}
        <div className="container-x mt-16">
          <Reveal>
            <p className="eyebrow">
              <span className="h-px w-6 bg-merlot-500" aria-hidden />
              {tofuWordmark.alt} · Life Journal
            </p>
            <h3 className="garage-model-name mt-4">
              {tofuWordmark.alt} の生活手帖
            </h3>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-steel-400">
              日常とカスタムの記録。
            </p>
          </Reveal>
        </div>

        {/* 豆腐 の生活手帖：換頁瀏覽 */}
        <div className="container-x mt-8">
          <Reveal>
            <JournalCarousel items={tofuJournal} />
          </Reveal>
        </div>

        <div className="container-x mt-20">
          <Reveal>
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                <h3 className="garage-model-name">
                  2016 Honda CBR1000RR Fire Blade SC59
                </h3>
                <GarageOwnership
                  record={garageOwnership.mantou}
                  className="font-mono text-[11px] text-steel-500/65"
                />
              </div>
              <p className="garage-vehicle-name garage-name-mantou">饅頭</p>
            </div>
          </Reveal>
        </div>
        <Reveal className="mt-6">
          <Carousel slides={cbr1000rrGallery} />
        </Reveal>

        {/* 饅頭 生活手帖 大標 */}
        <div className="container-x mt-16">
          <Reveal>
            <p className="eyebrow">
              <span className="h-px w-6 bg-merlot-500" aria-hidden />
              饅頭 · Life Journal
            </p>
            <h3 className="garage-model-name mt-4">饅頭 の生活手帖</h3>
          </Reveal>
        </div>

        {/* 饅頭 の生活手帖：換頁瀏覽 */}
        <div className="container-x mt-8">
          <Reveal>
            <JournalCarousel items={mantouJournal} />
          </Reveal>
        </div>

        <div className="container-x mt-24 border-t border-ink-600/60 pt-14">
          <Reveal>
            <p className="eyebrow">
              <span className="h-px w-6 bg-merlot-500" aria-hidden />
              夢想車庫 · Dream Garage
            </p>
          </Reveal>

          <div className="mt-8 grid gap-8 lg:grid-cols-2">
            {dreamGarage.map((motorcycle, index) => (
              <Reveal key={motorcycle.model} delay={index * 80}>
                <article className="flex h-full flex-col gap-6">
                  <h3 className="garage-model-name">{motorcycle.model}</h3>
                  <div className="mt-auto">
                    {motorcycle.frames && motorcycle.imageAlt ? (
                      <Motorcycle360
                        frames={motorcycle.frames}
                        alt={motorcycle.imageAlt}
                        backgroundImage={motorcycle.viewerBackground}
                      />
                    ) : motorcycle.gallery ? (
                      <DreamGarageGallery
                        slides={motorcycle.gallery}
                        initialIndex={motorcycle.initialIndex}
                      />
                    ) : (
                      <div className="blueprint-grid flex aspect-[4/3] items-center justify-center border border-ink-600/30 bg-ink-900/35 [mask-image:radial-gradient(ellipse_96%_92%_at_center,black_64%,transparent_100%)] sm:aspect-[16/11]">
                        <p className="font-mono text-xs uppercase tracking-label text-steel-500">
                          圖片待補 · Image Pending
                        </p>
                      </div>
                    )}
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
