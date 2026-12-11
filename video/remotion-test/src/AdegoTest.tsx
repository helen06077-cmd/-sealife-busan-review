import React from 'react';
import {
  AbsoluteFill,
  OffthreadVideo,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
} from 'remotion';
import { colors, fonts, safe, scrim, subtitleFont } from './theme';

// 어데GO 10초 세로 쇼츠
// 0~3초 훅 / 3~7초 핵심(숫자 카운트업 → 해결) / 7~10초 아웃트로
// 숫자 출처: pitch/script.md 2장 · inputs/team_reviews.csv (씨라이프 부산아쿠아리움 카카오맵 리뷰 98건, 2026-11-16 수집)

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

// 구간 안에서 부드럽게 들어오고 나가는 투명도
const fadeInOut = (frame: number, start: number, end: number, fade = 10) =>
  interpolate(frame, [start, start + fade, end - fade, end], [0, 1, 1, 0], clamp);

const rise = (frame: number, start: number) =>
  interpolate(frame, [start, start + 14], [36, 0], clamp);

// 배경: 팀 쇼츠 티저(v51)의 휴대폰 화면 부분을 확대해 영상 안 제목·말풍선 글씨를 화면 밖으로 밀어냄
const Background: React.FC<{ trimBefore: number }> = ({ trimBefore }) => {
  const frame = useCurrentFrame();
  const zoom = interpolate(frame, [0, 150], [1.42, 1.5], clamp);
  return (
    <AbsoluteFill style={{ backgroundColor: colors.background, overflow: 'hidden' }}>
      <OffthreadVideo
        src={staticFile('teaser-v51-shorts.mp4')}
        trimBefore={trimBefore}
        muted
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          transform: `scale(${zoom})`,
          transformOrigin: '50% 46%',
        }}
      />
    </AbsoluteFill>
  );
};

const Line: React.FC<{
  children: React.ReactNode;
  size: number;
  weight?: number;
  color?: string;
  family?: string;
  y?: number;
}> = ({ children, size, weight = 700, color = colors.background, family = subtitleFont, y = 0 }) => (
  <div
    style={{
      fontFamily: family,
      fontSize: size,
      fontWeight: weight,
      color,
      lineHeight: 1.25,
      letterSpacing: '-0.02em',
      wordBreak: 'keep-all',
      transform: `translateY(${y}px)`,
    }}
  >
    {children}
  </div>
);

export const AdegoTest: React.FC = () => {
  const frame = useCurrentFrame();

  // 3~5초: 0 → 14 카운트업
  const count = Math.round(interpolate(frame, [96, 138], [0, 14], clamp));

  const hook = fadeInOut(frame, 0, 90);
  const stat = fadeInOut(frame, 90, 150);
  const solve = fadeInOut(frame, 150, 210);
  const outro = interpolate(frame, [210, 222], [0, 1], clamp);
  const bandWidth = interpolate(frame, [216, 246], [0, 100], clamp);

  return (
    <AbsoluteFill>
      {/* 배경 두 컷: 시작 화면 → 고르기 화면 */}
      <Sequence durationInFrames={150}>
        <Background trimBefore={30} />
      </Sequence>
      <Sequence from={150} durationInFrames={150}>
        <Background trimBefore={240} />
      </Sequence>

      {/* 화면 전체 scrim */}
      <AbsoluteFill style={{ backgroundColor: `rgba(${scrim.color}, ${scrim.full})` }} />

      {/* Safe Zone 안쪽만 쓰는 자막 영역 */}
      <div
        style={{
          position: 'absolute',
          top: safe.top,
          bottom: safe.bottom,
          left: safe.left,
          right: safe.right,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'flex-start',
        }}
      >
        <div
          style={{
            position: 'relative',
            width: '100%',
            minHeight: 560,
            padding: '56px 52px',
            borderRadius: 40,
            boxSizing: 'border-box',
            backgroundColor: `rgba(${scrim.color}, ${scrim.panel})`,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
          }}
        >
          {/* 0~3초 훅 */}
          {frame < 90 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18, opacity: hook }}>
              <Line size={64} weight={400} y={rise(frame, 0)}>부산 여행,</Line>
              <Line size={96} y={rise(frame, 8)}>차 없이</Line>
              <Line size={96} y={rise(frame, 16)}>어디 가지?</Line>
            </div>
          )}

          {/* 3~5초 핵심 숫자 */}
          {frame >= 90 && frame < 150 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, opacity: stat }}>
              <Line size={56} weight={400}>아쿠아리움 리뷰 98건 중</Line>
              <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'baseline', gap: 12 }}>
                <Line size={220} color={colors.accent}>{count}</Line>
                <Line size={88}>건</Line>
              </div>
              <Line size={68}>주차가 불편했다는 리뷰</Line>
              <Line size={30} weight={400}>
                씨라이프 부산아쿠아리움 카카오맵 리뷰 · 2026-11-16 수집
              </Line>
            </div>
          )}

          {/* 5~7초 해결 */}
          {frame >= 150 && frame < 210 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18, opacity: solve }}>
              <Line size={64} weight={400} y={rise(frame, 150)}>네 가지만 고르면</Line>
              <Line size={96} y={rise(frame, 158)}>차 없이 가는</Line>
              <Line size={96} y={rise(frame, 166)}>구별 경로 완성</Line>
              <Line size={40} weight={400} y={rise(frame, 174)}>동행 · 기간 · 이동 방법 · 구</Line>
            </div>
          )}

          {/* 7~10초 아웃트로 */}
          {frame >= 210 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 24, opacity: outro }}>
              <Line size={150} family={`${fonts.title.replace(', sans-serif', '')}, ${subtitleFont}`}>
                어데GO
              </Line>
              <div style={{ height: 20, width: `${bandWidth}%`, backgroundColor: colors.primary, borderRadius: 10 }} />
              <Line size={60} y={rise(frame, 222)}>차 없이 다니는 부산,</Line>
              <Line size={60} y={rise(frame, 230)}>일정은 어데GO가 짜 줄게요</Line>
            </div>
          )}
        </div>
      </div>
    </AbsoluteFill>
  );
};
