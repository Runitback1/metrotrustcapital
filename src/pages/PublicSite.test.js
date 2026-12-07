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
});

test("automatically advances testimonials every 6.5 seconds", () => {
  jest.useFakeTimers();
  render(<PublicSite {...defaultProps} />);

  expect(screen.getByText(/i can see the details i need/i)).toBeInTheDocument();
  expect(screen.getByRole("img", { name: /illustrative personal banking client/i })).toBeInTheDocument();
  expect(screen.queryByText("Client photo")).not.toBeInTheDocument();

  act(() => {
    jest.advanceTimersByTime(6499);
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
    jest.advanceTimersByTime(6500);
  });
  expect(screen.getByText(/the transfer steps are easy to follow/i)).toBeInTheDocument();
});

test("opens only sign-in and help-center links in a new tab", () => {
  render(<PublicSite {...defaultProps} />);

  ["/login", "/personal/money-transfer", "/personal/profile", "/learn/help-center"].forEach((href) => {
    const links = Array.from(document.querySelectorAll(`a[href="${href}"]`));
    expect(links.length).toBeGreaterThan(0);
    links.forEach((link) => {
      expect(link).toHaveAttribute("target", "_blank");
      expect(link).toHaveAttribute("rel", "noopener noreferrer");
    });
  });

  expect(document.querySelector('a[href="/personal/virtual-cards"]')).not.toHaveAttribute("target", "_blank");
});
