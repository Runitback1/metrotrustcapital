import { render, screen } from "@testing-library/react";
import DashboardLayout from "./DashboardLayout";
import { ThemeContext } from "../../context/ThemeContext";

const theme = {
  colors: {
    bg: "#fff",
    bgSecondary: "#fff",
    text: "#000",
    textSecondary: "#666",
    border: "#ddd",
    primary: "#00f",
  },
};

function renderDashboard() {
  return render(
    <ThemeContext.Provider value={theme}>
      <DashboardLayout
        sidebar={null}
        header={null}
        isMobile={false}
        activeTab="dashboard"
        setActiveTab={() => {}}
        appLanguage="en"
      >
        <div>Dashboard content</div>
      </DashboardLayout>
    </ThemeContext.Provider>
  );
}

afterEach(() => {
  jest.useRealTimers();
});

test("dashboard copyright year advances with the calendar year", () => {
  jest.useFakeTimers();
  jest.setSystemTime(new Date("2026-12-31T12:00:00"));
  const { rerender } = renderDashboard();

  expect(screen.getByText("© 2026 MetroTrust Capital. All rights reserved.")).toBeInTheDocument();

  jest.setSystemTime(new Date("2027-01-01T12:00:00"));
  rerender(
    <ThemeContext.Provider value={theme}>
      <DashboardLayout
        sidebar={null}
        header={null}
        isMobile={false}
        activeTab="dashboard"
        setActiveTab={() => {}}
        appLanguage="en"
      >
        <div>Dashboard content</div>
      </DashboardLayout>
    </ThemeContext.Provider>
  );

  expect(screen.getByText("© 2027 MetroTrust Capital. All rights reserved.")).toBeInTheDocument();
});
