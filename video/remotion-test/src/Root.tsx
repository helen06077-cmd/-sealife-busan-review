import { Composition } from 'remotion';
import { AdegoTest } from './AdegoTest';
import { video } from './theme';

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="AdegoTest"
      component={AdegoTest}
      width={video.width}
      height={video.height}
      fps={video.fps}
      durationInFrames={video.durationInFrames}
    />
  );
};
