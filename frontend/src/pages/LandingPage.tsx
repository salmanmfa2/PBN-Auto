import { LandingView } from '../features/landing/components/LandingView';
import type { LandingUiMode } from '../utils/landingUi';

export default function LandingPage({ mode = 'legacy' }: { mode?: LandingUiMode }) {
  return <LandingView mode={mode} />;
}
