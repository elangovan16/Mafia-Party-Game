import { useEffect, useState } from 'react';
import { AdminPanel } from '@/admin/AdminPanel';
import { Modal } from '@/components/Modal';
import { Particles } from '@/components/Particles';
import { ThemeToggle } from '@/components/ThemeToggle';
import { ToastContainer } from '@/components/ToastContainer';
import { GameProvider } from '@/context/GameContext';
import { UIProvider } from '@/context/UIContext';
import { DawnScreen } from '@/screens/DawnScreen';
import { DayScreen } from '@/screens/DayScreen';
import { EliminationScreen } from '@/screens/EliminationScreen';
import { HomeScreen } from '@/screens/HomeScreen';
import { JoinScreen } from '@/screens/JoinScreen';
import { LoadingScreen } from '@/screens/LoadingScreen';
import { LobbyScreen } from '@/screens/LobbyScreen';
import { LocalSetupScreen } from '@/screens/LocalSetupScreen';
import { NightScreen } from '@/screens/NightScreen';
import { RoleCoverScreen } from '@/screens/RoleCoverScreen';
import { RoleRevealScreen } from '@/screens/RoleRevealScreen';
import { RulesScreen } from '@/screens/RulesScreen';
import { SetupScreen } from '@/screens/SetupScreen';
import { VoteScreen } from '@/screens/VoteScreen';
import { WinScreen } from '@/screens/WinScreen';

export function App() {
  const [isAdminRoute, setIsAdminRoute] = useState(
    () => window.location.hash === '#/admin'
  );

  useEffect(() => {
    const onHash = () => setIsAdminRoute(window.location.hash === '#/admin');
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const openAdmin = () => {
    window.location.hash = '#/admin';
    setIsAdminRoute(true);
  };

  const closeAdmin = () => {
    window.location.hash = '';
    setIsAdminRoute(false);
  };

  return (
    <UIProvider>
      <GameProvider>
        {isAdminRoute ? (
          <AdminPanel onBackToGame={closeAdmin} />
        ) : (
          <>
            <Particles />
            <ThemeToggle />
            <LoadingScreen />
            <HomeScreen />
            <LocalSetupScreen />
            <RoleCoverScreen />
            <SetupScreen />
            <JoinScreen />
            <LobbyScreen />
            <RoleRevealScreen />
            <NightScreen />
            <DawnScreen />
            <DayScreen />
            <VoteScreen />
            <EliminationScreen />
            <WinScreen />
            <RulesScreen />
          </>
        )}
        <ToastContainer />
        <Modal />
      </GameProvider>
    </UIProvider>
  );
}
