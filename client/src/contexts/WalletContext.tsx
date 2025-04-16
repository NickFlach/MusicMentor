import React, { createContext, useContext, useState, ReactNode, useCallback } from 'react';
import { ethers } from 'ethers';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';

// Extend Window interface for Ethereum
declare global {
  interface Window {
    ethereum?: any;
  }
}

interface WalletContextState {
  isWalletConnected: boolean;
  walletAddress: string | null;
  walletBalance: string | null;
  isWalletModalOpen: boolean;
  connectWallet: () => Promise<boolean>;
  disconnectWallet: () => void;
  openWalletModal: () => void;
  closeWalletModal: () => void;
  sendTip: (amount: string) => Promise<boolean>;
}

const WalletContext = createContext<WalletContextState | undefined>(undefined);

export function useWallet() {
  const context = useContext(WalletContext);
  if (context === undefined) {
    throw new Error('useWallet must be used within a WalletProvider');
  }
  return context;
}

export function WalletProvider({ children }: { children: ReactNode }) {
  const [isWalletConnected, setIsWalletConnected] = useState(false);
  const [walletAddress, setWalletAddress] = useState<string | null>(null);
  const [walletBalance, setWalletBalance] = useState<string | null>(null);
  const [isWalletModalOpen, setIsWalletModalOpen] = useState(false);
  const { toast } = useToast();

  // Check if wallet provider exists
  const checkIfWalletExists = useCallback(() => {
    return typeof window !== 'undefined' && typeof window.ethereum !== 'undefined';
  }, []);

  // Connect wallet
  const connectWallet = async (): Promise<boolean> => {
    if (!checkIfWalletExists()) {
      toast({
        title: "Wallet not found",
        description: "Please install MetaMask or another Ethereum wallet extension.",
        variant: "destructive"
      });
      return false;
    }

    try {
      await window.ethereum.request({ method: 'eth_requestAccounts' });
      
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const address = await signer.getAddress();
      
      setWalletAddress(address);
      setIsWalletConnected(true);
      
      // Get balance
      const balance = await provider.getBalance(address);
      setWalletBalance(ethers.formatEther(balance));
      
      // Check if user already exists, otherwise create or update
      try {
        // Wrap this in a try-catch to handle 404 or other errors gracefully
        const response = await apiRequest('GET', `/api/users/wallet/${address}`);
        console.log(`User wallet check response status: ${response.status}`);
        
        if (response.status === 404) {
          console.log('No user found with this wallet, creating new user...');
          // Create a new anonymous user with wallet
          const createResponse = await apiRequest('POST', '/api/users', {
            username: `user_${address.substring(2, 8)}`,
            password: `pw_${Math.random().toString(36).substring(2, 10)}`,
            walletAddress: address,
          });
          
          if (createResponse.ok) {
            console.log('New user created successfully!');
          } else {
            console.log('User creation response:', createResponse.status);
          }
        }
      } catch (error) {
        // This is usually just a 404 error when wallet is not found - don't treat as real error
        console.log('Wallet check response not available, will create user if needed');
        
        try {
          // Attempt to create user anyway
          const createResponse = await apiRequest('POST', '/api/users', {
            username: `user_${address.substring(2, 8)}`,
            password: `pw_${Math.random().toString(36).substring(2, 10)}`,
            walletAddress: address,
          });
          
          if (createResponse.ok) {
            console.log('New user created successfully!');
          }
        } catch (createError) {
          console.log('User may already exist, continuing with wallet connection');
        }
      }
      
      toast({
        title: "Wallet connected",
        description: `Connected to ${address.substring(0, 6)}...${address.substring(address.length - 4)}`,
      });
      
      return true;
    } catch (error) {
      console.error('Error connecting wallet:', error);
      
      toast({
        title: "Connection failed",
        description: "There was an error connecting to your wallet.",
        variant: "destructive"
      });
      
      return false;
    } finally {
      setIsWalletModalOpen(false);
    }
  };

  // Disconnect wallet
  const disconnectWallet = () => {
    setIsWalletConnected(false);
    setWalletAddress(null);
    setWalletBalance(null);
    
    toast({
      title: "Wallet disconnected",
      description: "Your wallet has been disconnected.",
    });
  };

  // Open wallet modal
  const openWalletModal = () => {
    setIsWalletModalOpen(true);
  };

  // Close wallet modal
  const closeWalletModal = () => {
    setIsWalletModalOpen(false);
  };

  // Send tip
  const sendTip = async (amount: string): Promise<boolean> => {
    if (!isWalletConnected || !walletAddress) {
      toast({
        title: "Wallet not connected",
        description: "Please connect your wallet first.",
        variant: "destructive"
      });
      return false;
    }

    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      
      // Create transaction
      const tx = await signer.sendTransaction({
        to: "0x000000000000000000000000000000000000dEaD", // Example receiver address - would be replaced with actual address
        value: ethers.parseEther(amount)
      });
      
      // Record the tip in the system
      await apiRequest('POST', '/api/tips', {
        userId: 1, // This would be the actual user ID in a real implementation
        amount,
        currency: "ETH",
        txHash: tx.hash
      });
      
      toast({
        title: "Tip sent!",
        description: `Sent ${amount} ETH to Harmonia. Thank you for your support!`,
      });
      
      return true;
    } catch (error) {
      console.error('Error sending tip:', error);
      
      toast({
        title: "Tip failed",
        description: "There was an error sending your tip.",
        variant: "destructive"
      });
      
      return false;
    }
  };

  return (
    <WalletContext.Provider
      value={{
        isWalletConnected,
        walletAddress,
        walletBalance,
        isWalletModalOpen,
        connectWallet,
        disconnectWallet,
        openWalletModal,
        closeWalletModal,
        sendTip,
      }}
    >
      {children}
    </WalletContext.Provider>
  );
}
