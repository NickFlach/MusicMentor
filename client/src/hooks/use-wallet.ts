import { useWallet as useWalletContext } from '@/contexts/WalletContext';

// Re-export the useWallet hook from the context
export const useWallet = useWalletContext;
