import { useCallback, useEffect, useRef } from 'react';
import { analyticsClient } from './analytics/AnalyticsClient';
import { audioManager } from './audio/AudioManager';
import { CareerScreen } from './components/CareerScreen';
import { ChallengesScreen } from './components/ChallengesScreen';
import { CreditsModal } from './components/CreditsModal';
import { GameCanvas } from './components/GameCanvas';
import { GameOverScreen } from './components/GameOverScreen';
import { GameplayHUD } from './components/GameplayHUD';
import { GarageScreen } from './components/GarageScreen';
import { HorizonRivalsScreen } from './components/HorizonRivalsScreen';
import { HowToPlayScreen } from './components/HowToPlayScreen';
import { LoadingScreen } from './components/LoadingScreen';
import { MainMenu } from './components/MainMenu';
import { MissionsModal } from './components/MissionsModal';
import { MobileControls } from './components/MobileControls';
import { ModeSelectScreen } from './components/ModeSelectScreen';
import { PauseModal } from './components/PauseModal';
import { OrientationModal } from './components/OrientationModal';
import { RivalResultsModal } from './components/RivalResultsModal';
import { SettingsScreen } from './components/SettingsScreen';
import { AboutPage } from './components/site/AboutPage';
import { ContactPage } from './components/site/ContactPage';
import { LandingPage } from './components/site/LandingPage';
import { LegalPage } from './components/site/LegalPage';
import { StatisticsScreen } from './components/StatisticsScreen';
import { WelcomeModal } from './components/WelcomeModal';
import { WorldMapModal } from './components/WorldMapModal';
import { GameEngine } from './engine/GameEngine';
import { ControlInput } from './engine/VehiclePhysics';
import { useGameStore } from './state/useGameStore';

export function App() {
  const siteRoute = useGameStore((s) => s.siteRoute);
  const syncRouteFromBrowser = useGameStore((s) => s.syncRouteFromBrowser);
  const screen = useGameStore((s) => s.screen);
  const runActive = useGameStore((s) => s.runActive);
  const lastRunSummary = useGameStore((s) => s.lastRunSummary);
  const lastRivalResults = useGameStore((s) => s.lastRivalResults);
  const audioSettings = useGameStore((s) => s.save.settings);

  const engineRef = useRef<GameEngine | null>(null);

  const handleEngineReady = useCallback((engine: GameEngine) => {
    engineRef.current = engine;
  }, []);

  const handleTouchInput = useCallback((partial: Partial<ControlInput>) => {
    audioManager.unlock();
    engineRef.current?.setTouchInput(partial);
  }, []);

  const handleCycleCamera = useCallback(() => {
    engineRef.current?.cycleCameraMode();
  }, []);

  useEffect(() => {
    analyticsClient.init();
    const initialProfile = useGameStore.getState().save.profile;
    if (initialProfile.analyticsConsent === 'accepted' && initialProfile.driverName.trim()) {
      analyticsClient.onConsentGranted();
    }
    window.addEventListener('popstate', syncRouteFromBrowser);
    return () => {
      window.removeEventListener('popstate', syncRouteFromBrowser);
    };
  }, [syncRouteFromBrowser]);

  useEffect(() => {
    audioManager.syncSettings({
      masterVolume: audioSettings.masterVolume,
      engineVolume: audioSettings.engineVolume ?? 0.85,
      ambientVolume: audioSettings.ambientVolume ?? 0.7,
      musicVolume: audioSettings.musicVolume,
      sfxVolume: audioSettings.sfxVolume,
      muted: audioSettings.muted,
    });
  }, [
    audioSettings.masterVolume,
    audioSettings.engineVolume,
    audioSettings.ambientVolume,
    audioSettings.musicVolume,
    audioSettings.sfxVolume,
    audioSettings.muted,
  ]);

  const isGameRoute = siteRoute === '/play';

  if (!isGameRoute) {
    return (
      <>
        {(siteRoute === '/' || siteRoute === '/website') && <LandingPage />}
        {siteRoute === '/about' && <AboutPage />}
        {siteRoute === '/contact' && <ContactPage />}
        {siteRoute === '/privacy' && <LegalPage kind="privacy" />}
        {siteRoute === '/terms' && <LegalPage kind="terms" />}
        {siteRoute === '/accessibility' && <LegalPage kind="accessibility" />}
      </>
    );
  }

  return (
    <div
      className="ec-game-shell"
      style={{ position: 'fixed', inset: 0, width: '100dvw', height: '100dvh', overflow: 'hidden' }}
    >
      <GameCanvas onEngineReady={handleEngineReady} />

      {screen === 'loading' && <LoadingScreen />}
      {screen === 'menu' && <MainMenu />}
      {screen === 'career' && <CareerScreen />}
      {screen === 'rivals' && <HorizonRivalsScreen />}
      {screen === 'modes' && <ModeSelectScreen />}
      {(screen === 'garage' || screen === 'showroom') && <GarageScreen />}
      {screen === 'challenges' && <ChallengesScreen />}
      {(screen === 'statistics' || screen === 'leaderboard') && <StatisticsScreen />}
      {screen === 'settings' && <SettingsScreen />}
      {screen === 'howtoplay' && <HowToPlayScreen />}

      {screen === 'playing' && runActive && (
        <>
          <GameplayHUD onCycleCamera={handleCycleCamera} />
          <MobileControls onTouchInput={handleTouchInput} />
          <PauseModal />
        </>
      )}

      {screen === 'playing' && !runActive && lastRivalResults && <RivalResultsModal />}
      {screen === 'playing' && !runActive && !lastRivalResults && lastRunSummary && <GameOverScreen />}

      <WorldMapModal />
      <MissionsModal />
      <CreditsModal />
      <WelcomeModal />
      <OrientationModal />
    </div>
  );
}

export default App;
