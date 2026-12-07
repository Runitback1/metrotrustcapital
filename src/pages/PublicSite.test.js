import { act, fireEvent, render, screen } from "@testing-library/react";
import PublicSite from "./PublicSite";

const defaultProps = {
  path: "/",
  navigate: jest.fn(),
  appLanguage: "en",
  setAppLanguage: jest.fn(),
};

afterEach(() => {
  jest.useRealTimers();
  localStorage.removeItem("theme");
});

test("automatically advances testimonials every 9 seconds", () => {
  jest.useFakeTimers();
  render(<PublicSite {...defaultProps} />);

  expect(screen.getByText(/i can see the details i need/i)).toBeInTheDocument();
  expect(screen.getByRole("img", { name: /illustrative personal banking client/i })).toBeInTheDocument();
  expect(screen.queryByText("Client photo")).not.toBeInTheDocument();

  act(() => {
    jest.advanceTimersByTime(8999);
  });
  expect(screen.getByText(/i can see the details i need/i)).toBeInTheDocument();

  act(() => {
    jest.advanceTimersByTime(1);
  });
  expect(screen.getByText(/the transfer steps are easy to follow/i)).toBeInTheDocument();
  expect(screen.getByRole("img", { name: /illustrative metrotrust client/i })).toBeInTheDocument();
});

test("rotates homepage photos automatically and supports touch swiping without arrow controls", () => {
  jest.useFakeTimers();
  render(<PublicSite {...defaultProps} />);

  const slides = document.querySelectorAll(".public-hero-slide");
  expect(slides).toHaveLength(4);
  expect(slides[0]).toHaveClass("public-hero-slide-active");

  act(() => {
    jest.advanceTimersByTime(5000);
  });
  expect(slides[0]).not.toHaveClass("public-hero-slide-active");
  expect(slides[1]).toHaveClass("public-hero-slide-active");

  const carousel = screen.getByRole("region", { name: "MetroTrust Capital highlights" });
  fireEvent.touchStart(carousel, { touches: [{ clientX: 240 }] });
  fireEvent.touchEnd(carousel, { changedTouches: [{ clientX: 80 }] });

  expect(slides[2]).toHaveClass("public-hero-slide-active");
  expect(screen.queryByRole("button", { name: /homepage image/i })).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /previous client perspective/i })).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /next client perspective/i })).not.toBeInTheDocument();
});

test("shows a graceful fallback when a testimonial photo fails to load", () => {
  render(<PublicSite {...defaultProps} />);

  fireEvent.error(
    screen.getByRole("img", {
      name: /illustrative personal banking client/i,
    })
  );

  expect(document.querySelector(".public-quote-photo-fallback")).toBeInTheDocument();
});

test("pauses and resumes automatic testimonial rotation", () => {
  jest.useFakeTimers();
  render(<PublicSite {...defaultProps} />);

  fireEvent.click(screen.getByRole("button", { name: "Pause client perspectives" }));
  act(() => {
    jest.advanceTimersByTime(13000);
  });
  expect(screen.getByText(/i can see the details i need/i)).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: "Play client perspectives" }));
  act(() => {
    jest.advanceTimersByTime(9000);
  });
  expect(screen.getByText(/the transfer steps are easy to follow/i)).toBeInTheDocument();
});

test("opens only sign-in and help-center links in a new tab", () => {
  render(<PublicSite {...defaultProps} />);

  ["/login", "/personal/money-transfer", "/learn/help-center"].forEach((href) => {
    const links = Array.from(document.querySelectorAll(`a[href="${href}"]`));
    expect(links.length).toBeGreaterThan(0);
    links.forEach((link) => {
      expect(link).toHaveAttribute("target", "_blank");
      expect(link).toHaveAttribute("rel", "noopener noreferrer");
    });
  });

  expect(document.querySelector('a[href="/personal/virtual-cards"]')).not.toHaveAttribute("target", "_blank");
  expect(screen.queryByText("My profile")).not.toBeInTheDocument();
});

test("Get started offers sign-up and help-center choices", () => {
  const navigate = jest.fn();
  const { unmount } = render(<PublicSite {...defaultProps} navigate={navigate} />);

  fireEvent.click(screen.getByRole("link", { name: /get started/i }));
  expect(navigate).toHaveBeenCalledWith("/get-started");
  unmount();

  render(<PublicSite {...defaultProps} path="/get-started" />);
  expect(screen.getByRole("heading", { name: /how would you like to continue/i })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: /sign up/i })).toHaveAttribute("href", "/login");
  expect(screen.getByRole("link", { name: /contact us/i })).toHaveAttribute("href", "/learn/help-center");
});

test("homepage header can switch between light and dark themes", () => {
  localStorage.removeItem("theme");
  const { container } = render(<PublicSite {...defaultProps} />);

  expect(container.firstChild).not.toHaveClass("public-site-dark");
  fireEvent.click(screen.getByRole("button", { name: "Switch to dark theme" }));
  expect(container.firstChild).toHaveClass("public-site-dark");
  expect(localStorage.getItem("theme")).toBe("dark");

  fireEvent.click(screen.getByRole("button", { name: "Switch to light theme" }));
  expect(container.firstChild).not.toHaveClass("public-site-dark");
  expect(localStorage.getItem("theme")).toBe("light");
});

test("keeps the welcome and primary account actions in English across public languages", () => {
  ["es", "fr"].forEach((language) => {
    const { unmount } = render(<PublicSite {...defaultProps} appLanguage={language} />);

    expect(screen.getByRole("heading", { name: /Welcome to MetroTrust Capital\s*\./ })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Log in" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Get started" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Log in to your account" })).toBeInTheDocument();
    unmount();
  });
});

test("shows the seasonal brand hat in December and removes it in January", () => {
  jest.useFakeTimers();
  jest.setSystemTime(new Date("2026-12-15T12:00:00"));
  const { container, rerender } = render(<PublicSite {...defaultProps} />);

  expect(container.querySelector(".public-christmas-hat")).toBeInTheDocument();

  jest.setSystemTime(new Date("2027-01-01T12:00:00"));
  rerender(<PublicSite {...defaultProps} />);
  expect(container.querySelector(".public-christmas-hat")).not.toBeInTheDocument();
});

test.each([
  ["es", "Personal"],
  ["fr", "Particuliers"],
])("renders the public homepage in %s", (language, personalLabel) => {
  render(<PublicSite {...defaultProps} appLanguage={language} />);

  expect(screen.getByRole("heading", { name: /Welcome to MetroTrust Capital\s*\./ })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: personalLabel })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Get started" })).toBeInTheDocument();
});

test("language selection updates translated public-page copy", () => {
  const setAppLanguage = jest.fn();
  const props = { ...defaultProps, path: "/learn/language", appLanguage: "es", setAppLanguage };
  const { rerender } = render(<PublicSite {...props} />);

  expect(screen.getByRole("heading", { name: "Elija su idioma." })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: /Français/ }));
  expect(setAppLanguage).toHaveBeenCalledWith("fr");

  rerender(<PublicSite {...props} appLanguage="fr" />);
  expect(screen.getByRole("heading", { name: "Choisissez votre langue." })).toBeInTheDocument();
  expect(screen.getByText("Sélectionné ✓")).toBeInTheDocument();
});
