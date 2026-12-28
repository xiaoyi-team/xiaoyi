import { useEffect, useSyncExternalStore, type Ref } from "react";
import { Link } from "react-router";
import AnnouncementBoard from "./AnnouncementBoard";
import type { AnnouncementViewData } from "./announcementSample";
import backDoubleChevron from "../../assets/wish-box/back-double-chevron.svg";
import backTouch from "../../assets/wish-box/announcement-back-touch.svg";
import { sceneBackgrounds } from "../../lib/scene-backgrounds";
import { useSceneBackground } from "../../lib/useSceneBackground";
import SceneLoading from "../../components/SceneLoading";
import { useLoadingReturnFocus } from "../../lib/useLoadingReturnFocus";
import wishlandSign from "../../assets/wish-box/wishland-sign.png";
import announcementSign from "../../assets/wish-box/announcement-hint-sign.png";
import mobileHatchLeft from "../../assets/wish-box/mobile-wishland-hatch-left.svg";
import mobileHatchRight from "../../assets/wish-box/mobile-wishland-hatch-right.svg";
import mobileScript from "../../assets/wish-box/mobile-wishland-script.png";
import { WISH_BOX_TOUCH_MEDIA } from "./hooks/useWishBoxViewport";

const touchWordmarkMedia = window.matchMedia(WISH_BOX_TOUCH_MEDIA);

function subscribeToTouchWordmark(onChange: () => void) {
  touchWordmarkMedia.addEventListener("change", onChange);
  return () => touchWordmarkMedia.removeEventListener("change", onChange);
}

const isTouchWordmark = () => touchWordmarkMedia.matches;

type WishBoxHomeProps = {
  announcement: AnnouncementViewData | null;
  announcementStatus: "loading" | "error" | "ready";
  onOpenAnnouncement: () => void;
  announcementButtonRef: Ref<HTMLButtonElement>;
  onOpenTimeline: () => void;
  wishlandButtonRef: Ref<HTMLButtonElement>;
  onEntranceReady: () => void;
  inactive: boolean;
};

