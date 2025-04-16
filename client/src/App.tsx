import { Switch, Route } from "wouter";
import NotFound from "@/pages/not-found";
import Home from "@/pages/Home";
import Lesson from "@/pages/Lesson";
import MusicBackground from "@/components/layout/MusicBackground";
import { WalletModal } from "@/components/wallet/WalletModal";
import { useEffect } from "react";
import { useMobile } from "@/hooks/use-mobile";
import { WalletProvider } from "@/contexts/WalletContext";
import { LessonProvider } from "@/contexts/LessonContext";
import { AudioProvider } from "@/contexts/AudioContext";

// Main router component
function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/lesson/:id" component={Lesson} />
      <Route component={NotFound} />
    </Switch>
  );
}

// The main App component that provides all context providers
function App() {
  const isMobile = useMobile();

  // Set viewport height for mobile devices to handle address bar
  useEffect(() => {
    if (isMobile) {
      const setVh = () => {
        const vh = window.innerHeight * 0.01;
        document.documentElement.style.setProperty('--vh', `${vh}px`);
      };
      setVh();
      window.addEventListener('resize', setVh);
      return () => window.removeEventListener('resize', setVh);
    }
  }, [isMobile]);

  // Wrap all providers in the correct order
  return (
    <WalletProvider>
      <LessonProvider>
        <AudioProvider>
          <div className="relative min-h-screen">
            <MusicBackground />
            <Router />
            <WalletModal />
          </div>
        </AudioProvider>
      </LessonProvider>
    </WalletProvider>
  );
}

export default App;
