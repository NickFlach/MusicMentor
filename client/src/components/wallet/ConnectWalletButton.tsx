import { useWallet } from "@/contexts/WalletContext";
import { Button } from "@/components/ui/button";
import { Wallet, LogOut } from "lucide-react";

export function ConnectWalletButton() {
  const { isWalletConnected, walletAddress, openWalletModal, disconnectWallet } = useWallet();
  
  // Format wallet address for display
  const formattedAddress = walletAddress 
    ? `${walletAddress.substring(0, 6)}...${walletAddress.substring(walletAddress.length - 4)}`
    : '';
  
  return (
    <>
      {isWalletConnected ? (
        <div className="flex items-center gap-2">
          <span className="hidden sm:inline text-sm text-secondary-light">
            {formattedAddress}
          </span>
          <Button
            variant="outline"
            size="sm"
            className="flex items-center gap-1 border-secondary/30 hover:border-secondary/50"
            onClick={disconnectWallet}
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">Disconnect</span>
          </Button>
        </div>
      ) : (
        <Button
          variant="outline"
          size="sm"
          className="flex items-center gap-2 border-secondary/30 hover:border-secondary/50"
          onClick={openWalletModal}
        >
          <Wallet className="h-4 w-4" />
          <span>Connect Wallet</span>
        </Button>
      )}
    </>
  );
}
