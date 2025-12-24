import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Loader2, Clock, CheckCircle, AlertTriangle, Info } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { placePlotOnHold } from "@/services/bookingService";
import { useAuth } from "@/context/AuthContext";

interface BookingButtonProps {
  plotId: string;
  plotPrice: number;
  currentStatus: "available" | "on_hold" | "booked";
  bookingId?: string;
  holdExpiresAt?: Date | null;
  onStatusChange: () => void;
}

export const BookingButton = ({
  plotId,
  plotPrice,
  currentStatus = "available",
  holdExpiresAt,
  onStatusChange,
}: BookingButtonProps) => {
  const { user } = useAuth() || {};
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(price);
  };

  const getTimeRemaining = (expiryDate: Date) => {
    const now = new Date();
    const diffInMs = expiryDate.getTime() - now.getTime();
    if (diffInMs <= 0) return "Expired";

    const hours = Math.floor(diffInMs / (1000 * 60 * 60));
    const minutes = Math.floor((diffInMs % (1000 * 60 * 60)) / (1000 * 60));

    return `${hours}h ${minutes}m remaining`;
  };

  const handlePlaceHold = async () => {
    if (!user) {
      toast({
        title: "Authentication required",
        description: "Please sign in to place a hold on this plot.",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    try {
      await placePlotOnHold(
        { plotId, holdDurationHours: 24 },
        user.uid,
        user.displayName || "User"
      );

      toast({
        title: "✅ Plot on hold",
        description:
          "This plot is now on hold for 24 hours. Complete your booking before it expires.",
      });

      onStatusChange();
    } catch (error) {
      console.error("Error placing hold:", error);
      toast({
        title: "❌ Error",
        description:
          error instanceof Error
            ? error.message
            : "Failed to place hold on plot. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (currentStatus === "booked") {
    return (
      <div className="space-y-2">
        <div className="flex items-center space-x-2">
          <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800 border border-green-200">
            <CheckCircle className="h-4 w-4 mr-1.5" />
            Booked
          </span>
        </div>
        <p className="text-sm text-gray-500">
          This plot is no longer available for booking.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-baseline justify-between">
        <span className="text-lg font-semibold text-gray-900">
          {formatPrice(plotPrice)}
        </span>
        {currentStatus === "on_hold" && holdExpiresAt && (
          <span className="text-sm font-medium text-amber-600 flex items-center">
            <Clock className="h-3.5 w-3.5 mr-1" />
            {getTimeRemaining(holdExpiresAt)}
          </span>
        )}
      </div>

      <div className="space-y-2">
        <div className="flex items-center space-x-2">
          {currentStatus === "on_hold" && (
            <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-amber-100 text-amber-800 border border-amber-200">
              <Clock className="h-4 w-4 mr-1.5" />
              On Hold
            </span>
          )}

          {currentStatus === "available" && (
            <Button
              onClick={handlePlaceHold}
              disabled={isLoading}
              className="w-full justify-center py-2.5 text-base font-medium bg-blue-600 hover:bg-blue-700 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 transition-colors duration-200"
              aria-busy={isLoading}
              aria-live="polite"
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Processing...
                </>
              ) : (
                "Place 24-Hour Hold"
              )}
            </Button>
          )}
        </div>

        {currentStatus === "on_hold" && (
          <div className="grid grid-cols-1 gap-2">
            <Button
              className="w-full justify-center py-2.5 text-base font-medium bg-green-600 hover:bg-green-700 focus-visible:ring-2 focus-visible:ring-green-500 focus-visible:ring-offset-2 transition-colors duration-200"
              disabled={isLoading}
            >
              Complete Booking
            </Button>
            <Button
              variant="outline"
              className="w-full justify-center py-2.5 text-base font-medium text-gray-700 border-gray-300 hover:bg-gray-50 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 transition-colors duration-200"
              disabled={isLoading}
            >
              Cancel Hold
            </Button>
          </div>
        )}
      </div>

      {currentStatus === "available" && (
        <div className="flex items-start p-3 text-sm bg-blue-50 rounded-lg text-blue-700">
          <Info className="flex-shrink-0 h-4 w-4 mt-0.5 mr-2" />
          <span>
            Secure this plot with a 24-hour hold. No payment required now.
          </span>
        </div>
      )}
    </div>
  );
};

export default BookingButton;
