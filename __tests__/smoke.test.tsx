import { expect, test } from "vitest";
import { render, screen } from "@testing-library/react";

function Greeting() {
  return <h1>Hello, Commander Suggestor</h1>;
}

test("Vitest + React Testing Library render and query the DOM", () => {
  render(<Greeting />);
  expect(
    screen.getByRole("heading", { level: 1, name: "Hello, Commander Suggestor" })
  ).toBeInTheDocument();
});
