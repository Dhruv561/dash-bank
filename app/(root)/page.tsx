import React from "react";
import HeaderBox from "@/components/HeaderBox";
import TotalBalanceBox from "@/components/TotalBalanceBox";
import RightSidebar from "@/components/RightSidebar";
import { mockBanks, mockUser } from "@/lib/mock-data";

const Home = () => {
  const loggedIn = mockUser;
  return (
    <section className="home">
      <div className="home-content">
        <div className="home-header">
          <HeaderBox
            type="greeting"
            title="Welcome"
            user={loggedIn?.firstName || "Guest"}
            subtext="Access and manage your account transactions efficiently."
          />
        </div>
        <TotalBalanceBox
          accounts={[]}
          totalBanks={1}
          totalCurrentBalance={50.35}
        />
        RECENT TRANSACTIONS
      </div>

      <RightSidebar
        user={loggedIn}
        transactions={[]}
        banks={mockBanks}
      />
    </section>
  );
};

export default Home;
