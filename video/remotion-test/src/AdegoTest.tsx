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
// 슬로건: 지하철 타고, 어데GO!
// 0~3초 훅 / 3~7초 핵심(숫자 카운트업 → 해결) / 7~10초 아웃트로
// 숫자 출처: sunghan/reports/evidence.md 39번 · 2025 부산 방문 관광객 실태조사(2025년 7~12월)
//   표4-18 외국인 1,200명 중 지하철 이용 59.3%(복수응답) · 원문 확인
// 해결 문구 근거: 앱 환승 안내 버튼 「타고 · 내리고 · 갈아타는 법 보기」(4개 언어)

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

  // 3~5초: 0 → 59.3 카운트업 (소수 한 자리)
  const count = interpolate(frame, [96, 138], [0, 59.3], clamp).toFixed(1);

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
              <Line size={64} weight={400} y={rise(frame, 0)}>부산역에 내렸어요.</Line>
              <Line size={96} y={rise(frame, 8)}>지하철,</Line>
              <Line size={96} y={rise(frame, 16)}>어떻게 타요?</Line>
            </div>
          )}

          {/* 3~5초 핵심 숫자 */}
          {frame >= 90 && frame < 150 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, opacity: stat }}>
              <Line size={56} weight={400}>부산 온 외국인 관광객</Line>
              <Line size={56} weight={400}>1,200명 중</Line>
              <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'baseline', gap: 12 }}>
                <Line size={200} color={colors.accent}>{count}</Line>
                <Line size={88}>%</Line>
              </div>
              <Line size={68}>지하철을 탔어요</Line>
              <Line size={30} weight={400}>
                2025 부산 방문 관광객 실태조사 · 복수응답
              </Line>
            </div>
          )}

          {/* 5~7초 해결 */}
          {frame >= 150 && frame < 210 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18, opacity: solve }}>
              <Line size={64} weight={400} y={rise(frame, 150)}>처음 타도 괜찮아요</Line>
              <Line size={96} y={rise(frame, 158)}>타고 · 내리고 ·</Line>
              <Line size={96} y={rise(frame, 166)}>갈아타는 법까지</Line>
              <Line size={40} weight={400} y={rise(frame, 174)}>한국어 · English · 中文 · 日本語</Line>
            </div>
          )}

          {/* 7~10초 아웃트로 */}
          {frame >= 210 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 24, opacity: outro }}>
              <Line size={88} y={rise(frame, 212)}>지하철 타고,</Line>
              <Line size={150} y={rise(frame, 220)} family={`${fonts.title.replace(', sans-serif', '')}, ${subtitleFont}`}>
                어데GO!
              </Line>
              <div style={{ height: 20, width: `${bandWidth}%`, backgroundColor: colors.primary, borderRadius: 10 }} />
              <Line size={44} weight={400} y={rise(frame, 232)}>부산 여행 길 안내</Line>
            </div>
          )}
        </div>
      </div>
    </AbsoluteFill>
  );
};
