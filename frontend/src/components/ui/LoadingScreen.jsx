import { ShoppingBag } from "lucide-react";

export default function LoadingScreen() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <div className="w-16 h-16 bg-brand-600 rounded-2xl flex items-center justify-center mx-auto mb-4 animate-pulse">
          <ShoppingBag className="w-8 h-8 text-white" />
        </div>
        <p className="text-gray-500 font-medium">Loading MarketNest...</p>
      </div>
    </div>
  );
}
