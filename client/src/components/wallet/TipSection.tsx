import { useState } from "react";
import { useWallet } from "@/contexts/WalletContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter
} from "@/components/ui/dialog";
import { Coins, ExternalLink, MoreHorizontal } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function TipSection() {
  const { isWalletConnected, walletBalance, sendTip, openWalletModal } = useWallet();
  const { toast } = useToast();
  const [isCustomTipOpen, setIsCustomTipOpen] = useState(false);
  const [customTipAmount, setCustomTipAmount] = useState('0.001');
  
  const handleSendTip = async (amount: string) => {
    if (!isWalletConnected) {
      toast({
        title: "Wallet Not Connected",
        description: "Please connect your wallet to send tips.",
        variant: "destructive"
      });
      openWalletModal();
      return;
    }
    
    const success = await sendTip(amount);
    if (success) {
      setIsCustomTipOpen(false);
    }
  };
  
  const handleCustomTip = () => {
    if (!isWalletConnected) {
      toast({
        title: "Wallet Not Connected",
        description: "Please connect your wallet to send tips.",
        variant: "destructive"
      });
      openWalletModal();
      return;
    }
    
    setIsCustomTipOpen(true);
  };
  
  return (
    <>
      <div className="p-3 rounded-lg bg-accent/10 border border-accent/20">
        <h4 className="font-medium text-accent-light mb-2 flex items-center">
          <Coins className="mr-2 h-4 w-4" />
          <span>Show Appreciation</span>
        </h4>
        <p className="text-sm text-gray-300 mb-3">
          If Harmonia has been helpful, consider sending a tip.
        </p>
        <div className="flex gap-2">
          <Button
            onClick={() => handleSendTip('0.001')}
            className="flex-1 px-3 py-2 bg-accent hover:bg-accent-light text-white rounded-lg text-sm transition-colors duration-300"
          >
            Tip 0.001 ETH
          </Button>
          <Button
            onClick={handleCustomTip}
            variant="outline"
            size="icon"
            className="px-3 py-2 bg-dark hover:bg-dark-lighter text-white rounded-lg text-sm transition-colors duration-300"
          >
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </div>
      </div>
      
      {/* Custom Tip Dialog */}
      <Dialog open={isCustomTipOpen} onOpenChange={setIsCustomTipOpen}>
        <DialogContent className="bg-dark-light border border-primary/20 sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-secondary-light">Send a Custom Tip</DialogTitle>
            <DialogDescription>
              Show your appreciation for Harmonia's guidance with a custom amount.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="flex flex-col space-y-2">
              <label htmlFor="amount" className="text-sm text-gray-300">
                Tip Amount (ETH)
              </label>
              <Input
                id="amount"
                type="number"
                step="0.001"
                min="0.0001"
                value={customTipAmount}
                onChange={(e) => setCustomTipAmount(e.target.value)}
                className="bg-dark border-primary/30"
              />
              {walletBalance && (
                <p className="text-xs text-gray-400">
                  Your balance: {parseFloat(walletBalance).toFixed(4)} ETH
                </p>
              )}
            </div>
            
            <div className="flex flex-col space-y-1">
              <Button
                onClick={() => setCustomTipAmount('0.001')}
                variant="outline"
                size="sm"
                className="justify-start"
              >
                0.001 ETH - Small Token
              </Button>
              <Button
                onClick={() => setCustomTipAmount('0.005')}
                variant="outline"
                size="sm"
                className="justify-start"
              >
                0.005 ETH - Appreciation
              </Button>
              <Button
                onClick={() => setCustomTipAmount('0.01')}
                variant="outline"
                size="sm"
                className="justify-start"
              >
                0.01 ETH - Major Thanks
              </Button>
            </div>
          </div>
          
          <DialogFooter>
            <Button
              variant="ghost"
              onClick={() => setIsCustomTipOpen(false)}
            >
              Cancel
            </Button>
            <Button
              onClick={() => handleSendTip(customTipAmount)}
              className="bg-accent hover:bg-accent-light"
            >
              <Coins className="mr-2 h-4 w-4" />
              Send Tip
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
