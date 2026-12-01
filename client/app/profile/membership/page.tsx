"use client";
import MembershipTierSection from "@/components/user/profile/membership-tier-section";
import { useAuth } from "@/hooks/user-auth";

const MemberShipPage = () => {
  const { user } = useAuth();
  return (
    <div>
      <MembershipTierSection currentPoints={user?.loyalty_points} />
    </div>
  );
};

export default MemberShipPage;