function WishBoxHome({
  announcement,
  announcementStatus,
  onOpenAnnouncement,
  announcementButtonRef,
  onOpenTimeline,
  wishlandButtonRef,
  onEntranceReady,
  inactive,
}: WishBoxHomeProps) {
  const showTouchWordmark = useSyncExternalStore(subscribeToTouchWordmark, isTouchWordmark);
  const { backgroundProps, entranceProps, pending } = useSceneBackground(sceneBackgrounds["/wish-box"]);
  const loading = pending && !inactive;
  const backRef = useLoadingReturnFocus(loading, ".wish-box-home-return");

  useEffect(() => {
    if (!pending && !inactive) onEntranceReady();
  }, [pending, inactive, onEntranceReady]);

  return (
    <section
      className="wish-box-home absolute inset-0 grid place-items-center"
      aria-label="心愿盒场景"
      inert={inactive}
      aria-hidden={inactive}
    >
      <div className="wish-box-home-slot relative">
        <div className="wish-box-home-canvas">
          <img
            {...backgroundProps}
            src={sceneBackgrounds["/wish-box"]}
            fetchPriority="high"
            alt=""
            aria-hidden="true"
            draggable={false}
            className="wish-box-home-background pointer-events-none absolute left-0 top-0 w-full object-contain"
          />

          <h1 {...entranceProps} className="wish-box-home-sign absolute">
            <button
              ref={wishlandButtonRef}
              type="button"
              onClick={onOpenTimeline}
              aria-label="进入时间轴"
              className="block h-full w-full cursor-pointer border-0 bg-transparent p-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4c392b]"
            >
              <img
                src={showTouchWordmark ? undefined : wishlandSign}
                alt="心愿盒 Wishland"
                className="wish-box-home-sign-image h-full w-full object-contain"
              />
              <span className="wish-box-home-wordmark" aria-hidden="true">
                <img
                  src={showTouchWordmark ? mobileHatchLeft : undefined}
                  alt=""
                  width={64}
                  height={10}
                  className="wish-box-home-wordmark-hatch-left"
                />
                <img
                  src={showTouchWordmark ? mobileHatchRight : undefined}
                  alt=""
                  width={64}
                  height={10}
                  className="wish-box-home-wordmark-hatch-right"
                />
                <img
                  src={showTouchWordmark ? mobileScript : undefined}
                  alt=""
                  width={62}
                  height={35}
                  className="wish-box-home-wordmark-script"
                />
                <span className="wish-box-home-wordmark-chinese">心愿盒</span>
                <span className="wish-box-home-wordmark-rule" />
                <span className="wish-box-home-wordmark-english">Wishland</span>
              </span>
            </button>
          </h1>

          <div {...entranceProps} className="wish-box-home-announcement-sign" aria-hidden="true">
            <img src={announcementSign} alt="" draggable={false} />
            <span>点击下方查看最新公告</span>
          </div>

          <div {...entranceProps} className="wish-box-home-announcement absolute">
            <div
              aria-hidden="true"
              className="wish-box-home-announcement-preview pointer-events-none absolute left-0 top-0 aspect-video"
              style={{
                width: "113.52657%",
                transform: "perspective(90cqw) rotateY(15deg) scaleY(0.80227748)",
                transformOrigin: "top left",
              }}
            >
              {announcement ? <AnnouncementBoard data={announcement} /> : null}
            </div>
            <button
              ref={announcementButtonRef}
              type="button"
              onClick={onOpenAnnouncement}
              aria-label={announcement
                ? `查看${announcement.title}详情`
                : announcementStatus === "loading"
                  ? "公告加载中，打开查看状态"
                  : "公告加载失败，打开重试"}
              className="absolute inset-0 focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4c392b]"
            />
          </div>
        </div>

        {!inactive ? (
          <Link data-return-feedback
            data-scene-hidden={pending || undefined}
            inert={pending || undefined}
            to="/home"
            aria-label="返回首页"
            className="wish-box-home-return absolute focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            style={{
              left: "var(--wish-box-home-return-left, 3.4375%)",
              top: "var(--wish-box-home-return-top, 2.12962963%)",
              width: "var(--wish-box-home-return-width, 8.85416667%)",
              height: "var(--wish-box-home-return-height, 6.85185185%)",
              borderRadius: "var(--wish-box-home-return-radius, 1.14583cqw)",
            }}
          >
            <picture
              className="absolute"
              style={{
                left: "var(--wish-box-home-return-icon-left, 4.11765%)",
                top: "var(--wish-box-home-return-content-top, 6.75676%)",
                width: "var(--wish-box-home-return-icon-width, 43.52941%)",
                height: "var(--wish-box-home-return-content-height, 86.48649%)",
              }}
            >
              <source media={WISH_BOX_TOUCH_MEDIA} srcSet={backTouch} />
              <img src={backDoubleChevron} alt="" aria-hidden="true" className="h-full w-full" />
            </picture>
            <span
              className="absolute text-white"
              style={{
                left: "var(--wish-box-home-return-text-left, 52.35294%)",
                top: "var(--wish-box-home-return-content-top, 20.27027%)",
                width: "var(--wish-box-home-return-text-width, 35.29412%)",
                height: "var(--wish-box-home-return-content-height, 58.10811%)",
                fontFamily: '"Noto Serif SC", serif',
                fontSize: "var(--wish-box-home-return-font-size, 1.5625cqw)",
                lineHeight: "var(--wish-box-home-return-line-height, 1.43333)",
                letterSpacing: 0,
              }}
            >
              返回
            </span>
          </Link>
        ) : null}
        {loading && <SceneLoading backRef={backRef} />}
      </div>
    </section>
  );
}

export default WishBoxHome;
