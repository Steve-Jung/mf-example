'use client';
import { MainBannerCarousel } from './sections/MainBannerCarousel';
import { FavoriteType1ItemsFeed } from './sections/FavoriteType1ItemsFeed';
import { NewsFadeInItem } from './ui/NewsFadeIn';
import { NewsFadeInStyle } from './ui/NewsFadeIn';
import { useNewsEnter } from './ui/NewsFadeIn';
import { useRefreshOnDetailClose } from './api/useRefreshOnDetailClose';

/**
 * 새소식(피드형) 메인 화면 — Figma node 1233:37276
 * 상단 탭바·공지 배너·중요알림 모듈은 시안에서 visible=false라 제외.
 */
export function NewsScreen() {
  const enter = useNewsEnter();

  useRefreshOnDetailClose();

  const sections = [
    <MainBannerCarousel key="main-banner" />,
    <FavoriteType1ItemsFeed key="favorite-ships" />,
  ];

  return (
    <div className="flex flex-col gap-6 pb-8 pt-[6px] font-pretendard">
      <NewsFadeInStyle />
      {sections.map((section, index) => (
        <NewsFadeInItem key={section.key} index={index} enter={enter}>
          {section}
        </NewsFadeInItem>
      ))}
    </div>
  );
}

export default NewsScreen;
