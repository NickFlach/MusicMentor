import { useWallet } from "@/contexts/WalletContext";
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogClose
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { FaEthereum } from "react-icons/fa";
import { SiCoinbase } from "react-icons/si";
import { X, Wallet } from "lucide-react";

export function WalletModal() {
  const { isWalletModalOpen, closeWalletModal, connectWallet } = useWallet();
  
  const handleConnectWallet = async () => {
    const success = await connectWallet();
    if (success) {
      closeWalletModal();
    }
  };
  
  return (
    <Dialog open={isWalletModalOpen} onOpenChange={closeWalletModal}>
      <DialogContent className="bg-dark-light border border-primary/20 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-xl text-secondary-light">Connect Your Wallet</DialogTitle>
          <DialogDescription>
            Connect your cryptocurrency wallet to unlock all features and support Harmonia with tips.
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-3 my-4">
          <Button
            variant="outline"
            className="w-full p-6 justify-start hover:bg-dark-lighter border border-primary/20"
            onClick={handleConnectWallet}
          >
            <FaEthereum className="h-6 w-6 mr-3 text-secondary" />
            <span>MetaMask</span>
          </Button>
          
          <Button
            variant="outline"
            className="w-full p-6 justify-start hover:bg-dark-lighter border border-primary/20"
          >
            <Wallet className="h-6 w-6 mr-3 text-secondary" />
            <span>WalletConnect</span>
          </Button>
          
          <Button
            variant="outline"
            className="w-full p-6 justify-start hover:bg-dark-lighter border border-primary/20"
          >
            <SiCoinbase className="h-6 w-6 mr-3 text-yellow-500" />
            <span>Coinbase Wallet</span>
          </Button>
        </div>
        
        <p className="text-xs text-gray-400 text-center">
          By connecting your wallet, you agree to our Terms of Service and Privacy Policy.
        </p>
      </DialogContent>
    </Dialog>
  );
}
